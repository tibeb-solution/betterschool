"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function createInvoice(formData: FormData) {
  await requireUser(["admin"]);
  const studentId = Number(formData.get("student_id"));
  const description = str(formData, "description");
  const amount = Number(formData.get("amount"));
  const due = str(formData, "due_date");
  if (!studentId || !description || !(amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(due)) redirect("/fees?error=1");

  db().prepare("INSERT INTO invoices (student_id, description, amount, due_date) VALUES (?, ?, ?, ?)").run(studentId, description, amount, due);
  revalidatePath("/fees");
  redirect("/fees");
}

export async function recordPayment(formData: FormData) {
  await requireUser(["admin"]);
  const invoiceId = Number(formData.get("invoice_id"));
  const amount = Number(formData.get("amount"));
  const method = ["cash", "bank", "mobile"].includes(str(formData, "method")) ? str(formData, "method") : "cash";
  if (!invoiceId || !(amount > 0)) redirect("/fees?error=2");

  const d = db();
  const inv = d
    .prepare(
      `SELECT i.amount - COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0) AS balance
       FROM invoices i WHERE i.id = ?`
    )
    .get(invoiceId) as { balance: number } | undefined;
  if (!inv || inv.balance <= 0) redirect("/fees?error=2");

  // Never record more than what is still owed
  d.prepare("INSERT INTO payments (invoice_id, amount, method) VALUES (?, ?, ?)").run(invoiceId, Math.min(amount, inv.balance), method);
  revalidatePath("/fees");
  revalidatePath("/dashboard");
  redirect("/fees");
}
