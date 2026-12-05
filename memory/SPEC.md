# RC Creations — School ID Card Studio (spec)

Owner firm / brand: **RC Creations** (landing page, navbar, login, PDF author/header).

## Flow
Admin login → create school with card design (header colour, school details, landscape/portrait,
principal name + signature upload) → fill link generated → students / teachers / parents open
`/fill/:code`, pick "submitting as", enter details with live card preview, submit, download their
card PDF → admin views class-wise roster and generates A4 PDFs (school-wide or per class or per student).

## Auth
- Single seeded admin **admin / admin123** (env `ADMIN_USERNAME`/`ADMIN_PASSWORD`), httpOnly cookie
  `scholarpass_session`, Mongo `sessions` (7-day TTL). Fill pages are public; link_code is the credential.

## Data model
- `schools`: id, name, address, phone, email, logo (png data URL|null), card_color (#hex),
  orientation (landscape|portrait), principal_name, principal_signature (png data URL|null), body_color, label_color,
  value_color (#hex — details-area background, field-name colour, field-value colour), link_code, created_at
- `students`: id, school_id, name, class_name, roll_no, dob (YYYY-MM-DD), photo (data URL|remote URL|null),
  submitted_by (student|teacher|parent), contact_no, address, blood_group (optional; ''/A+/A-/B+/B-/AB+/AB-/O+/O-), created_at
- Card rule: empty optional fields are NOT drawn on the card (screen or PDF). No barcode. Logo top-left in both
  orientations; school name and address wrap to max 2 lines each.

## API (/api, api_router)
- auth: POST /auth/login, POST /auth/logout, GET /auth/me
- admin (401 w/o cookie): GET|POST /schools, GET|PUT|DELETE /schools/{id}, GET /schools/{id}/classes
  (ClassSummary[]), GET /schools/{id}/students[?class_name], PUT|DELETE /schools/{id}/students/{sid} (admin edit uses StudentCreate body),
  GET /schools/{id}/pdf[?class_name|student_id] → application/pdf
- public: GET /public/schools/{code}, GET|POST /public/schools/{code}/students,
  GET /public/schools/{code}/students/{sid}/pdf

## PDF (backend/lib/idcard_pdf.py, reportlab)
A4 portrait, CR80 card size: landscape 85.6×53.98mm → 2×5=10/page; portrait 53.98×85.6mm → 3×3=9/page;
extra pages auto. Remote photos fetched with httpx (lib/pdf_response.py). Frontend `IDCard.tsx` mirrors the layout.

## Seed (`cd /app/backend && python seed.py`, idempotent; upgrades existing docs)
- St. Xavier's Model High School — fill code `HZo3qEzI`, navy, landscape, Fr. Anton Rodrigues
- Delhi Public Academy — fill code `o7Pqn9D0`, teal, portrait, Mrs. Sunita Sharma
- (user-created) Shri ram Vidayalaya — 0 students

## Mobile-first (most users are on phones)
- Photo inputs (student photo, logo, signature): "Take photo" (input capture=environment → phone camera) and
  "Gallery / Files" (plain file input). testids: `<id>-camera-button`, `<id>-gallery-button`; hidden inputs `<id>-camera`, `<id>`.
- `SizedIDCard` renders the card at design width (landscape 400px / portrait 260px) and scales it down with
  transform to fit narrow screens (absolute-positioned inner so it never widens layouts).
- Fill page < 1024px: fixed bottom bar (`mobile-action-bar`: Preview card + Submit) and a bottom-sheet preview;
  ≥1024px: side live preview + inline submit. `useIsDesktop` / `useIsTablet` (lib/useMediaQuery.ts) render one variant only.
- Admin roster < 768px: student cards with 4 large action buttons; ≥768px: table.
- Inputs/selects are 44px tall with 16px text on phones (no iOS zoom). Toasts sit above the bottom bar on phones.
