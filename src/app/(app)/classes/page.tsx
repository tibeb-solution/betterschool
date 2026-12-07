import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, Field, PageHeader, TableShell, Thead, btnDanger, btnLink, btnPrimary, inputCls, td } from "@/components/ui";
import { createClass, deleteClass } from "./actions";

export default async function ClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser(["admin"]);
  const { error } = await searchParams;
  const rows = db()
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM students s WHERE s.class_id = c.id) AS students
       FROM classes c ORDER BY c.name, c.section`
    )
    .all() as { id: number; name: string; section: string; students: number }[];
  const subjects = db().prepare("SELECT name FROM subjects ORDER BY id").all() as { name: string }[];

  const messages: Record<string, string> = {
    "1": "Class name is required.",
    "2": "That class and section already exist.",
    "3": "Move or remove the students in this class before deleting it.",
  };

  return (
    <>
      <PageHeader title="Classes" subtitle="Grades, sections and subjects" />
      {error && (
        <p className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-medium text-bad">{messages[error]}</p>
      )}

      <TableShell>
        <Thead cols={["Class", "Section", "Students", ""]} />
        <tbody className="divide-y divide-line">
          {rows.map((c) => (
            <tr key={c.id}>
              <td className={`${td} font-medium`}>{c.name}</td>
              <td className={td}>{c.section}</td>
              <td className={td}>
                <Link href={`/students?class=${c.id}`} className={btnLink}>
                  {c.students} students
                </Link>
              </td>
              <td className={td}>
                <form action={deleteClass}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className={btnDanger} type="submit">
                    Delete
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </TableShell>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Add class">
          <form action={createClass} className="grid gap-4 sm:grid-cols-2">
            <Field label="Class name">
              <input name="name" placeholder="Grade 12" required className={inputCls} />
            </Field>
            <Field label="Section">
              <input name="section" placeholder="A" className={inputCls} />
            </Field>
            <div className="sm:col-span-2">
              <button className={btnPrimary} type="submit">
                Add class
              </button>
            </div>
          </form>
        </Card>
        <Card title="Subjects">
          <ul className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <li key={s.name} className="rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary">
                {s.name}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
