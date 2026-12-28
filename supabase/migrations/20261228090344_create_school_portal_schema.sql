/*
# Create school portal schema (DKA Student Portal)

1. Plain-English summary
   This migration creates the database foundation for a school portal that
   manages students, staff, fee payments, termly report cards, and public
   document verification. It replaces the previous third-party data store.

2. New Tables
   - `sections` — class sections (e.g. "JSS1-A"). Columns: id, name, code (unique), created_at.
   - `staff` — school staff who can log into the teacher/admin portal. Columns: id, username (unique), password_hash, full_name, phone_number, role, is_active, created_at.
   - `students` — enrolled students. Columns: id, reg_number (unique), full_name, class_admitted, section_id (links to sections), section_code, passport_url, status ('Active'/'Graduated'), admission_date, created_at.
   - `fee_payments` — payments recorded by the bursary. Columns: id, student_id (links to students), amount_paid, academic_session, term, payment_date, receipt_number, recorded_by (links to staff), notes, created_at.
   - `fee_structure` — the fee amount per class per session. Columns: id, class_admitted, academic_session, amount, created_at.
   - `report_cards` — published termly results. Columns: id, student_id (links to students), academic_session, term, class_admitted, total_score, average, position, remarks, published (boolean), created_at.
   - `report_card_subjects` — per-subject scores belonging to a report card. Columns: id, report_card_id (links to report_cards, deleted with it), subject_name, score, created_at.
   - `testimonials` — printable student testimonial documents. Columns: id, student_id (links to students), academic_session, content, created_by (links to staff), created_at.

3. Modified Tables
   - None. This is the initial schema.

4. Security
   - Row Level Security is ENABLED on every table.
   - The portal currently has no user sign-in (single-tenant app), so all
     policies target `anon, authenticated` and allow the app to read and
     write the data it needs. The `verify`-facing pages need public read;
     admin pages manage students, payments and results through the same
     client. Passwords are stored as hashes, never in plain text.
   - Explicit GRANTs are added for `anon`, `authenticated`, and
     `service_role` (used by server-side code) with only the operations the
     app performs.
   - EXECUTE on the helper function is revoked from PUBLIC/anon because it is
     an internal trigger helper, not a public API.

5. Important Notes
   - Foreign keys use ON DELETE CASCADE only where the child record is
     meaningless without the parent (subject scores, payments, reports,
     testimonials for a student).
   - Useful indexes are added for lookups by student, section, session, and
     receipt number.
   - A trigger keeps receipt numbers automatically numbered (DKA-0001, ...).
   - The migration is idempotent and safe to re-run.
*/

