import { db, today } from "@/lib/db";
import { requireUser, isStaff } from "@/lib/auth";
import { allClasses, classLabel, attendanceRate } from "@/lib/queries";
import { Badge, Card, Empty, PageHeader, StatCard, TableShell, Thead, btnPrimary, btnSecondary, inputCls, td } from "@/components/ui";
import { saveAttendance } from "./actions";

type Status = "present" | "absent" | "late";
const tone: Record<Status, "ok" | "bad" | "warn"> = { present: "ok", absent: "bad", late: "warn" };
const peer: Record<Status, string> = {
  present: "peer-checked:border-ok peer-checked:bg-ok-soft peer-checked:text-ok",
  late: "peer-checked:border-warn peer-checked:bg-warn-soft peer-checked:text-warn",
  absent: "peer-checked:border-bad peer-checked:bg-bad-soft peer-checked:text-bad",
};
const label: Record<Status, string> = { present: "Present", late: "Late", absent: "Absent" };

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; date?: string; saved?: string }>;
}) {
  const session = await requireUser();
  if (!isStaff(session.role)) return <FamilyAttendance studentId={session.studentId} />;

  const sp = await searchParams;
  const classes = allClasses();
  const classId = Number(sp.class) || classes[0]?.id;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today();

  const students = db()
    .prepare(
      `SELECT s.id, s.code, s.first_name, s.last_name, a.status, a.note
       FROM students s LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ?
       WHERE s.class_id = ? AND s.status = 'active' ORDER BY s.first_name`
    )
    .all(date, classId ?? 0) as { id: number; code: string; first_name: string; last_name: string; status: Status | null; note: string | null }[];

  const counts = { present: 0, late: 0, absent: 0 };
  for (const s of students) if (s.status) counts[s.status]++;
  const marked = students.filter((s) => s.status).length;

  return (
    <>
      <PageHeader title="Attendance" subtitle="Mark daily attendance by class" />

      <form method="get" className="flex flex-wrap items-center gap-3">
        <select name="class" defaultValue={classId} className={`${inputCls} max-w-[200px]`}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {classLabel(c)}
            </option>
          ))}
        </select>
        <input type="date" name="date" defaultValue={date} className={`${inputCls} max-w-[200px]`} />
        <button className={btnSecondary} type="submit">
          Load
        </button>
        {sp.saved && <Badge tone="ok">Attendance saved</Badge>}
      </form>

      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard label="Present" value={String(counts.present)} hint={`of ${students.length} students`} tone="ok" />
        <StatCard label="Absent" value={String(counts.absent)} hint={marked ? "Marked today" : "Not marked yet"} tone="bad" />
        <StatCard label="Late" value={String(counts.late)} tone="warn" />
      </div>

      <form action={saveAttendance} className="flex flex-col gap-4">
        <input type="hidden" name="class" value={classId} />
        <input type="hidden" name="date" value={date} />
        <TableShell>
          <Thead cols={["ID", "Student", "Status", "Note"]} />
          <tbody className="divide-y divide-line">
            {students.map((s) => (
              <tr key={s.id}>
                <td className={td}>{s.code}</td>
                <td className={`${td} font-medium`}>
                  {s.first_name} {s.last_name}
                </td>
                <td className={td}>
                  <div className="flex gap-2">
                    {(["present", "late", "absent"] as Status[]).map((st) => (
                      <label key={st} className="cursor-pointer">
                        <input
                          type="radio"
                          name={`status_${s.id}`}
                          value={st}
                          defaultChecked={(s.status ?? "present") === st}
                          className="peer sr-only"
                        />
                        <span
                          className={`inline-block rounded-full border border-line px-3 py-1 text-xs font-medium text-muted ${peer[st]}`}
                        >
                          {label[st]}
                        </span>
                      </label>
                    ))}
                  </div>
                </td>
                <td className={td}>
                  <input name={`note_${s.id}`} defaultValue={s.note ?? ""} placeholder="Optional note" className={inputCls} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
        {students.length === 0 ? (
          <Empty>No active students in this class.</Empty>
        ) : (
          <div>
            <button type="submit" className={btnPrimary}>
              Save attendance
            </button>
          </div>
        )}
      </form>
    </>
  );
}

function FamilyAttendance({ studentId }: { studentId: number | null }) {
  if (!studentId) return <PageHeader title="Attendance" subtitle="No student is linked to this account." />;
  const rows = db()
    .prepare("SELECT date, status, note FROM attendance WHERE student_id = ? ORDER BY date DESC LIMIT 60")
    .all(studentId) as { date: string; status: Status; note: string | null }[];
  const rate = attendanceRate(studentId);

  return (
    <>
      <PageHeader title="Attendance" subtitle="Daily attendance record" />
      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard label="Attendance rate" value={rate != null ? `${rate}%` : "-"} tone={rate != null && rate >= 90 ? "ok" : "warn"} hint="Present or late" />
      </div>
      <Card className="p-0">
        <TableShell>
          <Thead cols={["Date", "Status", "Note"]} />
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.date}>
                <td className={td}>{r.date}</td>
                <td className={td}>
                  <Badge tone={tone[r.status]}>{label[r.status]}</Badge>
                </td>
                <td className={td}>{r.note ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </Card>
    </>
  );
}
