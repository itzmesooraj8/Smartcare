# SmartCare telehealth rebuild

The starting revision is 01ec858. The frontend remains at the repository root and FastAPI stays in smartcare-backend so existing hosting roots remain valid. See [the inventory](rebuild-inventory.md) for client routes, server operations and configuration names. Regenerate with scripts/inventory.py from smartcare-backend using PYTHONPATH=. and test configuration.

## Baseline and checks

The original build failed on an extra closing tag in MessagesPage. The original 34 SQLite tests passed. The original package scripts did not run the existing Vitest tests. The rebuild adds component tests, backend scheduling tests, type checking and scoped CI lint checks. Full lint still has outstanding errors.

Run npm ci, npm run typecheck, npm test and npm run build at the root. For local development set VITE_API_URL explicitly to the local API before npm run dev. The existing fallback targets Render. Never place backend secrets in VITE variables.

Use Python 3.11 with smartcare-backend/requirements.txt. From smartcare-backend run python -m unittest discover -s tests with ENVIRONMENT=test, DATABASE_URL=sqlite:///./ci_test.db and PYTHONPATH=. Use a separate PostgreSQL staging database for the application, set ENCRYPTION_KEY to a stable Fernet key and configure LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET on the backend. Start with uvicorn app.main:app. Check cookie and CORS settings for the chosen origins.

## Staging checklist

1. Back up PostgreSQL and check for duplicate active starts for each doctor and patient. Reconcile any collisions with the operator before applying 20261223000000_active_slots.sql. It creates two partial unique indexes and removes the legacy unconditional constraint. Check existing times for off-grid overlaps. The indexes enforce equal starts only. Verify RLS under actual runtime roles and ensure direct writes cannot bypass the API scheduling rules.
2. Use synthetic accounts only. With an active doctor, publish weekly UTC hours under Doctor workspace. A day has one interval. Patients request a 30-minute visit using the doctor's user ID. Race two bookings and confirm one succeeds and one returns 409. Cancel and rebook the same slot.
3. Confirm as the assigned doctor. Check unrelated accounts cannot view intake or join the visit. New intake uses server encryption. Older plaintext reasons remain unchanged. The schedule refreshes every 30 seconds. Times in the schedule use browser local time.
4. With two browsers, open the confirmed visit from ten minutes before its start. Check camera, microphone, media exchange and disconnect. The server issues short-lived join tokens. Expiry does not disconnect an already joined participant. Test cancellation, completion and reconnection separately.
5. Before release, verify MFA, recovery, clinician approval, record consent and audit enforcement, upload and download, cross-origin sessions and reminders. Complete browser automation, accessibility checks and monitoring. Review legacy pages for demo data. External note generation is disabled. Structured intake is patient-authored. No AI provider is invoked by this flow.

Keep the current deployment until staging verification passes. Do not point preview deployments at production data.
