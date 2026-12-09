/**
 * Ruft den Aufgabenplaner der laufenden Anwendung auf (für Server ohne eingebauten Cron).
 * Beispiel crontab:  *\/5 * * * *  cd /srv/aoc && npm run cron >> /var/log/aoc-cron.log 2>&1
 */
import "dotenv/config";

async function main() {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const res = await fetch(`${base}/api/cron`, { method: "POST", headers: { Authorization: `Bearer ${process.env.CRON_SECRET ?? ""}` } });
  const text = await res.text();
  console.log(new Date().toISOString(), res.status, text);
  if (!res.ok) process.exit(1);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
