"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, today } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const AUDIENCES = ["all", "teachers", "parents", "students"];

export async function createAnnouncement(formData: FormData) {
  const session = await requireUser(["admin", "teacher"]);
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const audience = String(formData.get("audience") ?? "all");
  if (!title || !body) redirect("/announcements?error=1");

  db()
    .prepare("INSERT INTO announcements (title, body, audience, author, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(title, body, AUDIENCES.includes(audience) ? audience : "all", session.name, today());
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
  redirect("/announcements");
}

export async function deleteAnnouncement(formData: FormData) {
  await requireUser(["admin"]);
  db().prepare("DELETE FROM announcements WHERE id = ?").run(Number(formData.get("id")));
  revalidatePath("/announcements");
}
