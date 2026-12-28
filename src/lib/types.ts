export interface Section {
  id: string;
  name: string;
  code: string;
  created_at: string;
}

export interface Staff {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
  phone_number: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface Student {
  id: string;
  reg_number: string;
  full_name: string;
  class_admitted: string;
  section_id: string | null;
  section_code: string | null;
  passport_url: string | null;
  status: string;
  admission_date: string | null;
  created_at: string;
}

export interface FeeStructure {
  id: string;
  class_admitted: string;
  academic_session: string;
  amount: number;
  created_at: string;
}

export interface FeePayment {
  id: string;
  student_id: string;
  amount_paid: number;
  academic_session: string;
  term: string | null;
  payment_date: string;
  receipt_number: string | null;
  recorded_by: string | null;
  notes: string | null;
  created_at: string;
}

export interface ReportCard {
  id: string;
  student_id: string;
  academic_session: string;
  term: string;
  class_admitted: string;
  total_score: number | null;
  average: number | null;
  position: number | null;
  remarks: string | null;
  published: boolean;
  created_at: string;
}

export interface ReportCardSubject {
  id: string;
  report_card_id: string;
  subject_name: string;
  score: number | null;
  created_at: string;
}

export interface Testimonial {
  id: string;
  student_id: string;
  academic_session: string;
  content: string;
  created_by: string | null;
  created_at: string;
}

export const CURRENT_SESSION = '2025/2026';
export const TERMS = ['First Term', 'Second Term', 'Third Term'];
export const CLASS_LEVELS = ['JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3'];
