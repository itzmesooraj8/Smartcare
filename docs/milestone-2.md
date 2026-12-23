# Milestone 2 review

Branch rebuild/milestone-2-security-reliability starts at 6426d88. The work is isolated from main. The hosted app and Supabase schema were not changed.

## Local verification

- Replayed all SQL migrations on fresh PostgreSQL 19 with synthetic Supabase roles and registry. Migration 000004 now creates the two legacy tables it assumed were present. On existing databases review migration history before applying anything.
- Real smartcare_backend connections raced overlapping bookings for both doctor and patient. Each race produced one successful insert and one exclusion violation. Tests also cover adjacency, cancellation and reuse, patient and doctor read isolation, signed summary visibility, invalid writes, anonymous reads, rejection and review audit rows.
- Playwright ran two tests with synthetic data. The sign-in preview works with API traffic blocked. The integrated workflow uses three isolated browser contexts for reviewer, patient and clinician. A fresh clinician fixture starts pending. The reviewer approves it, the patient registers and signs in, chooses a doctor and books a slot. The doctor confirms. The local fixture moves the appointment into the join window to avoid a real-time wait.
- Chromium used synthetic microphone and camera devices with a real LiveKit 1.14.1 container. Both pages showed two playing video elements and a live unmuted audio track before and after the patient reloaded and rejoined. The doctor completed the visit and signed the note. A new join request was denied and the patient opened the summary in Medical Records. This checks browser re-entry, not automatic recovery from network loss or real-device quality.
- Windows Application Control prevented local Uvicorn startup. A temporary loopback HTTP bridge forwarded requests to FastAPI TestClient. The CI job uses Uvicorn, PostgreSQL 17 and Docker. It has not been run on GitHub yet.
- 38 backend and 4 Vitest tests passed. TypeScript and production build passed. ESLint reported 0 errors and 9 warnings without disabling rules.

## Reproduce

Use the visit-integration job in .github/workflows/ci.yml as the setup recipe. Use only a disposable local Postgres cluster. scripts/check_postgres.py creates a database, creates missing roles and sets the local runtime role password when PGPASSWORD is supplied. Never run it against a shared cluster. The fixtures use a synthetic login and must never be loaded into a deployed database. Set SC_TEST_DB to the printed sc_test_ database name and run scripts/browser_fixture.py seed from the backend with PYTHONPATH set. Start FastAPI on port 8000, LiveKit on 7880 with the same ephemeral server key as FastAPI, and Vite on 5173. Run npm run test:e2e from the root. Use a new test database per run. SC_SKIP_MEDIA is a diagnostic option only. Leave it unset for acceptance.

The demo buttons at /login open an in-memory simulation. No credentials, real patient data or LiveKit access are provided. Book as a patient, switch to Doctor to confirm and complete, then return to Patient. Exit resets the preview.

[Desktop login](milestone-2-login.png) · [Mobile login](milestone-2-mobile.png)

## Release gates

1. Back up staging. Check the active visit ranges for overlaps before applying 20261223010000_visit_integrity.sql. An overlap fails the migration. Reconcile conflicts manually. The migration uses btree_gist, half-open UTC ranges, an explicit duration default of 30 minutes and transaction-scoped locks. The booking UI offers 30-minute UTC slots.
2. All existing doctors default to pending. Review identity and license evidence independently before approving any doctor. The workflow records admin decisions, it does not check licensing registries. A verified doctor needs a profile and published hours to take bookings. Restore profile editing beyond hours separately if needed.
3. The Supabase connector reported RLS enabled for users, doctors, appointments and medical_records. In a read-only transaction SET LOCAL ROLE smartcare_backend with no identity exposed no appointments or records. No Render login credentials were used. Confirm deployed connection identity, migrations, access and audit writes with staging credentials. Production startup requires smartcare_backend and active RLS. The shared backend credential is trusted to bind the correct identity. Keep it server-only. Someone with that credential can change the transaction identity. The exact-email login function must also stay private.
4. New signed summaries are separate from patient intake and the older client-encrypted document vault. The summaries use server-side encryption with ENCRYPTION_KEY. Preserve and back up this key. Existing MFA vault recovery was outside this verification.
5. Token issuance is restricted to the two assigned users during a confirmed appointment, starting ten minutes early, for up to five minutes. Ending a visit blocks fresh issuance. Revoking already issued tokens and actively disconnecting existing participants require separate LiveKit lifecycle controls. Verify real devices and network interruption behavior before release.
6. Review remaining legacy screens, deployment origins, rate limits, MFA, monitoring and GitHub CI before production use.
