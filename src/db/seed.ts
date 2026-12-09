import "dotenv/config";
import { createDb } from "./index";
import { seedBase } from "./seed-base";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, removeDemo, seedDemo } from "./seed-demo";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL fehlt");
  const { db, pool } = createDb(url);
  const mode = process.argv[2] ?? "base";
  await seedBase(db);
  console.log("✓ Stammdaten (Region Allgäu, Orte, Kategorien)");
  if (mode === "demo") {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO !== "1") {
      throw new Error("Demo-Daten im Produktivbetrieb nur mit ALLOW_DEMO=1");
    }
    await seedDemo(db);
    console.log("✓ Demo-Daten angelegt (alle als Demo markiert)");
    console.log(`  Passwort für alle Testkonten: ${DEMO_PASSWORD}`);
    for (const [role, email] of Object.entries(DEMO_ACCOUNTS)) console.log(`  ${role.padEnd(13)} ${email}`);
  }
  if (mode === "remove-demo") {
    await removeDemo(db);
    console.log("✓ Alle Demo-Daten entfernt");
  }
  await pool.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
