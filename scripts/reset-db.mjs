// Deletes the local SQLite database. It is recreated and re-seeded
// with demo data the next time the app starts.
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "data");
for (const f of ["school.db", "school.db-wal", "school.db-shm"]) {
  const p = path.join(dir, f);
  if (fs.existsSync(p)) fs.rmSync(p);
}
console.log("Database removed. It will be re-seeded on next start.");
