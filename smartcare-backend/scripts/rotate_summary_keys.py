"""Offline operator tool. Use a privileged maintenance connection, never the app role."""
import argparse
import os
import psycopg2
from app.core.summary_keys import seal, unseal


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply",action="store_true")
    parser.add_argument("--database",required=True)
    args = parser.parse_args()
    if not os.environ.get("SUMMARY_ACTIVE_KEY"):
        raise SystemExit("A dedicated active summary key is required")
    with psycopg2.connect(os.environ["SUMMARY_MAINTENANCE_DSN"]) as db:
        if db.info.dbname != args.database:
            raise SystemExit("Database name mismatch")
        with db.cursor() as cur:
            cur.execute("SELECT row_security_active('public.consultation_notes')")
            if cur.fetchone()[0]:
                raise SystemExit("Maintenance requires a complete view of the table")
            if args.apply:
                cur.execute("LOCK TABLE public.consultation_notes IN SHARE ROW EXCLUSIVE MODE")
            count = 0
            with db.cursor(name="summary_rotation") as rows:
                rows.execute("SELECT appointment_id,author_id,encrypted_body FROM public.consultation_notes")
                for visit,author,old in rows:
                    fields = unseal(visit,author,old)
                    new = seal(visit,author,fields)
                    if unseal(visit,author,new) != fields:
                        raise RuntimeError("Recovery validation failed")
                    if args.apply:
                        cur.execute("UPDATE public.consultation_notes SET encrypted_body=%s WHERE appointment_id=%s",(new,visit))
                    count += 1
    print("Rotated" if args.apply else "Verified",count,"summaries")


if __name__ == "__main__":
    main()
