"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function saveGrades(formData: FormData) {
  await requireUser(["admin", "teacher"]);
  const classId = String(formData.get("class") ?? "");
  const examId = Number(formData.get("exam"));
  const subjectId = Number(formData.get("subject"));
  if (!examId || !subjectId) redirect("/grades");

  const d = db();
  const upsert = d.prepare(
    `INSERT INTO grades (student_id, subject_id, exam_id, score) VALUES (?, ?, ?, ?)
     ON CONFLICT(student_id, subject_id, exam_id) DO UPDATE SET score = excluded.score`
  );
  const remove = d.prepare("DELETE FROM grades WHERE student_id = ? AND subject_id = ? AND exam_id = ?");
  d.transaction(() => {
    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("score_")) continue;
      const sid = Number(key.slice(6));
      const raw = String(value).trim();
      if (!sid) continue;
      if (raw === "") {
        remove.run(sid, subjectId, examId);
        continue;
      }
      const n = Number(raw);
      if (Number.isNaN(n)) continue;
      upsert.run(sid, subjectId, examId, Math.max(0, Math.min(100, n)));
    }
  })();
  revalidatePath("/grades");
  redirect(`/grades?class=${classId}&exam=${examId}&subject=${subjectId}&saved=1`);
}
