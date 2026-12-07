"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function createClass(formData: FormData) {
  await requireUser(["admin"]);
  const name = str(formData, "name");
  const section = str(formData, "section") || "A";
  if (!name) redirect("/classes?error=1");
  const exists = db().prepare("SELECT 1 FROM classes WHERE name = ? AND section = ?").get(name, section);
  if (exists) redirect("/classes?error=2");
  db().prepare("INSERT INTO classes (name, section) VALUES (?, ?)").run(name, section);
  revalidatePath("/classes");
  redirect("/classes");
}

export async function deleteClass(formData: FormData) {
  await requireUser(["admin"]);
  const id = Number(formData.get("id"));
  const used = db().prepare("SELECT COUNT(*) c FROM students WHERE class_id = ?").get(id) as { c: number };
  if (used.c > 0) redirect("/classes?error=3");
  db().prepare("DELETE FROM classes WHERE id = ?").run(id);
  revalidatePath("/classes");
}
