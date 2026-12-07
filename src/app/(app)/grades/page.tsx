import { db } from "@/lib/db";
import { requireUser, isStaff } from "@/lib/auth";
import { allClasses, classLabel } from "@/lib/queries";
import { gradeLabel } from "@/lib/format";
import { Badge, Card, Empty, PageHeader, TableShell, Thead, btnPrimary, btnSecondary, inputCls, td } from "@/components/ui";
import { saveGrades } from "./actions";

interface Named {
  id: number;
  name: string;
}

export default async function GradesPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; exam?: string; subject?: string; saved?: string }>;
}) {
  const session = await requireUser();
  const d = db();
  const exams = d.prepare("SELECT * FROM exams ORDER BY id").all() as Named[];
  const subjects = d.prepare("SELECT * FROM subjects ORDER BY id").all() as Named[];

  if (!isStaff(session.role)) return <FamilyGrades studentId={session.studentId} exams={exams} subjects={subjects} />;

  const sp = await searchParams;
  const classes = allClasses();
  const classId = Number(sp.class) || classes[0]?.id;
  const examId = Number(sp.exam) || exams[0]?.id;
  const subjectId = Number(sp.subject) || subjects[0]?.id;

  const students = d
    .prepare("SELECT id, code, first_name, last_name FROM students WHERE class_id = ? AND status = 'active' ORDER BY first_name")
    .all(classId ?? 0) as { id: number; code: string; first_name: string; last_name: string }[];
  const scores = d
    .prepare(
      `SELECT g.student_id, g.subject_id, g.score FROM grades g JOIN students s ON s.id = g.student_id
       WHERE s.class_id = ? AND g.exam_id = ?`
    )
    .all(classId ?? 0, examId ?? 0) as { student_id: number; subject_id: number; score: number }[];
  const map = new Map(scores.map((s) => [`${s.student_id}:${s.subject_id}`, s.score]));

  const results = students
    .map((s) => {
      const vals = subjects.map((sub) => map.get(`${s.id}:${sub.id}`));
      const filled = vals.filter((v): v is number => v != null);
      const total = filled.reduce((a, b) => a + b, 0);
      return { s, vals, total, avg: filled.length ? total / filled.length : null };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <>
      <PageHeader title="Grades" subtitle="Enter marks and review class results" />

      <form method="get" className="flex flex-wrap items-center gap-3">
        <select name="class" defaultValue={classId} className={`${inputCls} max-w-[200px]`}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {classLabel(c)}
            </option>
          ))}
        </select>
        <select name="exam" defaultValue={examId} className={`${inputCls} max-w-[220px]`}>
          {exams.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <select name="subject" defaultValue={subjectId} className={`${inputCls} max-w-[200px]`}>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className={btnSecondary} type="submit">
          Load
        </button>
        {sp.saved && <Badge tone="ok">Marks saved</Badge>}
      </form>

      <h2 className="text-lg font-semibold">Class results</h2>
      <TableShell>
        <Thead cols={["Student", ...subjects.map((s) => s.name), "Total", "Average", "Rank", "Result"]} />
        <tbody className="divide-y divide-line">
          {results.map((r, i) => {
            const lab = r.avg != null ? gradeLabel(r.avg) : null;
            return (
              <tr key={r.s.id}>
                <td className={`${td} font-medium`}>
                  {r.s.first_name} {r.s.last_name}
                </td>
                {r.vals.map((v, j) => (
                  <td key={j} className={td}>
                    {v ?? "-"}
                  </td>
                ))}
                <td className={td}>{r.total}</td>
                <td className={td}>{r.avg != null ? r.avg.toFixed(1) : "-"}</td>
                <td className={td}>{r.avg != null ? i + 1 : "-"}</td>
                <td className={td}>{lab && <Badge tone={lab.tone}>{lab.label}</Badge>}</td>
              </tr>
            );
          })}
        </tbody>
      </TableShell>
      {students.length === 0 && <Empty>No active students in this class.</Empty>}

      {students.length > 0 && (
        <Card title={`Enter marks - ${subjects.find((s) => s.id === subjectId)?.name ?? ""}`} className="max-w-xl">
          <form action={saveGrades} className="flex flex-col gap-4">
            <input type="hidden" name="class" value={classId} />
            <input type="hidden" name="exam" value={examId} />
            <input type="hidden" name="subject" value={subjectId} />
            <ul className="divide-y divide-line">
              {students.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="font-medium">
                    {s.first_name} {s.last_name}
                  </span>
                  <input
                    type="number"
                    name={`score_${s.id}`}
                    min={0}
                    max={100}
                    step="0.5"
                    defaultValue={map.get(`${s.id}:${subjectId}`) ?? ""}
                    className={`${inputCls} w-24`}
                    placeholder="0-100"
                  />
                </li>
              ))}
            </ul>
            <div>
              <button className={btnPrimary} type="submit">
                Save marks
              </button>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}

function FamilyGrades({ studentId, exams, subjects }: { studentId: number | null; exams: Named[]; subjects: Named[] }) {
  if (!studentId) return <PageHeader title="Grades" subtitle="No student is linked to this account." />;
  const rows = db()
    .prepare("SELECT subject_id, exam_id, score FROM grades WHERE student_id = ?")
    .all(studentId) as { subject_id: number; exam_id: number; score: number }[];
  const map = new Map(rows.map((r) => [`${r.exam_id}:${r.subject_id}`, r.score]));

  return (
    <>
      <PageHeader title="Grades" subtitle="Exam results by subject" />
      <div className="grid gap-5 lg:grid-cols-2">
        {exams.map((e) => {
          const vals = subjects.map((s) => map.get(`${e.id}:${s.id}`)).filter((v): v is number => v != null);
          if (vals.length === 0) return null;
          const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
          const lab = gradeLabel(avg);
          return (
            <Card key={e.id} title={e.name}>
              <ul className="divide-y divide-line text-sm">
                {subjects.map((s) => (
                  <li key={s.id} className="flex justify-between py-2.5">
                    <span>{s.name}</span>
                    <span className="font-semibold">{map.get(`${e.id}:${s.id}`) ?? "-"}</span>
                  </li>
                ))}
                <li className="flex items-center justify-between py-2.5 font-semibold">
                  <span>Average</span>
                  <span className="flex items-center gap-3">
                    {avg.toFixed(1)} <Badge tone={lab.tone}>{lab.label}</Badge>
                  </span>
                </li>
              </ul>
            </Card>
          );
        })}
      </div>
    </>
  );
}
