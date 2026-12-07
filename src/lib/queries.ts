import { db } from "./db";

export interface ClassRow {
  id: number;
  name: string;
  section: string;
}

export interface StudentRow {
  id: number;
  code: string;
  first_name: string;
  last_name: string;
  gender: string;
  dob: string | null;
  class_id: number | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  status: string;
  class_label: string | null;
}

export interface InvoiceRow {
  id: number;
  student_id: number;
  description: string;
  amount: number;
  due_date: string;
  first_name: string;
  last_name: string;
  code: string;
  paid: number;
}

export const classLabel = (c: ClassRow) => `${c.name} - ${c.section}`;

export function allClasses(): ClassRow[] {
  return db().prepare("SELECT * FROM classes ORDER BY name, section").all() as ClassRow[];
}

export function getStudent(id: number): StudentRow | undefined {
  return db()
    .prepare(
      `SELECT s.*, c.name || ' - ' || c.section AS class_label
       FROM students s LEFT JOIN classes c ON c.id = s.class_id WHERE s.id = ?`
    )
    .get(id) as StudentRow | undefined;
}

export function attendanceRate(studentId: number): number | null {
  const r = db()
    .prepare(
      `SELECT COUNT(*) AS n, SUM(status IN ('present','late')) AS ok FROM attendance WHERE student_id = ?`
    )
    .get(studentId) as { n: number; ok: number | null };
  return r.n ? Math.round((100 * (r.ok ?? 0)) / r.n) : null;
}

export function invoices(whereSql = "", params: (string | number)[] = []): InvoiceRow[] {
  return db()
    .prepare(
      `SELECT i.*, s.first_name, s.last_name, s.code,
              COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0) AS paid
       FROM invoices i JOIN students s ON s.id = i.student_id
       ${whereSql}
       ORDER BY i.due_date DESC, i.id DESC`
    )
    .all(...params) as InvoiceRow[];
}

/** Average of all scores for a student in one exam (or null). */
export function examAverage(studentId: number, examId: number): number | null {
  const r = db()
    .prepare("SELECT AVG(score) AS a FROM grades WHERE student_id = ? AND exam_id = ?")
    .get(studentId, examId) as { a: number | null };
  return r.a;
}
