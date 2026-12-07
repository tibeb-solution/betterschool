"use client";

import { useState } from "react";
import { login } from "./actions";
import { btnPrimary, inputCls } from "@/components/ui";

const roles = [
  { key: "Admin", email: "admin@school.edu" },
  { key: "Teacher", email: "teacher@school.edu" },
  { key: "Student", email: "student@school.edu" },
  { key: "Parent", email: "parent@school.edu" },
];

export default function LoginForm({ error }: { error: boolean }) {
  const [role, setRole] = useState(roles[0]);

  return (
    <form action={login} className="flex w-full max-w-[400px] flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-muted">Sign in to your account to continue</p>
      </div>

      {error && (
        <p className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-medium text-bad">
          Incorrect email or password.
        </p>
      )}

      <div>
        <span className="mb-1.5 block text-[13px] font-medium">Demo account (click to fill)</span>
        <div className="flex flex-wrap gap-2">
          {roles.map((r) => (
            <button
              type="button"
              key={r.key}
              onClick={() => setRole(r)}
              className={`cursor-pointer rounded-full px-3.5 py-2 text-[13px] font-medium ${
                role.key === r.key
                  ? "bg-primary text-white"
                  : "border border-line bg-white text-muted hover:bg-slate-50"
              }`}
            >
              {r.key}
            </button>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium">Email</span>
        <input key={role.email} name="email" type="email" required defaultValue={role.email} className={inputCls} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium">Password</span>
        <input key={role.email} name="password" type="password" required autoComplete="current-password" className={inputCls} />
      </label>

      <button type="submit" className={btnPrimary}>
        Sign in
      </button>
    </form>
  );
}
