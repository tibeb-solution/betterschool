import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSession()) redirect("/dashboard");
  const { error } = await searchParams;

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-center gap-4 bg-primary px-10 py-16 text-white lg:px-16">
        <div className="h-14 w-14 rounded-2xl bg-white/95" />
        <h2 className="text-5xl font-bold">EduManage</h2>
        <p className="max-w-[560px] text-lg text-indigo-100">
          One place to run your whole school: admissions, attendance, grades, fees and parent
          communication.
        </p>
      </section>
      <section className="flex items-center justify-center bg-white px-6 py-16">
        <LoginForm error={Boolean(error)} />
      </section>
    </main>
  );
}
