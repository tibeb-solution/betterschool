import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, Field, PageHeader, TableShell, Thead, btnDanger, btnPrimary, inputCls, td } from "@/components/ui";
import { createTeacher, deleteTeacher } from "./actions";

interface Teacher {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
}

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser(["admin"]);
  const { error } = await searchParams;
  const teachers = db().prepare("SELECT * FROM teachers ORDER BY name").all() as Teacher[];

  return (
    <>
      <PageHeader title="Teachers" subtitle="Staff profiles and subject assignments" />

      <TableShell>
        <Thead cols={["Name", "Subject", "Email", "Phone", ""]} />
        <tbody className="divide-y divide-line">
          {teachers.map((t) => (
            <tr key={t.id}>
              <td className={`${td} font-medium`}>{t.name}</td>
              <td className={td}>{t.subject ?? "-"}</td>
              <td className={td}>{t.email}</td>
              <td className={td}>{t.phone ?? "-"}</td>
              <td className={td}>
                <form action={deleteTeacher}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className={btnDanger} type="submit">
                    Remove
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </TableShell>

      <Card title="Add teacher" className="max-w-3xl">
        <p className="mb-4 text-sm text-muted">
          Set a unique initial password of at least 12 characters and share it with the teacher securely.
        </p>
        {error && (
          <p className="mb-4 rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-medium text-bad">
            {error === "2"
              ? "That email is already in use."
              : error === "3"
                ? "The initial password must be at least 12 characters."
                : "Name and email are required."}
          </p>
        )}
        <form action={createTeacher} className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <input name="name" required className={inputCls} />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required className={inputCls} />
          </Field>
          <Field label="Subject">
            <input name="subject" className={inputCls} />
          </Field>
          <Field label="Phone">
            <input name="phone" className={inputCls} />
          </Field>
          <Field label="Initial password">
            <input
              name="password"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              className={inputCls}
            />
          </Field>
          <div className="sm:col-span-2">
            <button className={btnPrimary} type="submit">
              Add teacher
            </button>
          </div>
        </form>
      </Card>
    </>
  );
}
