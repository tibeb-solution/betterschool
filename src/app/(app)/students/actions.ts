"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function createStudent(formData: FormData) {
  await requireUser(["admin"]);
  const first = str(formData, "first_name");
  const last = str(formData, "last_name");
  if (!first || !last) redirect("/students/new?error=1");

  const d = db();
  const next = (d.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(code, 3) AS INTEGER)), 1000) + 1 AS n FROM students").get() as { n: number }).n;
  const classId = Number(str(formData, "class_id")) || null;
  d.prepare(
    `INSERT INTO students (code, first_name, last_name, gender, dob, class_id, guardian_name, guardian_phone, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')`
  ).run(
    `S-${next}`,
    first,
    last,
    str(formData, "gender") === "M" ? "M" : "F",
    str(formData, "dob") || null,
    classId,
    str(formData, "guardian_name") || null,
    str(formData, "guardian_phone") || null
  );
  revalidatePath("/students");
  redirect("/students");
}

export async function setStudentStatus(formData: FormData) {
  await requireUser(["admin"]);
  const id = Number(formData.get("id"));
  const status = str(formData, "status") === "active" ? "active" : "inactive";
  db().prepare("UPDATE students SET status = ? WHERE id = ?").run(status, id);
  revalidatePath("/students");
  revalidatePath(`/students/${id}`);
}

export async function deleteStudent(formData: FormData) {
  await requireUser(["admin"]);
  db().prepare("DELETE FROM students WHERE id = ?").run(Number(formData.get("id")));
  revalidatePath("/students");
  redirect("/students");
}
