import Nav from "@/components/Nav";
import { requireUser, type Role } from "@/lib/auth";
import { logout } from "../login/actions";
import { btnSecondary } from "@/components/ui";

const NAV: Record<Role, { href: string; label: string }[]> = {
  admin: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/students", label: "Students" },
    { href: "/teachers", label: "Teachers" },
    { href: "/classes", label: "Classes" },
    { href: "/attendance", label: "Attendance" },
    { href: "/grades", label: "Grades" },
    { href: "/fees", label: "Fees" },
    { href: "/announcements", label: "Announcements" },
  ],
  teacher: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/students", label: "Students" },
    { href: "/attendance", label: "Attendance" },
    { href: "/grades", label: "Grades" },
    { href: "/announcements", label: "Announcements" },
  ],
  student: [
    { href: "/dashboard", label: "My overview" },
    { href: "/attendance", label: "Attendance" },
    { href: "/grades", label: "Grades" },
    { href: "/fees", label: "Fees" },
    { href: "/announcements", label: "Announcements" },
  ],
  parent: [
    { href: "/dashboard", label: "My child" },
    { href: "/attendance", label: "Attendance" },
    { href: "/grades", label: "Grades" },
    { href: "/fees", label: "Fees" },
    { href: "/announcements", label: "Announcements" },
  ],
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const initials = session.name
    .split(" ")
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-white px-4 py-6 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-3">
          <div className="h-8 w-8 rounded-lg bg-primary" />
          <span className="text-lg font-bold">EduManage</span>
        </div>
        <Nav items={NAV[session.role]} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] items-center justify-between border-b border-line bg-white px-6 md:px-8">
          <p className="text-sm text-muted">
            Signed in as <span className="font-semibold text-ink">{session.name}</span>{" "}
            <span className="capitalize">({session.role})</span>
          </p>
          <div className="flex items-center gap-3">
            <form action={logout}>
              <button type="submit" className={btnSecondary}>
                Sign out
              </button>
            </form>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-white">
              {initials || "U"}
            </div>
          </div>
        </header>

        {/* Mobile nav */}
        <div className="overflow-x-auto border-b border-line bg-white px-4 py-2 md:hidden">
          <div className="flex gap-2 whitespace-nowrap text-sm">
            {NAV[session.role].map((n) => (
              <a key={n.href} href={n.href} className="rounded-lg px-3 py-1.5 font-medium text-muted hover:bg-slate-50">
                {n.label}
              </a>
            ))}
          </div>
        </div>

        <main className="flex flex-1 flex-col gap-6 px-6 py-7 md:px-8">{children}</main>
      </div>
    </div>
  );
}
