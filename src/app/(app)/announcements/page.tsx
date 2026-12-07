import { db } from "@/lib/db";
import { requireUser, isStaff } from "@/lib/auth";
import { Badge, Card, Empty, Field, PageHeader, btnDanger, btnPrimary, inputCls } from "@/components/ui";
import { createAnnouncement, deleteAnnouncement } from "./actions";

interface Announcement {
  id: number;
  title: string;
  body: string;
  audience: string;
  author: string;
  created_at: string;
}

const audienceFor = { admin: "", teacher: "teachers", student: "students", parent: "parents" } as const;

export default async function AnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireUser();
  const { error } = await searchParams;
  const staff = isStaff(session.role);

  const list = (
    session.role === "admin"
      ? db().prepare("SELECT * FROM announcements ORDER BY created_at DESC, id DESC").all()
      : db()
          .prepare("SELECT * FROM announcements WHERE audience IN ('all', ?) ORDER BY created_at DESC, id DESC")
          .all(audienceFor[session.role])
  ) as Announcement[];

  return (
    <>
      <PageHeader title="Announcements" subtitle="News and notices for the school community" />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4">
          {list.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">{a.title}</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {a.created_at} · {a.author}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone="primary">{a.audience === "all" ? "Everyone" : a.audience}</Badge>
                  {session.role === "admin" && (
                    <form action={deleteAnnouncement}>
                      <input type="hidden" name="id" value={a.id} />
                      <button className={btnDanger} type="submit">
                        Delete
                      </button>
                    </form>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed">{a.body}</p>
            </Card>
          ))}
          {list.length === 0 && <Empty>No announcements yet.</Empty>}
        </div>

        {staff && (
          <Card title="Post announcement" className="h-fit">
            {error && <p className="mb-4 rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-medium text-bad">Title and message are required.</p>}
            <form action={createAnnouncement} className="flex flex-col gap-4">
              <Field label="Title">
                <input name="title" required className={inputCls} />
              </Field>
              <Field label="Audience">
                <select name="audience" className={inputCls}>
                  <option value="all">Everyone</option>
                  <option value="teachers">Teachers</option>
                  <option value="parents">Parents</option>
                  <option value="students">Students</option>
                </select>
              </Field>
              <Field label="Message">
                <textarea name="body" required rows={5} className={inputCls} />
              </Field>
              <button className={btnPrimary} type="submit">
                Publish
              </button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
