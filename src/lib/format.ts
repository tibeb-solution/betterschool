export const etb = (n: number) =>
  "ETB " + Math.round(n).toLocaleString("en-US");

export const fullName = (s: { first_name: string; last_name: string }) =>
  `${s.first_name} ${s.last_name}`;

export function feeStatus(amount: number, paid: number, due: string, today: string) {
  if (paid >= amount) return "Paid" as const;
  if (paid > 0) return due < today ? ("Overdue" as const) : ("Partial" as const);
  return due < today ? ("Overdue" as const) : ("Unpaid" as const);
}

export function gradeLabel(avg: number) {
  if (avg >= 90) return { label: "Excellent", tone: "ok" as const };
  if (avg >= 80) return { label: "Very good", tone: "ok" as const };
  if (avg >= 65) return { label: "Good", tone: "primary" as const };
  if (avg >= 50) return { label: "Satisfactory", tone: "warn" as const };
  return { label: "Needs help", tone: "bad" as const };
}
