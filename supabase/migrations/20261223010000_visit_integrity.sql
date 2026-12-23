BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
SET LOCAL search_path = public, extensions, pg_catalog;
ALTER TABLE public.appointments ADD COLUMN duration_minutes integer NOT NULL DEFAULT 30 CHECK (duration_minutes BETWEEN 1 AND 480);
-- Compare UTC wall times so the indexed expression stays immutable across DST.
ALTER TABLE public.appointments ADD COLUMN occupied tsrange GENERATED ALWAYS AS
 (tsrange(appointment_time AT TIME ZONE 'UTC',
          (appointment_time AT TIME ZONE 'UTC') + duration_minutes * interval '1 minute', '[)')) STORED;
ALTER TABLE public.appointments ADD CONSTRAINT doctor_overlap EXCLUDE USING gist
 (doctor_id WITH =, occupied WITH &&) WHERE (status IN ('pending','booked','confirmed'));
ALTER TABLE public.appointments ADD CONSTRAINT patient_overlap EXCLUDE USING gist
 (patient_id WITH =, occupied WITH &&) WHERE (status IN ('pending','booked','confirmed'));
DROP INDEX public.appointments_doctor_slot;
DROP INDEX public.appointments_patient_slot;

DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['users','appointments','medical_records','messages','patients','doctors','audit_logs'] LOOP
  EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I','SmartCare demo '||replace(t,'_',' '),t);
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated',t);
 END LOOP;
END $$;
ALTER TABLE public.users ADD COLUMN verification varchar NOT NULL DEFAULT 'pending'
 CHECK (verification IN ('pending','under_review','verified','rejected'));
REVOKE UPDATE ON public.users FROM smartcare_backend;
GRANT UPDATE(full_name,hashed_password) ON public.users TO smartcare_backend;
CREATE POLICY registration_guard ON public.users AS RESTRICTIVE FOR INSERT TO smartcare_backend
 WITH CHECK (verification='pending' AND (role='patient' OR (role='doctor' AND NOT is_active)));
CREATE POLICY doctor_profile_insert ON public.doctors FOR INSERT TO smartcare_backend
 WITH CHECK (user_id=requesting_user_id() AND current_app_user_role()='doctor');
CREATE OR REPLACE VIEW public.doctor_directory AS
 SELECT d.id,d.user_id,u.full_name,d.specialization,d.bio,d.consultation_fee,d.availability
 FROM public.doctors d JOIN public.users u ON u.id=d.user_id
 WHERE u.role='doctor' AND u.is_active AND u.verification='verified';
REVOKE ALL ON public.doctor_directory FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.doctor_directory TO smartcare_backend;

CREATE FUNCTION public.review_doctor(target text, decision text) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF public.current_app_user_role() IS DISTINCT FROM 'admin' THEN RAISE insufficient_privilege; END IF;
 UPDATE public.users SET verification=decision,is_active=(decision='verified')
 WHERE id=target AND role='doctor' AND
 ((verification='pending' AND decision='under_review') OR
 (verification='under_review' AND decision IN ('verified','rejected')));
 IF NOT FOUND THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='23514'; END IF;
 PERFORM public.log_user_audit_event('DOCTOR_'||upper(decision),'users',target,NULL);
END $$;
-- Narrow exact-email lookup for login before a verified request identity exists.
CREATE FUNCTION public.login_account(address text) RETURNS SETOF public.users
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT * FROM public.users WHERE email=address LIMIT 1
$$;
CREATE FUNCTION public.busy_windows(provider text, day_utc date) RETURNS SETOF tsrange
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT occupied FROM public.appointments
 WHERE public.current_app_user_role()='patient' AND (doctor_id=provider OR patient_id=public.requesting_user_id())
 AND status IN ('pending','booked','confirmed') AND occupied && tsrange(day_utc::timestamp,(day_utc+1)::timestamp,'[)')
$$;
REVOKE ALL ON FUNCTION public.review_doctor(text,text),public.login_account(text),public.busy_windows(text,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.review_doctor(text,text),public.login_account(text),public.busy_windows(text,date) TO smartcare_backend;

REVOKE DELETE, UPDATE ON public.appointments FROM smartcare_backend;
GRANT UPDATE(status,updated_at) ON public.appointments TO smartcare_backend;
CREATE POLICY booking_guard ON public.appointments AS RESTRICTIVE FOR INSERT TO smartcare_backend
 WITH CHECK (patient_id=requesting_user_id() AND current_app_user_role()='patient' AND status='booked'
 AND duration_minutes=30 AND appointment_time>now()
 AND EXISTS(SELECT 1 FROM public.doctor_directory d WHERE d.user_id=doctor_id));
CREATE POLICY transition_guard ON public.appointments AS RESTRICTIVE FOR UPDATE TO smartcare_backend
 USING (status IN ('pending','booked','confirmed') AND requesting_user_id() IN (doctor_id,patient_id))
 WITH CHECK (status='cancelled' OR (doctor_id=requesting_user_id() AND status IN ('confirmed','completed')));
CREATE FUNCTION public.check_transition() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.status IS NULL OR NOT ((OLD.status IN ('booked','pending') AND NEW.status IN ('confirmed','cancelled'))
 OR (OLD.status='confirmed' AND NEW.status IN ('completed','cancelled'))) THEN
 RAISE EXCEPTION 'Invalid visit transition' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER appointment_transition BEFORE UPDATE OF status ON public.appointments
 FOR EACH ROW EXECUTE FUNCTION public.check_transition();
CREATE POLICY record_guard ON public.medical_records AS RESTRICTIVE TO smartcare_backend
 USING ((current_app_user_role()='patient' AND user_id=requesting_user_id()) OR
 (current_app_user_role()='doctor' AND EXISTS(SELECT 1 FROM public.appointments a
 WHERE a.doctor_id=requesting_user_id() AND a.patient_id=medical_records.user_id AND a.status IN ('confirmed','completed'))));

CREATE TABLE public.consultation_notes (
 appointment_id varchar PRIMARY KEY REFERENCES public.appointments(id),
 author_id varchar NOT NULL REFERENCES public.users(id), encrypted_body text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.consultation_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.consultation_notes FROM PUBLIC,anon,authenticated;
GRANT SELECT, INSERT ON public.consultation_notes TO smartcare_backend;
CREATE POLICY note_read ON public.consultation_notes FOR SELECT TO smartcare_backend USING
 (EXISTS(SELECT 1 FROM public.appointments a WHERE a.id=appointment_id AND a.status='completed'
 AND requesting_user_id() IN (a.patient_id,a.doctor_id)));
CREATE POLICY note_write ON public.consultation_notes FOR INSERT TO smartcare_backend WITH CHECK
 (author_id=requesting_user_id() AND current_app_user_role()='doctor' AND EXISTS(
 SELECT 1 FROM public.appointments a WHERE a.id=appointment_id AND a.doctor_id=author_id AND a.status='completed'));
-- Serialize competing inserts before GiST checks to avoid speculative insert deadlocks.
CREATE FUNCTION public.lock_visit_resources() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(1,hashtext(NEW.doctor_id));
 PERFORM pg_advisory_xact_lock(2,hashtext(NEW.patient_id));
 RETURN NEW;
END $$;
CREATE TRIGGER lock_visit BEFORE INSERT ON public.appointments
 FOR EACH ROW EXECUTE FUNCTION public.lock_visit_resources();
COMMIT;
