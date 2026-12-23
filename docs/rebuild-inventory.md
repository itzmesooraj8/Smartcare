# SmartCare rebuild inventory

## React routes

- `/`
- `/about`
- `/services`
- `/doctors`
- `/doctors/:id`
- `/contact`
- `/login`
- `/register`
- `/video-call`
- `/waiting-room`
- `/dashboard`
- `/appointments`
- `/book-appointment`
- `/patient/dashboard`
- `/patient/appointments`
- `/patient/medical-records`
- `/patient/messages`
- `/patient/profile`
- `/patient/settings`
- `/patient/video-call`
- `/patient/lab-results`
- `/admin-dashboard`
- `/patients`
- `/reports-analytics`
- `/doctor/messages`
- `/doctor/dashboard`
- `/resources`
- `/medical-records`
- `/profile`
- `/settings`
- `/messages`
- `/teleconsultation`
- `/lab-results`
- `/unauthorized`
- `*`

## FastAPI routes

- `GET /`
- `GET /api/v1/admin/stats`
- `GET /api/v1/admin/users`
- `DELETE /api/v1/admin/users/{user_id}`
- `POST /api/v1/appointments/`
- `GET /api/v1/appointments/`
- `GET /api/v1/appointments/availability`
- `PATCH /api/v1/appointments/{appointment_id}`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/register`
- `GET /api/v1/doctors/`
- `GET /api/v1/doctors/hours`
- `PUT /api/v1/doctors/profile`
- `POST /api/v1/files/sign-url`
- `GET /api/v1/health`
- `POST /api/v1/medical-records/`
- `GET /api/v1/medical-records/`
- `POST /api/v1/messages/`
- `GET /api/v1/messages/`
- `PATCH /api/v1/messages/{message_id}/read`
- `POST /api/v1/mfa-recovery/generate`
- `POST /api/v1/mfa-recovery/use`
- `POST /api/v1/mfa/setup`
- `POST /api/v1/mfa/verify`
- `GET /api/v1/patient/dashboard`
- `GET /api/v1/patients/`
- `GET /api/v1/protected-key/{key_id}`
- `GET /api/v1/tele/config/ice-servers`
- `GET /api/v1/tele/credentials`
- `POST /api/v1/tele/generate-notes`
- `GET /api/v1/vault/key`
- `POST /api/v1/vault/key`
- `GET /api/v1/video/token/{appointment_id}`
- `GET /health`
- `WS /ws/realtime`
- `WS /ws/{room_id}/{peer_id}`

## Environment names detected statically

Dynamic names and hosting configuration require separate review.

- `DATABASE_URL`
- `DEV`
- `ENCRYPTION_KEY`
- `ENVIRONMENT`
- `GEMINI_API_KEY`
- `GEMINI_BAA_SIGNED`
- `GEMINI_ENTERPRISE`
- `GEMINI_MODEL`
- `GOOGLE_API_KEY`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `LIVEKIT_URL`
- `PRIVATE_KEY`
- `PUBLIC_KEY`
- `REDIS_URL`
- `RENDER`
- `SUPABASE_ANON_KEY`
- `SUPABASE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_URL`
- `TURN_PASS`
- `TURN_SERVER_URL`
- `TURN_USER`
- `VERCEL`
- `VITE_API_URL`
- `VITE_DEMO_ADMIN_EMAIL`
- `VITE_DEMO_ADMIN_PASSWORD`
- `VITE_DEMO_DOCTOR_EMAIL`
- `VITE_DEMO_DOCTOR_PASSWORD`
- `VITE_DEMO_PASSWORD`
- `VITE_DEMO_PATIENT_EMAIL`
- `VITE_DEMO_PATIENT_PASSWORD`
- `VITE_ENABLE_DEMO_LOGIN`
- `VITE_MOCK_AUTH`
