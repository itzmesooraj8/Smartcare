"""Create a fresh database on a disposable local test cluster only."""
import os
from pathlib import Path
from uuid import uuid4
import psycopg2

opts = dict(host="127.0.0.1", port=int(os.environ["PGPORT"]), password=os.getenv("PGPASSWORD",""))
root = psycopg2.connect(**opts, user="postgres", dbname="postgres")
root.autocommit = True
name = "sc_test_" + uuid4().hex[:10]
with root.cursor() as c:
    for role in ("anon", "authenticated", "service_role"):
        c.execute("select 1 from pg_roles where rolname=%s", (role,))
        if not c.fetchone():
            c.execute("create role " + role)
    c.execute("create database " + name)
db = psycopg2.connect(**opts, user="postgres", dbname=name)
db.autocommit = True
c = db.cursor()
for file in sorted((Path(__file__).resolve().parents[2]/"supabase/migrations").glob("*.sql")):
    print(file.name, flush=True)
    c.execute(file.read_text(encoding="utf-8-sig"))
print(name)
from app.core.db_identity import proof
identity_key = os.environ.setdefault("RLS_IDENTITY_KEY", os.urandom(32).hex())
c.execute("INSERT INTO smartcare_private.identity_key(secret) VALUES (%s)",(bytes.fromhex(identity_key),))

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

if opts["password"]:
    c.execute("ALTER ROLE smartcare_backend PASSWORD %s", (opts["password"],))
c.execute("""INSERT INTO users(id,email,role,hashed_password,verification)
 SELECT i, i||'@example.org', case when i like 'd%' then 'doctor' else 'patient' end,'fake','verified'
 FROM unnest(array['d1','d2','p1','p2']) i;
 INSERT INTO doctors(user_id) VALUES ('d1'),('d2');
 INSERT INTO medical_records(user_id) VALUES ('p1')""")
def connect(uid):
    conn = psycopg2.connect(**opts, user="smartcare_backend", dbname=name)
    with conn.cursor() as cur:
        cur.execute("SELECT pg_current_xact_id()::text")
        signature = proof("actor",cur.fetchone()[0],uid)
        cur.execute("SELECT set_config('app.current_user_id',%s,true), set_config('app.actor_proof',%s,true)", (uid,signature))
    return conn

with connect("p1") as conn:
    cur=conn.cursor()
    cur.execute("SELECT requesting_user_id(),current_setting('app.actor_proof')")
    uid,signature=cur.fetchone()
    assert uid=="p1"
    cur.execute("SELECT set_config('app.current_user_id','p2',true)")
    cur.execute("SELECT requesting_user_id()")
    assert cur.fetchone()[0] is None
    conn.commit()
    cur.execute("SELECT set_config('app.current_user_id','p1',true),set_config('app.actor_proof',%s,true)",(signature,))
    cur.execute("SELECT requesting_user_id()")
    assert cur.fetchone()[0] is None
    cur.execute("SELECT count(*) FROM public.login_account('p1@example.org','invalid')")
    assert cur.fetchone()[0]==0

insert = """INSERT INTO appointments(doctor_id,patient_id,appointment_time,status)
 VALUES (%s,%s,date_trunc('day',now())+interval '2 days'+%s*interval '1 minute','booked')"""
def race(pair):
    sync = Barrier(2,timeout=10)
    def attempt(args):
        try:
            with connect(args[1]) as conn:
                sync.wait()
                conn.cursor().execute(insert,args)
            return "ok"
        except psycopg2.errors.ExclusionViolation:
            return "conflict"
    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(attempt,pair)) == ["conflict","ok"]
    c.execute("TRUNCATE appointments CASCADE")
race([("d1","p1",600),("d1","p2",615)])
race([("d1","p1",600),("d2","p1",615)])
with connect("p1") as conn:
    cur=conn.cursor()
    cur.execute(insert,("d1","p1",600))
    cur.execute(insert,("d1","p1",630))
    cur.execute("UPDATE appointments SET status='cancelled'")
    cur.execute(insert,("d1","p1",600))
with connect("d1") as conn:
    conn.cursor().execute("UPDATE appointments SET status='confirmed' WHERE status='booked'")
for uid, counts in [("p1",(3,1)),("p2",(0,0)),("d1",(3,1)),("d2",(0,0)),("",(0,0))]:
    with connect(uid) as conn:
        cur=conn.cursor()
        cur.execute("SELECT (SELECT count(*) FROM appointments),(SELECT count(*) FROM medical_records)")
        assert cur.fetchone()==counts,uid
for sql in ["UPDATE users SET verification='verified'", "UPDATE appointments SET status='completed'",
            "INSERT INTO appointments(doctor_id,patient_id,appointment_time,status) VALUES ('d1','p2',now(),'booked')"]:
    try:
        with connect("p1") as conn:
            conn.cursor().execute(sql)
    except psycopg2.errors.InsufficientPrivilege:
        continue
    raise AssertionError(sql)
c.execute("SELECT id FROM appointments WHERE status='confirmed'")
visit = c.fetchone()[0]
c.execute("UPDATE appointments SET status='completed' WHERE id=%s",(visit,))
with connect("d1") as conn:
    conn.cursor().execute("INSERT INTO consultation_notes(appointment_id,author_id,encrypted_body) VALUES (%s,'d1','synthetic')",(visit,))
for uid in ("p1","p2","d1","d2"):
    with connect(uid) as conn:
        cur = conn.cursor()
        cur.execute("SELECT count(*) FROM consultation_notes")
        assert cur.fetchone()[0] == int(uid in ("p1","d1"))
c.execute("INSERT INTO users(id,email,role,hashed_password,is_active) VALUES ('pending','new@example.org','doctor','fake',false)")
c.execute("INSERT INTO doctors(user_id) VALUES ('pending')")
c.execute("SELECT count(*) FROM doctor_directory WHERE user_id='pending'")
assert c.fetchone()[0] == 0
try:
    with connect("p1") as conn:
        conn.cursor().execute("SELECT review_doctor('pending','under_review')")
except psycopg2.errors.InsufficientPrivilege:
    pass
else:
    raise AssertionError("Patient reviewed a doctor")
c.execute("INSERT INTO users(id,email,role,hashed_password) VALUES ('audit-reviewer','audit@example.org','admin','fake')")
with connect("audit-reviewer") as conn:
    cur=conn.cursor()
    cur.execute("SELECT review_doctor('pending','under_review')")
    cur.execute("SELECT review_doctor('pending','rejected')")
    cur.execute("SELECT count(*) FROM medical_records")
    assert cur.fetchone()[0] == 0
c.execute("SELECT count(*) FROM audit_logs WHERE target_id='pending' AND user_id='audit-reviewer'")
assert c.fetchone()[0] == 2
print("PASS: concurrent doctor and patient overlaps, adjacency, reuse, RLS and write guards")
