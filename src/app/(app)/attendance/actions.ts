"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const VALID = new Set(["present", "absent", "late"]);

export async function saveAttendance(formData: FormData) {
  await requireUser(["admin", "teacher"]);
  const classId = String(formData.get("class") ?? "");
  const date = String(formData.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) redirect(`/attendance?class=${classId}`);

  const d = db();
  const upsert = d.prepare(
    `INSERT INTO attendance (student_id, date, status, note) VALUES (?, ?, ?, ?)
     ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status, note = excluded.note`
  );
  d.transaction(() => {
    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("status_")) continue;
      const sid = Number(key.slice(7));
      const status = String(value);
      if (!sid || !VALID.has(status)) continue;
      const note = String(formData.get(`note_${sid}`) ?? "").trim() || null;
      upsert.run(sid, date, status, note);
    }
  })();
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  redirect(`/attendance?class=${classId}&date=${date}&saved=1`);
}
