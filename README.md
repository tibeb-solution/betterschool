# EduManage - School Management System

A full-stack school management system built with **Next.js 16 (App Router, TypeScript)**, **Tailwind CSS v4** and **SQLite** (Node's built-in `node:sqlite`, so there is nothing native to compile). The UI follows the screens designed in Figma:

Figma design file: https://www.figma.com/design/zFFvZApFFyifKPsRfRJ8YQ (Login, Dashboard, Students, Attendance, Grades, Fees)

## Quick start

Requires **Node.js 22.13 or newer** (uses the built-in SQLite module; Node prints a harmless "SQLite is an experimental feature" notice on start).

```bash
npm install
npm run dev        # http://localhost:3000
```

Before starting the app, copy `.env.example` to `.env.local` and set `AUTH_SECRET` to a random value of at least 32 characters and each `DEMO_*_PASSWORD` to a unique value of at least 12 characters. For example, generate `AUTH_SECRET` with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Keep `.env.local` private; it is ignored by Git. Never prefix secrets with `NEXT_PUBLIC_`.

The first time the app runs it creates `data/school.db` and fills it with demo data (students, teachers, attendance, marks, invoices, announcements). To start over with fresh demo data: `npm run seed`, then start the app again.

For production:

```bash
npm run build
npm start
```

## Demo accounts

| Role    | Email               | Password environment variable |
|---------|---------------------|--------------------------------|
| Admin   | admin@school.edu    | `DEMO_ADMIN_PASSWORD`          |
| Teacher | teacher@school.edu  | `DEMO_TEACHER_PASSWORD`        |
| Parent  | parent@school.edu   | `DEMO_PARENT_PASSWORD`         |
| Student | student@school.edu  | `DEMO_STUDENT_PASSWORD`        |

The login page has quick-fill buttons for the email addresses; passwords are never prefilled. Seeded demo accounts are for local testing only. Set new passwords for real deployments, and do not use demo data with real student information.

## What is included

| Module | Admin | Teacher | Parent / Student |
|---|---|---|---|
| Dashboard (stats, 5-day attendance chart, announcements) | yes | yes | own child overview |
| Students (search, filter by class, add, activate/deactivate, delete, profile page) | full | view | own profile only |
| Teachers (list, add with auto-created login, remove) | yes | - | - |
| Classes and subjects (add, delete empty classes) | yes | - | - |
| Attendance (per class and date, present/late/absent + notes) | mark | mark | view own history |
| Grades (marks entry per subject, class results with total/average/rank) | yes | yes | view own results |
| Fees (invoices, payments, balances, overdue status) | full | - | view own invoices |
| Announcements (by audience) | post/delete | post | read |

Security basics: bcrypt-hashed passwords, signed httpOnly session cookie (JWT), role checks on every page and every server action, parameterised SQL.

## Project structure

```
src/
  app/
    login/                 login page + server actions (login/logout)
    (app)/                 everything behind sign-in (shared sidebar layout)
      dashboard/ students/ teachers/ classes/
      attendance/ grades/ fees/ announcements/
        page.tsx           server component (data + UI)
        actions.ts         server actions (writes, with role checks)
  components/              ui.tsx (buttons, cards, tables, badges), Nav.tsx
  lib/
    db.ts                  SQLite connection + schema (auto-created)
    seed.ts                demo data
    auth.ts                session + requireUser(roles)
    queries.ts, format.ts  shared helpers
scripts/reset-db.mjs       wipes the local database
```

## Database tables

`users`, `students`, `teachers`, `classes`, `subjects`, `exams`, `attendance`, `grades`, `invoices`, `payments`, `announcements` - see `src/lib/db.ts`. Because all data access goes through `src/lib/db.ts` and plain SQL, moving to PostgreSQL/MySQL later means changing that layer and the queries, not the pages.

## Not built yet (good next steps)

- Edit existing students/teachers, change password / forgot password
- Timetable, assignments/homework, library, transport, payroll, health records
- Parent accounts linked to several children
- SMS/email notifications, PDF report cards, Excel export
- Amharic/English language switch
- Automated tests, audit log, backups

## Configuration

| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | Random secret of at least 32 characters used to sign session cookies. Required in every environment. |
| `DEMO_ADMIN_PASSWORD` | Password for the seeded demo admin; at least 12 characters. |
| `DEMO_TEACHER_PASSWORD` | Password for the seeded demo teacher; at least 12 characters. |
| `DEMO_PARENT_PASSWORD` | Password for the seeded demo parent; at least 12 characters. |
| `DEMO_STUDENT_PASSWORD` | Password for the seeded demo student; at least 12 characters. |
| `COOKIE_SECURE` | Set to `true` when serving over HTTPS. |

Note: `data/school.db` is a local file, so deploy to a host with persistent disk (a VPS or Docker volume), not a serverless platform with an ephemeral filesystem.