CREATE TABLE IF NOT EXISTS sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  phone_number text,
  role text NOT NULL DEFAULT 'teacher',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reg_number text UNIQUE NOT NULL,
  full_name text NOT NULL,
  class_admitted text NOT NULL,
  section_id uuid REFERENCES sections(id) ON DELETE SET NULL,
  section_code text,
  passport_url text,
  status text NOT NULL DEFAULT 'Active',
  admission_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fee_structure (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_admitted text NOT NULL,
  academic_session text NOT NULL,
  amount numeric(12,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fee_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount_paid numeric(12,2) NOT NULL,
  academic_session text NOT NULL,
  term text,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  receipt_number text UNIQUE,
  recorded_by uuid REFERENCES staff(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS report_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_session text NOT NULL,
  term text NOT NULL,
  class_admitted text NOT NULL,
  total_score numeric(6,2),
  average numeric(5,2),
  position int,
  remarks text,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS report_card_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_card_id uuid NOT NULL REFERENCES report_cards(id) ON DELETE CASCADE,
  subject_name text NOT NULL,
  score numeric(5,2),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_session text NOT NULL,
  content text NOT NULL,
  created_by uuid REFERENCES staff(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for the app's common lookups
CREATE INDEX IF NOT EXISTS idx_students_section ON students(section_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
CREATE INDEX IF NOT EXISTS idx_payments_student ON fee_payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_session ON fee_payments(academic_session);
CREATE INDEX IF NOT EXISTS idx_reports_student ON report_cards(student_id);
CREATE INDEX IF NOT EXISTS idx_reports_student_session ON report_cards(student_id, academic_session, term);
CREATE INDEX IF NOT EXISTS idx_report_subjects_card ON report_card_subjects(report_card_id);
CREATE INDEX IF NOT EXISTS idx_testimonials_student ON testimonials(student_id);

-- Automatic receipt numbering (DKA-0001, DKA-0002, ...)
CREATE OR REPLACE FUNCTION set_receipt_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.receipt_number IS NULL OR NEW.receipt_number = '' THEN
    SELECT 'DKA-' || lpad(nextval('fee_payments_receipt_seq')::text, 4, '0')
      INTO NEW.receipt_number;
  END IF;
  RETURN NEW;
END;
$$;

CREATE SEQUENCE IF NOT EXISTS fee_payments_receipt_seq;

DROP TRIGGER IF EXISTS trg_set_receipt_number ON fee_payments;
CREATE TRIGGER trg_set_receipt_number
BEFORE INSERT ON fee_payments
FOR EACH ROW EXECUTE FUNCTION set_receipt_number();

-- Row Level Security: portal has no sign-in screen yet, so the anon-key
-- client (and later, authenticated sessions) manages this shared data.
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_structure ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_card_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;

-- sections
DROP POLICY IF EXISTS "anon_select_sections" ON sections;
CREATE POLICY "anon_select_sections" ON sections FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_sections" ON sections;
CREATE POLICY "anon_insert_sections" ON sections FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_sections" ON sections;
CREATE POLICY "anon_update_sections" ON sections FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_sections" ON sections;
CREATE POLICY "anon_delete_sections" ON sections FOR DELETE TO anon, authenticated USING (true);

-- staff
DROP POLICY IF EXISTS "anon_select_staff" ON staff;
CREATE POLICY "anon_select_staff" ON staff FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_staff" ON staff;
CREATE POLICY "anon_insert_staff" ON staff FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_staff" ON staff;
CREATE POLICY "anon_update_staff" ON staff FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_staff" ON staff;
CREATE POLICY "anon_delete_staff" ON staff FOR DELETE TO anon, authenticated USING (true);

-- students
DROP POLICY IF EXISTS "anon_select_students" ON students;
CREATE POLICY "anon_select_students" ON students FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_students" ON students;
CREATE POLICY "anon_insert_students" ON students FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_students" ON students;
CREATE POLICY "anon_update_students" ON students FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_students" ON students;
CREATE POLICY "anon_delete_students" ON students FOR DELETE TO anon, authenticated USING (true);

-- fee_structure
DROP POLICY IF EXISTS "anon_select_fee_structure" ON fee_structure;
CREATE POLICY "anon_select_fee_structure" ON fee_structure FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_fee_structure" ON fee_structure;
CREATE POLICY "anon_insert_fee_structure" ON fee_structure FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_fee_structure" ON fee_structure;
CREATE POLICY "anon_update_fee_structure" ON fee_structure FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_fee_structure" ON fee_structure;
CREATE POLICY "anon_delete_fee_structure" ON fee_structure FOR DELETE TO anon, authenticated USING (true);

-- fee_payments
DROP POLICY IF EXISTS "anon_select_fee_payments" ON fee_payments;
CREATE POLICY "anon_select_fee_payments" ON fee_payments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_fee_payments" ON fee_payments;
CREATE POLICY "anon_insert_fee_payments" ON fee_payments FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_fee_payments" ON fee_payments;
CREATE POLICY "anon_update_fee_payments" ON fee_payments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_fee_payments" ON fee_payments;
CREATE POLICY "anon_delete_fee_payments" ON fee_payments FOR DELETE TO anon, authenticated USING (true);

-- report_cards
DROP POLICY IF EXISTS "anon_select_report_cards" ON report_cards;
CREATE POLICY "anon_select_report_cards" ON report_cards FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_report_cards" ON report_cards;
CREATE POLICY "anon_insert_report_cards" ON report_cards FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_report_cards" ON report_cards;
CREATE POLICY "anon_update_report_cards" ON report_cards FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_report_cards" ON report_cards;
CREATE POLICY "anon_delete_report_cards" ON report_cards FOR DELETE TO anon, authenticated USING (true);

-- report_card_subjects
DROP POLICY IF EXISTS "anon_select_report_card_subjects" ON report_card_subjects;
CREATE POLICY "anon_select_report_card_subjects" ON report_card_subjects FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_report_card_subjects" ON report_card_subjects;
CREATE POLICY "anon_insert_report_card_subjects" ON report_card_subjects FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_report_card_subjects" ON report_card_subjects;
CREATE POLICY "anon_update_report_card_subjects" ON report_card_subjects FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_report_card_subjects" ON report_card_subjects;
CREATE POLICY "anon_delete_report_card_subjects" ON report_card_subjects FOR DELETE TO anon, authenticated USING (true);

-- testimonials
DROP POLICY IF EXISTS "anon_select_testimonials" ON testimonials;
CREATE POLICY "anon_select_testimonials" ON testimonials FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_testimonials" ON testimonials;
CREATE POLICY "anon_insert_testimonials" ON testimonials FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_testimonials" ON testimonials;
CREATE POLICY "anon_update_testimonials" ON testimonials FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_testimonials" ON testimonials;
CREATE POLICY "anon_delete_testimonials" ON testimonials FOR DELETE TO anon, authenticated USING (true);

-- Grants: only what the Data API requests use.
GRANT SELECT, INSERT, UPDATE, DELETE ON sections, staff, students, fee_structure, fee_payments, report_cards, report_card_subjects, testimonials TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON sections, staff, students, fee_structure, fee_payments, report_cards, report_card_subjects, testimonials TO service_role;
GRANT USAGE ON SEQUENCE fee_payments_receipt_seq TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION set_receipt_number() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_receipt_number() TO authenticated;