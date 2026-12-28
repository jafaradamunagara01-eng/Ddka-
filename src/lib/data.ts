import { supabase } from './supabase';
import type {
  FeePayment,
  FeeStructure,
  ReportCard,
  ReportCardSubject,
  Section,
  Staff,
  Student,
  Testimonial,
} from './types';

export async function listStudents(): Promise<Student[]> {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .order('full_name');
  if (error) throw error;
  return data ?? [];
}

export async function listSections(): Promise<Section[]> {
  const { data, error } = await supabase.from('sections').select('*').order('code');
  if (error) throw error;
  return data ?? [];
}

export interface StaffPublic {
  id: string;
  username: string;
  full_name: string;
  phone_number: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export async function listStaff(): Promise<StaffPublic[]> {
  const { data, error } = await supabase
    .from('staff')
    .select('id, username, full_name, phone_number, role, is_active, created_at')
    .order('full_name');
  if (error) throw error;
  return data ?? [];
}

export async function listFeeStructure(): Promise<FeeStructure[]> {
  const { data, error } = await supabase.from('fee_structure').select('*');
  if (error) throw error;
  return data ?? [];
}

export async function listPayments(studentId?: string): Promise<FeePayment[]> {
  let q = supabase.from('fee_payments').select('*').order('payment_date', { ascending: false });
  if (studentId) q = q.eq('student_id', studentId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function listReportCards(studentId?: string): Promise<ReportCard[]> {
  let q = supabase.from('report_cards').select('*').order('academic_session');
  if (studentId) q = q.eq('student_id', studentId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function listSubjects(reportCardId: string): Promise<ReportCardSubject[]> {
  const { data, error } = await supabase
    .from('report_card_subjects')
    .select('*')
    .eq('report_card_id', reportCardId)
    .order('subject_name');
  if (error) throw error;
  return data ?? [];
}

export async function listTestimonials(studentId?: string): Promise<Testimonial[]> {
  let q = supabase.from('testimonials').select('*').order('created_at', { ascending: false });
  if (studentId) q = q.eq('student_id', studentId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function findStudentByRegNumber(regNumber: string): Promise<Student | null> {
  const { data } = await supabase
    .from('students')
    .select('*')
    .ilike('reg_number', regNumber.trim())
    .maybeSingle();
  return data ?? null;
}

export async function findStaffByUsername(username: string): Promise<Staff | null> {
  const { data } = await supabase
    .from('staff')
    .select('id, username, password_hash, full_name, phone_number, role, is_active, created_at')
    .ilike('username', username.trim())
    .maybeSingle();
  return data ?? null;
}

async function hashPassword(password: string): Promise<string> {
  const msg = new TextEncoder().encode('dka::' + password);
  const buf = await crypto.subtle.digest('SHA-256', msg);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyStaffPassword(
  username: string,
  password: string,
): Promise<Staff | null> {
  const staff = await findStaffByUsername(username);
  if (!staff || !staff.is_active) return null;
  const hash = await hashPassword(password);
  if (hash !== staff.password_hash) return null;
  return staff;
}

export async function createStaff(input: {
  username: string;
  password: string;
  full_name: string;
  phone_number: string | null;
  role: string;
}): Promise<void> {
  const password_hash = await hashPassword(input.password);
  const { error } = await supabase.from('staff').insert({
    username: input.username.trim(),
    password_hash,
    full_name: input.full_name,
    phone_number: input.phone_number,
    role: input.role,
  });
  if (error) throw error;
}

export async function updateStaffPassword(id: string, password: string): Promise<void> {
  const password_hash = await hashPassword(password);
  const { error } = await supabase.from('staff').update({ password_hash }).eq('id', id);
  if (error) throw error;
}

export async function deleteStaff(id: string): Promise<void> {
  const { error } = await supabase.from('staff').delete().eq('id', id);
  if (error) throw error;
}
