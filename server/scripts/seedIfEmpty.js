// Seeds the demo data only when the database is empty. Used on deploy so the
// first build populates data but later redeploys never overwrite live data.
// Run migrations first.
import { pool } from "../src/db.js";
import { doSeed } from "./seed.js";

async function main() {
  try {
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM employees");
    // Only a brand-new database gets the demo data: once anyone has a login
    // (or the demo data was removed on purpose), never seed again.
    const { rows: u } = await pool.query("SELECT count(*)::int AS n FROM users");
    if (rows[0].n === 0 && u[0].n === 0) {
      console.log("Database is empty — seeding demo data.");
      await doSeed();
    } else {
      console.log(`Database already in use (${rows[0].n} employees, ${u[0].n} logins) — skipping seed.`);
    }
  } catch (e) {
    console.error("seedIfEmpty failed:", e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
