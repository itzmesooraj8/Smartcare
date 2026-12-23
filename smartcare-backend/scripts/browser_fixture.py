"""Synthetic fixtures only in the fresh local DB created by check_postgres."""
import os, sys, re, psycopg2
name = os.environ["SC_TEST_DB"]
assert re.fullmatch(r"sc_test_[0-9a-f]{10}",name)
with psycopg2.connect(host="127.0.0.1",port=os.environ["PGPORT"],user="postgres",dbname=name,password=os.getenv("PGPASSWORD","")) as conn:
    cur = conn.cursor()
    if sys.argv[1]=="start":
        cur.execute("UPDATE appointments SET appointment_time=now()-interval '1 minute' WHERE doctor_id='demo-clinician' AND status='confirmed'")
        assert cur.rowcount==1
    else:
        from app.core.security import get_password_hash
        secret = get_password_hash("FixtureOnly!2026")
        cur.execute("""INSERT INTO users(id,email,role,full_name,hashed_password,is_active)
          VALUES ('demo-clinician','clinician@example.org','doctor','Morgan Test',%s,false),
                 ('reviewer','review@example.org','admin','Test Reviewer',%s,true)""",(secret,secret))
        cur.execute("""INSERT INTO doctors(user_id,specialization,availability)
                     VALUES('demo-clinician','General practice',
                      (select jsonb_object_agg(k,jsonb_build_array('09:00','17:00'))
                       from unnest(array['mon','tue','wed','thu','fri','sat','sun']) k))""")
