# Project memory

## Product intent & audience

- **DKA Student Portal** — school web app for students and staff (teachers/admin/bursary).
- Features: student portal, teacher/admin portal, fee payments with receipts, termly report cards, printable testimonials, public document-verification page (QR-code based).
- Prior version relied on third-party service (Trickle) with no persistent local storage; now backed by Supabase.

## Brand personality & voice

- Not yet established; a Nigerian school context is implied (JSS/SS class naming, sessions like 2025/2026, terms).

## Visual design & UX direction

- No visual design established yet. App files not yet extracted/built — database-first progress.

## Decisions, constraints & rationale

- Uploaded project archive was corrupted (truncated TOC, scrambled metadata); file data was readable but clean extraction failed. Database was built by inferring schema from the salvageable listing.
- Supabase schema created: `students` (reg number, name, class, section, photo, Active/Graduated status), `staff` (username, name, phone, role), `sections` (seeded JSS1-A…SS3-A), `fee_payments` (amount, session, term, date; auto receipt numbers DKA-0001…), `fee_structure` (per class/session; seeded 2025/2026), `report_cards` + subject scores (total, average, position, publish toggle), `testimonials` (printable, student-linked).
- All tables use row-level security; public verification reads student and report-card records only.
- Rationale: get persistent data layer in place before rebuilding app pages (source files unavailable).

## Open questions & assumptions

- Do the original app files exist elsewhere? If recovered, they need wiring to the new tables.
- No staff sign-in yet — database open to anyone with the app link; staff login recommended before real use (bursary/teacher edit access).
- Seeded fee amounts (2025/2026) are placeholders pending user confirmation.
- Pending offer: build app pages (student dashboard, teacher portal, verification page) on top of the schema.