import Link from "next/link";
import { db, today } from "@/lib/db";
import { requireUser, isStaff } from "@/lib/auth";
import { attendanceRate, getStudent, invoices } from "@/lib/queries";
import { etb, feeStatus, fullName, gradeLabel } from "@/lib/format";
import { Badge, Card, PageHeader, StatCard, btnLink } from "@/components/ui";

export default async function DashboardPage() {
  const session = await requireUser();
  if (!isStaff(session.role)) return <FamilyDashboard studentId={session.studentId} role={session.role} />;

  const d = db();
  const students = (d.prepare("SELECT COUNT(*) c FROM students WHERE status = 'active'").get() as { c: number }).c;
  const teachers = (d.prepare("SELECT COUNT(*) c FROM teachers").get() as { c: number }).c;
  const days = (
    d
      .prepare(
        `SELECT date, SUM(status IN ('present','late')) AS ok, COUNT(*) AS n
         FROM attendance GROUP BY date ORDER BY date DESC LIMIT 5`
      )
      .all() as { date: string; ok: number; n: number }[]
  ).reverse();
  const latest = days[days.length - 1];
  const latestRate = latest ? Math.round((100 * latest.ok) / latest.n) : 0;
  const billed = (d.prepare("SELECT COALESCE(SUM(amount),0) s FROM invoices").get() as { s: number }).s;
  const paid = (d.prepare("SELECT COALESCE(SUM(amount),0) s FROM payments").get() as { s: number }).s;
  const collected = billed ? Math.round((100 * paid) / billed) : 0;
  const announcements = d
    .prepare(
      `SELECT * FROM announcements WHERE ? = 'admin' OR audience IN ('all', ?) ORDER BY created_at DESC, id DESC LIMIT 4`
    )
    .all(session.role, session.role === "teacher" ? "teachers" : "all") as {
    id: number;
    title: string;
    audience: string;
    created_at: string;
  }[];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Welcome back, here is what is happening today" />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active students" value={students.toLocaleString()} hint="Currently enrolled" tone="ok" />
        <StatCard label="Teachers" value={String(teachers)} hint="On staff" />
        <StatCard
          label="Attendance (latest day)"
          value={`${latestRate}%`}
          hint={latest ? latest.date : "No data yet"}
          tone={latestRate >= 90 ? "ok" : "warn"}
        />
        <StatCard
          label="Fees collected"
          value={`${collected}%`}
          hint={`${etb(billed - paid)} outstanding`}
          tone={collected >= 80 ? "ok" : "bad"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card title="Attendance - last 5 school days">
          <div className="flex h-[240px] items-end gap-6">
            {days.map((day) => {
              const rate = Math.round((100 * day.ok) / day.n);
              return (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-xs font-medium text-muted">{rate}%</span>
                  <div
                    className="w-full max-w-[56px] rounded-lg bg-primary"
                    style={{ height: `${Math.max(12, (rate - 60) * 4.5)}px` }}
                  />
                  <span className="text-xs text-muted">{day.date.slice(5)}</span>
                </div>
              );
            })}
            {days.length === 0 && <p className="text-sm text-muted">No attendance recorded yet.</p>}
          </div>
        </Card>

        <Card title="Announcements">
          <ul className="flex flex-col gap-4">
            {announcements.map((a) => (
              <li key={a.id}>
                <p className="text-sm font-semibold">{a.title}</p>
                <p className="text-xs text-muted">
                  {a.created_at} · {a.audience === "all" ? "Everyone" : a.audience}
                </p>
              </li>
            ))}
          </ul>
          <Link href="/announcements" className={`${btnLink} mt-5 inline-block`}>
            View all
          </Link>
        </Card>
      </div>
    </>
  );
}

function FamilyDashboard({ studentId, role }: { studentId: number | null; role: string }) {
  const student = studentId ? getStudent(studentId) : undefined;
  if (!student)
    return <PageHeader title="Dashboard" subtitle="No student is linked to this account yet. Ask the school office." />;

  const rate = attendanceRate(student.id);
  const exam = db()
    .prepare(
      `SELECT e.id, e.name FROM exams e JOIN grades g ON g.exam_id = e.id
       WHERE g.student_id = ? GROUP BY e.id ORDER BY e.id ASC LIMIT 1`
    )
    .get(student.id) as { id: number; name: string } | undefined;
  const avg = exam
    ? (db().prepare("SELECT AVG(score) a FROM grades WHERE student_id = ? AND exam_id = ?").get(student.id, exam.id) as { a: number }).a
    : null;
  const inv = invoices("WHERE i.student_id = ?", [student.id]);
  const balance = inv.reduce((sum, i) => sum + (i.amount - i.paid), 0);
  const label = avg != null ? gradeLabel(avg) : null;
  const t = today();

  return (
    <>
      <PageHeader
        title={role === "parent" ? `${student.first_name}'s overview` : `Hello, ${student.first_name}`}
        subtitle={`${fullName(student)} · ${student.class_label ?? "No class"} · ${student.code}`}
      />
      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard
          label="Attendance"
          value={rate != null ? `${rate}%` : "-"}
          hint="Present or late, all recorded days"
          tone={rate != null && rate >= 90 ? "ok" : "warn"}
        />
        <StatCard
          label={exam ? `Average - ${exam.name}` : "Average"}
          value={avg != null ? avg.toFixed(1) : "-"}
          hint={label?.label}
          tone={label?.tone ?? "muted"}
        />
        <StatCard
          label="Outstanding balance"
          value={etb(balance)}
          hint={balance > 0 ? "See the Fees page" : "All paid"}
          tone={balance > 0 ? "bad" : "ok"}
        />
      </div>
      <Card title="Invoices">
        <ul className="divide-y divide-line">
          {inv.map((i) => {
            const st = feeStatus(i.amount, i.paid, i.due_date, t);
            return (
              <li key={i.id} className="flex items-center justify-between py-3 text-sm">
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
        </ul>
      </Card>
    </>
  );
}
