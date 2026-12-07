"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function createTeacher(formData: FormData) {
  await requireUser(["admin"]);
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!name || !email) redirect("/teachers?error=1");
  if (password.length < 12) redirect("/teachers?error=3");

  const d = db();
  if (d.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) redirect("/teachers?error=2");

  d.transaction(() => {
    const userId = Number(
      d
        .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'teacher')")
        .run(name, email, bcrypt.hashSync(password, 10)).lastInsertRowid
    );
    d.prepare("INSERT INTO teachers (user_id, name, email, phone, subject) VALUES (?, ?, ?, ?, ?)").run(
      userId,
      name,
      email,
      str(formData, "phone") || null,
      str(formData, "subject") || null
    );
  })();
  revalidatePath("/teachers");
  redirect("/teachers");
}

export async function deleteTeacher(formData: FormData) {
  await requireUser(["admin"]);
  const d = db();
  const id = Number(formData.get("id"));
  const t = d.prepare("SELECT user_id FROM teachers WHERE id = ?").get(id) as { user_id: number | null } | undefined;
  d.transaction(() => {
    d.prepare("DELETE FROM teachers WHERE id = ?").run(id);
    if (t?.user_id) d.prepare("DELETE FROM users WHERE id = ?").run(t.user_id);
  })();
  revalidatePath("/teachers");
}
