import type { Db } from "./db";
import bcrypt from "bcryptjs";

function addDays(base: Date, n: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Populates a brand new database with demo data. Deterministic (seeded PRNG). */
export function seed(d: Db) {
  const demoPassword = (name: string) => {
    const password = process.env[name];
    if (!password || password.length < 12) {
      throw new Error(`${name} must be set to at least 12 characters before seeding.`);
    }
    return password;
  };
  const demoPasswords = {
    admin: demoPassword("DEMO_ADMIN_PASSWORD"),
    teacher: demoPassword("DEMO_TEACHER_PASSWORD"),
    parent: demoPassword("DEMO_PARENT_PASSWORD"),
    student: demoPassword("DEMO_STUDENT_PASSWORD"),
  };
  let s = 42;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const hash = (p: string) => bcrypt.hashSync(p, 10);
  const now = new Date();

  const tx = d.transaction(() => {
    // Classes
    const insClass = d.prepare("INSERT INTO classes (name, section) VALUES (?, ?)");
    const classIds: number[] = [];
    for (const [n, sec] of [
      ["Grade 7", "A"], ["Grade 8", "A"], ["Grade 9", "A"],
      ["Grade 9", "B"], ["Grade 10", "A"], ["Grade 11", "A"],
    ]) classIds.push(Number(insClass.run(n, sec).lastInsertRowid));

    // Subjects & exams
    const subjectNames = ["Mathematics", "English", "Science", "Amharic", "Social Studies"];
    const insSubject = d.prepare("INSERT INTO subjects (name) VALUES (?)");
    const subjectIds = subjectNames.map((n) => Number(insSubject.run(n).lastInsertRowid));
    const insExam = d.prepare("INSERT INTO exams (name) VALUES (?)");
    const examIds = ["Term 2 - Midterm", "Term 1 - Final"].map((n) => Number(insExam.run(n).lastInsertRowid));

    // Students
    const first = ["Abel", "Hana", "Samuel", "Selam", "Yonas", "Liya", "Dawit", "Meron", "Kidus", "Tigist", "Nahom", "Bethel", "Eyob", "Ruth", "Henok", "Saba", "Biniam", "Mahlet", "Fitsum", "Rediet", "Natnael", "Eden", "Robel", "Kalkidan", "Yared", "Helen", "Amanuel", "Sara", "Mikias", "Tsion"];
    const father = ["Tesfaye", "Girma", "Kebede", "Mulugeta", "Desta", "Abebe", "Negash", "Bekele", "Alemu", "Haile", "Worku", "Tadesse", "Lemma", "Assefa", "Wondimu"];
    const insStudent = d.prepare(
      `INSERT INTO students (code, first_name, last_name, gender, dob, class_id, guardian_name, guardian_phone, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const studentIds: number[] = [];
    first.forEach((fn, i) => {
      const ln = father[i % father.length];
      const gender = ["Hana", "Selam", "Liya", "Meron", "Tigist", "Bethel", "Ruth", "Saba", "Mahlet", "Rediet", "Eden", "Kalkidan", "Helen", "Sara", "Tsion"].includes(fn) ? "F" : "M";
      const status = i === 6 ? "inactive" : "active";
      const year = 2008 + (i % 6);
      studentIds.push(
        Number(
          insStudent.run(
            `S-${1001 + i}`, fn, ln, gender, `${year}-0${1 + (i % 9)}-1${i % 9}`,
            classIds[i % classIds.length], `${father[(i + 3) % father.length]} ${ln}`,
            `+2519${String(10000000 + i * 1371).slice(0, 8)}`, status
          ).lastInsertRowid
        )
      );
    });

    // Users (demo accounts)
    const insUser = d.prepare("INSERT INTO users (name, email, password_hash, role, student_id) VALUES (?, ?, ?, ?, ?)");
    insUser.run("Muaz Admin", "admin@school.edu", hash(demoPasswords.admin), "admin", null);
    const teacherUserId = Number(insUser.run("Mr. Daniel Bekele", "teacher@school.edu", hash(demoPasswords.teacher), "teacher", null).lastInsertRowid);
    insUser.run("Tesfaye Bekele (Parent)", "parent@school.edu", hash(demoPasswords.parent), "parent", studentIds[0]);
    insUser.run("Abel Tesfaye", "student@school.edu", hash(demoPasswords.student), "student", studentIds[0]);

    // Teachers
    const insTeacher = d.prepare("INSERT INTO teachers (user_id, name, email, phone, subject) VALUES (?, ?, ?, ?, ?)");
    insTeacher.run(teacherUserId, "Mr. Daniel Bekele", "teacher@school.edu", "+251911000001", "Mathematics");
    insTeacher.run(null, "Ms. Almaz Tadesse", "almaz@school.edu", "+251911000002", "English");
    insTeacher.run(null, "Mr. Yohannes Alemu", "yohannes@school.edu", "+251911000003", "Science");
    insTeacher.run(null, "Ms. Birtukan Haile", "birtukan@school.edu", "+251911000004", "Amharic");
    insTeacher.run(null, "Mr. Getachew Worku", "getachew@school.edu", "+251911000005", "Social Studies");

    // Attendance: last 10 weekdays
    const insAtt = d.prepare("INSERT INTO attendance (student_id, date, status, note) VALUES (?, ?, ?, ?)");
    const days: string[] = [];
    for (let i = 0; days.length < 10; i++) {
      const dt = new Date(now);
      dt.setDate(dt.getDate() - i);
      const dow = dt.getDay();
      if (dow !== 0 && dow !== 6) days.push(dt.toISOString().slice(0, 10));
    }
    for (const sid of studentIds) {
      const absentProne = sid === studentIds[3] ? 0.3 : 0.06;
      for (const day of days) {
        const r = rnd();
        const status = r < absentProne ? "absent" : r < absentProne + 0.05 ? "late" : "present";
        insAtt.run(sid, day, status, status === "absent" ? "Reported by guardian" : null);
      }
    }

    // Grades
    const insGrade = d.prepare("INSERT INTO grades (student_id, subject_id, exam_id, score) VALUES (?, ?, ?, ?)");
    studentIds.forEach((sid, idx) => {
      const ability = 50 + rnd() * 35 - (idx === 3 ? 15 : 0);
      for (const eid of examIds)
        for (const subj of subjectIds)
          insGrade.run(sid, subj, eid, Math.max(20, Math.min(100, Math.round(ability + (rnd() - 0.5) * 24))));
    });

    // Invoices & payments
    const insInv = d.prepare("INSERT INTO invoices (student_id, description, amount, due_date) VALUES (?, ?, ?, ?)");
    const insPay = d.prepare("INSERT INTO payments (invoice_id, amount, paid_at, method) VALUES (?, ?, ?, ?)");
    studentIds.forEach((sid, i) => {
      const tuition = Number(insInv.run(sid, "Tuition - Term 2", 8500, addDays(now, 9)).lastInsertRowid);
      const r = rnd();
      if (r < 0.55) insPay.run(tuition, 8500, addDays(now, -5), pick(["cash", "bank", "mobile"]));
      else if (r < 0.8) insPay.run(tuition, 4000, addDays(now, -3), "bank");
      if (i % 4 === 0) {
        const tr = Number(insInv.run(sid, "Transport - Term 2", 2000, addDays(now, -6)).lastInsertRowid);
        if (rnd() < 0.4) insPay.run(tr, 2000, addDays(now, -2), "mobile");
      }
    });

    // Announcements
    const insAnn = d.prepare("INSERT INTO announcements (title, body, audience, author, created_at) VALUES (?, ?, ?, ?, ?)");
    insAnn.run("Term 2 exams begin Monday", "Midterm exams start next Monday. Please make sure students bring their ID cards and stationery.", "all", "Muaz Admin", addDays(now, -1));
    insAnn.run("Parent-teacher meeting", "A parent-teacher meeting for Grades 9-10 will be held on Saturday at 9:00 AM in the main hall.", "parents", "Muaz Admin", addDays(now, -2));
    insAnn.run("Fee deadline reminder", "Term 2 tuition is due soon. Please settle outstanding balances at the finance office or via bank transfer.", "parents", "Muaz Admin", addDays(now, -3));
    insAnn.run("Staff meeting on Friday", "All teachers are asked to attend the staff meeting after classes on Friday.", "teachers", "Muaz Admin", addDays(now, -4));
  });
  tx();
}
