/**
 * End-to-End-Kernablauf (Playwright, ohne Test-Runner):
 *   Gastgeber registriert sich → bestätigt E-Mail → Profil + Nachweise → reicht ein
 *   → Admin prüft Nachweise und gibt frei → Gastgeber erstellt Erlebnis (5 Schritte) + Termin
 *   → Admin veröffentlicht → Termin öffentlich → Gast reserviert ohne Konto
 *   → bestätigt per E-Mail-Link → Gastgeber sieht Reservierung.
 *
 * Voraussetzungen: laufende App (E2E_BASE_URL, Standard http://localhost:3000) mit
 * Basis-Seed + Demo-Admin (npm run db:seed && npm run db:seed:demo), DATABASE_URL in .env.
 * E-Mails werden NICHT abgefangen, sondern aus dem Postausgang (Tabelle notifications) gelesen –
 * ohne SMTP stehen sie dort mit Status "logged_only".
 *
 * Aufruf: npm run test:e2e   (Screenshots bei Fehlern unter test-results/)
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
function load(name) {
  try { return require(name); } catch { return require(path.join("/opt/node-tools/node_modules", name)); }
}
const { chromium } = load("playwright");
const pg = require("pg");
const sharp = require("sharp");

// .env einlesen (nur DATABASE_URL wird benötigt)
try {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
} catch {}

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const ADMIN = process.env.E2E_ADMIN_EMAIL ?? "admin@demo.example.org";
const run = Date.now().toString(36);
const HOST = { name: `E2E Gastgeberin ${run}`, email: `e2e-host-${run}@example.org`, pw: "Sicheres-Passwort-42" };
const GUEST = { name: "E2E Gast", email: `e2e-guest-${run}@example.org` };
const TITLE = `E2E Kräuterwanderung ${run}`;

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
mkdirSync("test-results", { recursive: true });

async function mailLink(to, type, pathPrefix) {
  for (let i = 0; i < 20; i++) {
    const { rows } = await db.query("select body_text from notifications where to_email=$1 and type=$2 order by created_at desc limit 1", [to, type]);
    const m = rows[0]?.body_text.match(new RegExp(`https?://[^\\s]*${pathPrefix.replace(/[/?]/g, "\\$&")}[^\\s)]*`));
    if (m) return new URL(m[0]).pathname + new URL(m[0]).search;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Keine Mail "${type}" an ${to} mit Link ${pathPrefix} gefunden`);
}

let step = "Start";
const results = [];
function ok(msg) { results.push(msg); console.log(`  ✓ ${msg}`); }

const browser = await chromium.launch();
const hostCtx = await browser.newContext({ locale: "de-DE", viewport: { width: 1280, height: 900 } });
const adminCtx = await browser.newContext({ locale: "de-DE", viewport: { width: 1280, height: 900 } });
const guestCtx = await browser.newContext({ locale: "de-DE", viewport: { width: 390, height: 844 } });
const host = await hostCtx.newPage();
const admin = await adminCtx.newPage();
const guest = await guestCtx.newPage();

const files = {
  pdf: { name: "nachweis.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n") },
  jpg: { name: "foto.jpg", mimeType: "image/jpeg", buffer: await sharp({ create: { width: 1200, height: 800, channels: 3, background: "#59734D" } }).jpeg().toBuffer() },
};

/** Wartet, bis eine DB-Abfrage die Bedingung erfüllt (Server Actions laufen asynchron). */
async function waitDb(sql, params, pred, what) {
  let row;
  for (let i = 0; i < 60; i++) {
    row = (await db.query(sql, params)).rows[0];
    if (pred(row)) return row;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Erwartet: ${what} – erhalten: ${JSON.stringify(row)}`);
}

async function expectText(page, text) {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout: 10000 });
}

try {
  // ── 1. Gastgeber registriert sich ──────────────────────────────────────────
  step = "Registrierung";
  await host.goto(`${BASE}/registrieren?next=/gastgeber-werden`);
  await host.fill("#name", HOST.name);
  await host.fill("#email", HOST.email);
  await host.fill("#password", HOST.pw);
  await host.check('input[name="terms"]');
  await host.getByRole("button", { name: "Kostenlos registrieren" }).click();
  await host.waitForURL((u) => !u.pathname.startsWith("/registrieren"), { timeout: 15000 }).catch(() => {});
  await host.goto(BASE + (await mailLink(HOST.email, "verify_email", "/konto-bestaetigen")));
  ok("Registrierung + E-Mail-Bestätigung (Link aus Postausgang)");

  // ── 2. Profil, Nachweise, Einreichen ───────────────────────────────────────
  step = "Gastgeberprofil";
  await host.goto(`${BASE}/gastgeber-werden/profil`);
  await host.fill('form [name="displayName"]', HOST.name);
  await host.fill('form [name="tagline"]', "Kräuterpädagogin im Ostallgäu");
  await host.fill('form [name="bio"]', "Ich zeige seit vielen Jahren Gästen und Einheimischen die Wildkräuter rund um den Forggensee – ruhig, praktisch und ohne Eile.");
  await host.selectOption('form [name="placeId"]', { index: 1 });
  await host.selectOption('form [name="businessType"]', "freiberuflich");
  const lang = host.locator('input[name="languages"][value="de"]');
  if (!(await lang.isChecked())) await lang.check();
  await host.locator('form:has([name="displayName"]) button[type="submit"], form:has([name="displayName"]) button:not([type])').last().click();
  await host.waitForURL(/nachweise/, { timeout: 15000 });
  ok("Gastgeberprofil gespeichert");

  step = "Nachweise";
  for (const type of ["identity", "business_registration"]) {
    await host.selectOption('select[name="type"]', type);
    await host.setInputFiles('input[name="file"]', files.pdf);
    const before = await host.locator('[aria-label$="entfernen"]').count();
    await host.locator('form:has(input[name="file"]) button[type="submit"], form:has(input[name="file"]) button:not([type])').last().click();
    await host.waitForFunction((n) => document.querySelectorAll('[aria-label$="entfernen"]').length > n, before, { timeout: 15000 });
  }
  ok("Identitäts- und Gewerbenachweis hochgeladen (geschützter Speicher)");

  step = "Einreichen";
  await host.goto(`${BASE}/gastgeber-werden/pruefung`);
  await host.check('input[name="truth"]');
  await host.check('input[name="terms"]');
  await host.getByRole("button", { name: "Zur Prüfung einreichen" }).click();
  const hp = await waitDb("select h.id, h.status from host_profiles h join users u on u.id=h.user_id where u.email=$1", [HOST.email], (r) => r?.status === "submitted", "Gastgeberstatus submitted");
  ok("Gastgeberprofil eingereicht (Status submitted)");

  // ── 3. Erlebnis anlegen (vor Freigabe möglich, Veröffentlichung erst nach Freigabe) ──
  step = "Angebot Schritt 1";
  await host.goto(`${BASE}/dashboard/angebote/neu`);
  await host.fill('form [name="title"]', TITLE);
  await host.selectOption('form [name="categoryId"]', { index: 1 });
  await host.fill('form [name="shortDescription"]', "Wildkräuter erkennen, sammeln und gemeinsam verkosten.");
  await host.fill('form [name="description"]', "Wir gehen zwei Stunden in ruhigem Tempo am Seeufer entlang, bestimmen Wildkräuter, sprechen über Verwechslungsgefahren und bereiten zum Schluss gemeinsam einen Kräuterquark zu.");
  await host.locator('button[name="nav"][value="next"]').click();
  await host.waitForURL(/schritt=2/, { timeout: 15000 });

  step = "Angebot Schritt 2";
  await host.fill('form [name="meetingPoint"]', "Parkplatz am Seeufer, Infotafel");
  await host.fill('form [name="durationMinutes"]', "120");
  const l2 = host.locator('input[name="languages"][value="de"]');
  if (!(await l2.isChecked())) await l2.check();
  await host.locator('button[name="nav"][value="next"]').click();
  await host.waitForURL(/schritt=3/, { timeout: 15000 });

  step = "Angebot Schritt 3";
  await host.fill('form [name="price"]', "35");
  await host.fill('form [name="paymentTerms"]', "Bar oder per Karte vor Ort beim Treffpunkt.");
  await host.fill('form [name="cancellationPolicy"]', "Kostenlose Stornierung bis 48 Stunden vorher.");
  await host.locator('button[name="nav"][value="next"]').click();
  await host.waitForURL(/schritt=4/, { timeout: 15000 });

  step = "Angebot Schritt 4";
  await host.setInputFiles('input[name="images"]', files.jpg);
  await host.check('input[name="imageRights"]');
  await host.locator('button[name="nav"][value="next"]').click();
  await host.waitForURL(/schritt=5/, { timeout: 20000 });
  const offerId = host.url().match(/angebote\/([0-9a-f-]{36})/)[1];
  ok("Erlebnis in 5 Schritten angelegt (inkl. Foto-Upload)");

  step = "Termin anlegen";
  await host.goto(`${BASE}/dashboard/angebote/${offerId}?schritt=termine`);
  const d = new Date(Date.now() + 10 * 86400000);
  await host.fill('form [name="date"]', d.toISOString().slice(0, 10));
  await host.fill('form [name="startTime"]', "10:00");
  await host.fill('form [name="endTime"]', "12:00");
  await host.fill('form [name="minParticipants"]', "2");
  await host.fill('form [name="maxParticipants"]', "8");
  await host.locator('form:has([name="date"]) button[type="submit"], form:has([name="date"]) button:not([type])').last().click();
  for (let i = 0; i < 40; i++) {
    const { rows } = await db.query("select count(*)::int n from occurrences where offer_id=$1", [offerId]);
    if (rows[0].n > 0) break;
    if (i === 39) throw new Error("Termin wurde nicht gespeichert");
    await new Promise((r) => setTimeout(r, 250));
  }
  ok("Termin angelegt (Mindestteilnehmer 2, max. 8)");

  step = "Angebot einreichen";
  await host.goto(`${BASE}/dashboard/angebote/${offerId}?schritt=5`);
  await host.check('input[name="rules"]');
  await host.getByRole("button", { name: "Zur Prüfung einreichen" }).click();
  for (let i = 0; i < 40; i++) {
    const { rows } = await db.query("select status from offers where id=$1", [offerId]);
    if (rows[0].status === "pending_review") break;
    if (i === 39) throw new Error(`Angebotsstatus ${rows[0].status}, erwartet pending_review`);
    await new Promise((r) => setTimeout(r, 250));
  }
  const pub = await (await fetch(`${BASE}/erlebnisse`)).text();
  if (pub.includes(TITLE)) throw new Error("Ungeprüftes Angebot ist öffentlich sichtbar");
  ok("Angebot eingereicht – vor Freigabe nicht öffentlich");

  // ── 4. Admin meldet sich per Login-Link an, prüft Gastgeber und Angebot ─────
  step = "Admin-Login";
  await admin.goto(`${BASE}/anmelden?next=/admin`);
  await admin.getByRole("tab", { name: "Per E-Mail-Link" }).click();
  await admin.fill("#email2", ADMIN);
  await admin.getByRole("button", { name: "Login-Link senden" }).click();
  await admin.waitForTimeout(800);
  await admin.goto(BASE + (await mailLink(ADMIN, "magic_login", "/login-link")));
  await admin.waitForURL(/\/admin/, { timeout: 15000 });
  ok("Admin per E-Mail-Link angemeldet");

  step = "Admin: Veröffentlichung vor Gastgeber-Freigabe";
  await admin.goto(`${BASE}/admin/angebote/${offerId}`);
  const q = admin.locator('input[name="qualified"]');
  if (await q.count()) await q.check();
  await admin.getByRole("button", { name: "Veröffentlichen" }).click();
  await admin.waitForTimeout(1500);
  let { rows: [o1] } = await db.query("select status from offers where id=$1", [offerId]);
  if (o1.status === "published") throw new Error("Erlebnis eines nicht freigegebenen Gastgebers wurde veröffentlicht");
  ok("Erlebnis wird ohne Gastgeber-Freigabe NICHT veröffentlicht");

  step = "Admin: Nachweise + Gastgeber freigeben";
  await admin.goto(`${BASE}/admin/gastgeber/${hp.id}`);
  for (let i = 0; i < 2; i++) {
    await admin.getByRole("button", { name: "Akzeptieren" }).first().click();
    await admin.waitForTimeout(1200);
  }
  await admin.fill("#verifiedScope", "Identität und Gewerbeanmeldung geprüft (E2E)");
  await admin.getByRole("button", { name: "Freigeben" }).click();
  for (let i = 0; i < 40; i++) {
    const { rows } = await db.query("select status from host_profiles where id=$1", [hp.id]);
    if (rows[0].status === "approved") break;
    if (i === 39) throw new Error(`Gastgeberstatus ${rows[0].status}, erwartet approved`);
    await new Promise((r) => setTimeout(r, 250));
  }
  ok("Nachweise akzeptiert, Gastgeber freigegeben");

  step = "Admin: Angebot veröffentlichen";
  await admin.goto(`${BASE}/admin/angebote/${offerId}`);
  if (await q.count()) await q.check();
  await admin.getByRole("button", { name: "Veröffentlichen" }).click();
  for (let i = 0; i < 40; i++) {
    const { rows } = await db.query("select status from offers where id=$1", [offerId]);
    if (rows[0].status === "published") break;
    if (i === 39) throw new Error(`Angebotsstatus ${rows[0].status}, erwartet published`);
    await new Promise((r) => setTimeout(r, 250));
  }
  const { rows: [{ slug }] } = await db.query("select slug from offers where id=$1", [offerId]);
  ok("Angebot veröffentlicht");

  // ── 5. Gast reserviert ohne Konto ──────────────────────────────────────────
  step = "Gast: Detailseite";
  await guest.goto(`${BASE}/erlebnis/${slug}`);
  await expectText(guest, TITLE);
  await expectText(guest, "Die Bezahlung erfolgt direkt beim Veranstalter");
  const widget = guest.locator("#reservieren, [data-booking-widget]").first();
  const scope = (await widget.count()) ? widget : guest.locator("body");
  step = "Gast: Reservierung";
  await scope.getByRole("button", { name: /weiter|reservieren|platz/i }).first().click();
  await scope.getByRole("button", { name: /weiter/i }).first().click();
  await guest.fill("#bw-name", GUEST.name);
  await guest.fill("#bw-email", GUEST.email);
  await scope.getByRole("button", { name: /weiter|prüfen/i }).first().click();
  await guest.check('input[name="acceptTerms"]');
  await scope.locator('button:not([type="button"])').last().click();
  await guest.waitForTimeout(1500);
  ok("Reservierungsformular abgeschickt (ohne Konto)");

  step = "Gast: E-Mail bestätigen";
  await guest.goto(BASE + (await mailLink(GUEST.email, "reservation_verify", "/reservierung/bestaetigen")));
  await guest.waitForTimeout(1000);
  const { rows: [r] } = await db.query("select status, snapshot from reservations where email=$1", [GUEST.email]);
  if (!r || !["confirmed", "active", "pending_min"].includes(r.status)) throw new Error(`Reservierungsstatus ${r?.status}`);
  await mailLink(GUEST.email, "reservation_confirmed", "/reservierung/");
  await mailLink(HOST.email, "host_new_reservation", "/dashboard");
  ok(`Reservierung bestätigt (Status ${r.status}), Bestätigung an Gast + Benachrichtigung an Gastgeber im Postausgang`);

  step = "Gastgeber sieht Reservierung";
  await host.goto(`${BASE}/dashboard/reservierungen`);
  await expectText(host, GUEST.name);
  ok("Gastgeber sieht die Reservierung im Dashboard");

  console.log(`\nE2E erfolgreich: ${results.length} Schritte.`);
} catch (err) {
  console.error(`\n✗ Fehlgeschlagen bei „${step}“: ${err.message}`);
  for (const [n, p] of [["host", host], ["admin", admin], ["guest", guest]]) await p.screenshot({ path: `test-results/e2e-${n}.png`, fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  await db.end();
}
