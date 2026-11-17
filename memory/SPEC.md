# ScholarPass — School ID Card Generation (MVP spec)

## What it is
Admin login → add school information → generate a shareable fill link → school staff open
the link, submit student details with a live ID-card preview → print / save as PDF through
the browser print dialog. Demo build.

## Roles & auth
- Single seeded demo admin: **admin / admin123** (env override `ADMIN_USERNAME`/`ADMIN_PASSWORD`;
  ensured idempotently at app startup and in `seed.py`).
- Session: httpOnly cookie `scholarpass_session`, Mongo `sessions` collection, 7-day TTL.
  Login `POST /api/auth/login` → cookie; `GET /api/auth/me`; `POST /api/auth/logout`.
- Fill-link pages are public: the unguessable `link_code` IS the credential.

## Data model (Mongo, DB_NAME=app)
- `admins`: id, username (unique), password_hash (pbkdf2), created_at
- `sessions`: token (unique), admin_id, created_at (TTL 7d)
- `schools`: id, name, address, phone, email, logo (data URL or null), link_code (unique), created_at
- `students`: id, school_id, name, class_name, roll_no, dob (ISO string), photo (data URL or remote URL or null), created_at

## API (all under /api, mounted on api_router)
- auth: `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- admin (401 without session cookie): `GET|POST /schools`, `GET|PUT|DELETE /schools/{id}`,
  `GET /schools/{id}/students`, `DELETE /schools/{id}/students/{student_id}`
- public (via link_code): `GET /public/schools/{code}`, `GET|POST /public/schools/{code}/students`
  (422 on bad dob / empty required fields, 404 on unknown code)

## Frontend routes
- `/` — landing (admin login entry + "have a fill code?" open box)
- `/admin/login` — login (demo credentials one-click button)
- `/admin` — dashboard: schools + student counts, add/edit/delete school, copy fill link
- `/admin/schools/:id` — school detail: share link bar, student roster table, per-student print
- `/fill/:code` — public: student form + live CR80 card preview + submit + submitted roster + print

## Print / PDF (user chose browser print dialog)
`PrintPortal` renders the card into `#print-root` (invisible on screen); `@media print` rules in
`index.css` hide the app and show only `#printable-id-card` (print-color-adjust: exact). Buttons
fire `window.print()` — the user picks "Save as PDF" in the dialog. No server-side PDF.

## Seed facts
- Schools: **St. Xavier's Model High School** (fill code `HZo3qEzI`, 4 students) and
  **Delhi Public Academy** (fill code `o7Pqn9D0`, 3 students).
- Seed script: `cd /app/backend && python seed.py` (idempotent; safe to re-run).
- Seeded student photos are remote Unsplash/Pexels URLs; user-uploaded photos are base64 data URLs
  compressed client-side in `src/lib/image.ts`.
