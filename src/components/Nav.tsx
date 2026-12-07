"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((it) => {
        const active = pathname === it.href || pathname.startsWith(it.href + "/");
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
              active
                ? "bg-primary-soft font-semibold text-primary"
                : "font-medium text-muted hover:bg-slate-50"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${active ? "bg-primary" : "bg-slate-300"}`} />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
