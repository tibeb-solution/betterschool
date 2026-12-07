import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { allClasses, classLabel } from "@/lib/queries";
import { Card, Field, PageHeader, btnPrimary, btnSecondary, inputCls } from "@/components/ui";
import { createStudent } from "../actions";

export default async function NewStudentPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser(["admin"]);
  const { error } = await searchParams;
  const classes = allClasses();

  return (
    <>
      <PageHeader title="Add student" subtitle="Enroll a new student and assign a class" />
      <Card className="max-w-2xl">
        <form action={createStudent} className="grid gap-5 sm:grid-cols-2">
          {error && (
            <p className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-medium text-bad sm:col-span-2">
              First and last name are required.
            </p>
          )}
          <Field label="First name">
            <input name="first_name" required className={inputCls} />
          </Field>
          <Field label="Last name">
            <input name="last_name" required className={inputCls} />
          </Field>
          <Field label="Gender">
            <select name="gender" className={inputCls}>
              <option value="F">Female</option>
              <option value="M">Male</option>
            </select>
          </Field>
          <Field label="Date of birth">
            <input name="dob" type="date" className={inputCls} />
          </Field>
          <Field label="Class">
            <select name="class_id" className={inputCls}>
              <option value="">Unassigned</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {classLabel(c)}
                </option>
              ))}
            </select>
          </Field>
          <span />
          <Field label="Guardian name">
            <input name="guardian_name" className={inputCls} />
          </Field>
          <Field label="Guardian phone">
            <input name="guardian_phone" className={inputCls} placeholder="+251..." />
          </Field>
          <div className="flex gap-3 sm:col-span-2">
            <button type="submit" className={btnPrimary}>
              Save student
            </button>
            <Link href="/students" className={btnSecondary}>
              Cancel
            </Link>
          </div>
        </form>
      </Card>
    </>
  );
}
