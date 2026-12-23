-- Existing conflicts must be reconciled before applying this migration.
CREATE UNIQUE INDEX appointments_doctor_slot ON public.appointments (doctor_id, appointment_time)
WHERE status IN ('pending','booked','confirmed');
CREATE UNIQUE INDEX appointments_patient_slot ON public.appointments (patient_id, appointment_time)
WHERE status IN ('pending','booked','confirmed');
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS _doctor_time_uc;
