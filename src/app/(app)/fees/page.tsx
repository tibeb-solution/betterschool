import { db, today } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { invoices } from "@/lib/queries";
import { etb, feeStatus, fullName } from "@/lib/format";
import { Badge, Card, Empty, Field, PageHeader, StatCard, TableShell, Thead, btnPrimary, btnSecondary, inputCls, td } from "@/components/ui";
import { createInvoice, recordPayment } from "./actions";

const tone = { Paid: "ok", Partial: "warn", Unpaid: "muted", Overdue: "bad" } as const;

export default async function FeesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireUser(["admin", "student", "parent"]);
  const isAdmin = session.role === "admin";
  const { error } = await searchParams;
  const t = today();

  const list = isAdmin ? invoices() : session.studentId ? invoices("WHERE i.student_id = ?", [session.studentId]) : [];
  const billed = list.reduce((s, i) => s + i.amount, 0);
  const paid = list.reduce((s, i) => s + i.paid, 0);
  const overdue = list.filter((i) => feeStatus(i.amount, i.paid, i.due_date, t) === "Overdue").length;
  const students = isAdmin
    ? (db().prepare("SELECT id, code, first_name, last_name FROM students WHERE status = 'active' ORDER BY first_name").all() as { id: number; code: string; first_name: string; last_name: string }[])
    : [];

  return (
    <>
      <PageHeader title="Fees" subtitle="Invoices, payments and balances" />
      {error && (
        <p className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-medium text-bad">
          {error === "2" ? "Enter a valid payment for an invoice with a balance." : "Please fill in every invoice field with valid values."}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard label="Total billed" value={etb(billed)} />
        <StatCard label="Collected" value={etb(paid)} hint={billed ? `${Math.round((100 * paid) / billed)}% of billed` : undefined} tone="ok" />
        <StatCard label="Outstanding" value={etb(billed - paid)} hint={`${overdue} overdue invoice${overdue === 1 ? "" : "s"}`} tone={overdue ? "bad" : "muted"} />
      </div>

      <TableShell>
        <Thead cols={["Student", "Description", "Amount", "Paid", "Balance", "Due", "Status", ...(isAdmin ? ["Record payment"] : [])]} />
        <tbody className="divide-y divide-line">
          {list.map((i) => {
            const st = feeStatus(i.amount, i.paid, i.due_date, t);
            const balance = i.amount - i.paid;
            return (
              <tr key={i.id}>
                <td className={`${td} font-medium`}>{fullName(i)}</td>
                <td className={td}>{i.description}</td>
                <td className={td}>{etb(i.amount)}</td>
                <td className={td}>{etb(i.paid)}</td>
                <td className={td}>{etb(balance)}</td>
                <td className={td}>{i.due_date}</td>
                <td className={td}>
                  <Badge tone={tone[st]}>{st}</Badge>
                </td>
                {isAdmin && (
                  <td className={td}>
                    {balance > 0 ? (
                      <form action={recordPayment} className="flex items-center gap-2">
                        <input type="hidden" name="invoice_id" value={i.id} />
                        <input name="amount" type="number" min={1} max={balance} defaultValue={balance} className={`${inputCls} w-28`} />
                        <select name="method" className={`${inputCls} w-24`}>
                          <option value="cash">Cash</option>
                          <option value="bank">Bank</option>
                          <option value="mobile">Mobile</option>
                        </select>
                        <button className={btnSecondary} type="submit">
                          Pay
                        </button>
                      </form>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </TableShell>
      {list.length === 0 && <Empty>No invoices yet.</Empty>}

      {isAdmin && (
        <Card title="Create invoice" className="max-w-3xl">
          <form action={createInvoice} className="grid gap-4 sm:grid-cols-2">
            <Field label="Student">
              <select name="student_id" required className={inputCls}>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} - {fullName(s)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description">
              <input name="description" required placeholder="Tuition - Term 3" className={inputCls} />
            </Field>
            <Field label="Amount (ETB)">
              <input name="amount" type="number" min={1} required className={inputCls} />
            </Field>
            <Field label="Due date">
              <input name="due_date" type="date" required className={inputCls} />
            </Field>
            <div className="sm:col-span-2">
              <button className={btnPrimary} type="submit">
                Create invoice
              </button>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
