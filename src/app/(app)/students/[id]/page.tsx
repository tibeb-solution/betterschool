import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db, today } from "@/lib/db";
import { requireUser, isStaff } from "@/lib/auth";
import { attendanceRate, getStudent, invoices } from "@/lib/queries";
import { etb, feeStatus, fullName } from "@/lib/format";
import { Badge, Card, PageHeader, StatCard, btnSecondary } from "@/components/ui";
import { setStudentStatus } from "../actions";

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  const { id } = await params;
  const sid = Number(id);
  if (!isStaff(session.role) && session.studentId !== sid) redirect("/dashboard");

  const student = getStudent(sid);
  if (!student) notFound();

  const d = db();
  const rate = attendanceRate(sid);
  const rows = d
    .prepare(
      `SELECT e.name AS exam, s.name AS subject, g.score
       FROM grades g JOIN exams e ON e.id = g.exam_id JOIN subjects s ON s.id = g.subject_id
       WHERE g.student_id = ? ORDER BY e.id, s.id`
    )
    .all(sid) as { exam: string; subject: string; score: number }[];
  const byExam = new Map<string, { subject: string; score: number }[]>();
  for (const r of rows) byExam.set(r.exam, [...(byExam.get(r.exam) ?? []), r]);
  const inv = invoices("WHERE i.student_id = ?", [sid]);
  const balance = inv.reduce((s, i) => s + (i.amount - i.paid), 0);
  const t = today();

  return (
    <>
      <PageHeader
        title={fullName(student)}
        subtitle={`${student.code} · ${student.class_label ?? "No class"} · Guardian: ${student.guardian_name ?? "-"} (${student.guardian_phone ?? "-"})`}
        actions={
          <>
            <Badge tone={student.status === "active" ? "ok" : "bad"}>{student.status}</Badge>
            {session.role === "admin" && (
              <form action={setStudentStatus}>
                <input type="hidden" name="id" value={student.id} />
                <input type="hidden" name="status" value={student.status === "active" ? "inactive" : "active"} />
                <button className={btnSecondary} type="submit">
                  Mark {student.status === "active" ? "inactive" : "active"}
                </button>
              </form>
            )}
            {isStaff(session.role) && (
              <Link href="/students" className={btnSecondary}>
                Back
              </Link>
            )}
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard label="Attendance" value={rate != null ? `${rate}%` : "-"} tone={rate != null && rate >= 90 ? "ok" : "warn"} hint="Present or late" />
        <StatCard label="Date of birth" value={student.dob ?? "-"} />
        <StatCard label="Balance due" value={etb(balance)} tone={balance > 0 ? "bad" : "ok"} hint={balance > 0 ? "Outstanding" : "All paid"} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {[...byExam.entries()].map(([exam, list]) => {
          const total = list.reduce((s, r) => s + r.score, 0);
          return (
            <Card key={exam} title={`Results - ${exam}`}>
              <ul className="divide-y divide-line text-sm">
                {list.map((r) => (
                  <li key={r.subject} className="flex justify-between py-2.5">
                    <span>{r.subject}</span>
                    <span className="font-semibold">{r.score}</span>
                  </li>
                ))}
                <li className="flex justify-between py-2.5 font-semibold">
                  <span>Average</span>
                  <span>{(total / list.length).toFixed(1)}</span>
                </li>
              </ul>
            </Card>
          );
        })}
      </div>

      <Card title="Invoices">
        <ul className="divide-y divide-line text-sm">
          {inv.map((i) => {
            const st = feeStatus(i.amount, i.paid, i.due_date, t);
            return (
              <li key={i.id} className="flex items-center justify-between py-3">
                <span>
                  {i.description} <span className="text-muted">· due {i.due_date}</span>
                </span>
                <span className="flex items-center gap-3">
                  {etb(i.amount)}
                  <Badge tone={st === "Paid" ? "ok" : st === "Overdue" ? "bad" : "warn"}>{st}</Badge>
                </span>
              </li>
            );
          })}
          {inv.length === 0 && <li className="py-3 text-muted">No invoices yet.</li>}
        </ul>
      </Card>
    </>
  );
}
