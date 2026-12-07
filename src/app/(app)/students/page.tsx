import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { allClasses, classLabel, type StudentRow } from "@/lib/queries";
import { Badge, Empty, PageHeader, TableShell, Thead, btnDanger, btnLink, btnPrimary, btnSecondary, inputCls, td } from "@/components/ui";
import { deleteStudent } from "./actions";

type Row = StudentRow & { att: number | null };

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; class?: string }>;
}) {
  const session = await requireUser(["admin", "teacher"]);
  const { q = "", class: cls = "" } = await searchParams;
  const isAdmin = session.role === "admin";

  const rows = db()
    .prepare(
      `SELECT s.*, c.name || ' - ' || c.section AS class_label,
              (SELECT ROUND(100.0 * SUM(a.status IN ('present','late')) / COUNT(*)) FROM attendance a WHERE a.student_id = s.id) AS att
       FROM students s LEFT JOIN classes c ON c.id = s.class_id
       WHERE (s.first_name || ' ' || s.last_name LIKE @q OR s.code LIKE @q)
         AND (@cls = '' OR s.class_id = CAST(@cls AS INTEGER))
       ORDER BY s.code`
    )
    .all({ q: `%${q}%`, cls }) as Row[];
  const classes = allClasses();

  return (
    <>
      <PageHeader
        title="Students"
        subtitle="Manage enrollment, profiles and class assignments"
        actions={
          isAdmin && (
            <Link href="/students/new" className={btnPrimary}>
              + Add student
            </Link>
          )
        }
      />

      <form className="flex flex-wrap gap-3" method="get">
        <input name="q" defaultValue={q} placeholder="Search by name or ID" className={`${inputCls} max-w-xs`} />
        <select name="class" defaultValue={cls} className={`${inputCls} max-w-[200px]`}>
          <option value="">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {classLabel(c)}
            </option>
          ))}
        </select>
        <button className={btnSecondary} type="submit">
          Filter
        </button>
      </form>

      <TableShell>
        <Thead cols={["ID", "Name", "Class", "Guardian", "Attendance", "Status", ""]} />
        <tbody className="divide-y divide-line">
          {rows.map((s) => (
            <tr key={s.id}>
              <td className={td}>{s.code}</td>
              <td className={`${td} font-medium`}>
                {s.first_name} {s.last_name}
              </td>
              <td className={td}>{s.class_label ?? "-"}</td>
              <td className={td}>{s.guardian_name ?? "-"}</td>
              <td className={td}>{s.att != null ? `${s.att}%` : "-"}</td>
              <td className={td}>
                <Badge tone={s.status === "active" ? (s.att != null && s.att < 80 ? "warn" : "ok") : "bad"}>
                  {s.status === "active" ? (s.att != null && s.att < 80 ? "At risk" : "Active") : "Inactive"}
                </Badge>
              </td>
              <td className={`${td} flex gap-4 whitespace-nowrap`}>
                <Link href={`/students/${s.id}`} className={btnLink}>
                  View
                </Link>
                {isAdmin && (
                  <form action={deleteStudent}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className={btnDanger} type="submit">
                      Delete
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </TableShell>
      {rows.length === 0 && <Empty>No students match your filters.</Empty>}
    </>
  );
}
