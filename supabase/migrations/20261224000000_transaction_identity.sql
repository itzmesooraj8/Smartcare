BEGIN;
-- Provision this single row separately as the migration owner from a secret store.
-- Never grant the shared application login access to the signing key.
CREATE SCHEMA smartcare_private;
REVOKE ALL ON SCHEMA smartcare_private FROM PUBLIC,anon,authenticated,smartcare_backend;
CREATE TABLE smartcare_private.identity_key (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 secret bytea NOT NULL CHECK (octet_length(secret)=32)
);
REVOKE ALL ON smartcare_private.identity_key FROM PUBLIC,anon,authenticated,smartcare_backend;

-- Supabase installs pgcrypto in extensions. Fresh vanilla Postgres uses public.
DO $setup$
DECLARE crypto_schema text;
BEGIN
 SELECT n.nspname INTO STRICT crypto_schema FROM pg_extension e
 JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pgcrypto';
 EXECUTE format($ddl$
 CREATE FUNCTION smartcare_private.valid_proof(purpose text, subject text, proof text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $body$
   SELECT COALESCE((SELECT encode(%I.hmac(
     convert_to(purpose || ':' || pg_current_xact_id()::text || ':' || subject,'UTF8'),
     secret,'sha256'),'hex')=proof FROM smartcare_private.identity_key),false)
 $body$
 $ddl$,crypto_schema);
END $setup$;
REVOKE ALL ON FUNCTION smartcare_private.valid_proof(text,text,text) FROM PUBLIC,anon,authenticated,smartcare_backend;

CREATE OR REPLACE FUNCTION public.requesting_user_id() RETURNS text
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN smartcare_private.valid_proof('actor',current_setting('app.current_user_id',true),
   current_setting('app.actor_proof',true)) THEN nullif(current_setting('app.current_user_id',true),'') END
$$;

DROP FUNCTION public.login_account(text);
CREATE FUNCTION public.login_account(address text, proof text) RETURNS SETOF public.users
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT * FROM public.users WHERE email=address
 AND smartcare_private.valid_proof('login',address,proof) LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.login_account(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.login_account(text,text) TO smartcare_backend;

-- New registrations must have a server-generated, transaction-bound identity.
CREATE POLICY registration_identity ON public.users AS RESTRICTIVE FOR INSERT TO smartcare_backend
 WITH CHECK (id=public.requesting_user_id());
REVOKE EXECUTE ON FUNCTION public.log_system_audit_event(text,text,text,text) FROM smartcare_backend;
COMMIT;
