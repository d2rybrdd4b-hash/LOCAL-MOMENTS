import Link from "next/link";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { CalendarDays, Download, MailWarning, MapPin, Trash2, LayoutDashboard } from "lucide-react";
import { db } from "@/db";
import { consents, occurrences, reservations } from "@/db/schema";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { resendVerification } from "@/actions/auth";
import { deleteAccount, updateProfile, withdrawNewsletter } from "@/actions/account";
import { cancelByAccount } from "@/actions/booking";

export const metadata = { title: "Mein Konto", robots: { index: false } };

const MSG: Record<string, [string, boolean]> = {
  willkommen: ["Willkommen! Bitte bestätige noch deine E-Mail-Adresse über den Link in deinem Postfach.", true],
  "bestaetigt=1": ["Deine E-Mail-Adresse ist bestätigt.", true],
  "bestaetigt=0": ["Der Bestätigungslink ist ungültig oder abgelaufen.", false],
  gesendet: ["Wir haben dir einen neuen Bestätigungslink geschickt.", true],
  gespeichert: ["Gespeichert.", true],
  "storniert=1": ["Reservierung storniert.", true],
  "storniert=0": ["Stornierung nicht möglich.", false],
  "newsletter=aus": ["Newsletter abbestellt.", true],
  "passwort=neu": ["Dein neues Passwort ist gespeichert.", true],
  "loeschen=bestaetigen": ["Bitte tippe LÖSCHEN zur Bestätigung ein.", false],
  "loeschen=angebote": ["Du hast noch laufende Angebote oder Treffen. Bitte sage diese zuerst ab.", false],
  "hinweis=verifizieren": ["Für diese Funktion musst du zuerst deine E-Mail-Adresse bestätigen.", false],
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const host = await getHostProfileForUser(user.id);
  const msgKey = Object.keys(MSG).find((k) => (k.includes("=") ? sp[k.split("=")[0]] === k.split("=")[1] : sp[k] !== undefined));
  const list = await db
    .select({ r: reservations, o: occurrences })
    .from(reservations)
    .innerJoin(occurrences, eq(reservations.occurrenceId, occurrences.id))
    .where(and(or(eq(reservations.userId, user.id), user.emailVerifiedAt ? sql`lower(${reservations.email}) = ${user.email.toLowerCase()}` : sql`false`)))
    .orderBy(desc(occurrences.startsAt))
    .limit(100);
  const now = new Date();
  const upcoming = list.filter((x) => x.o.endsAt > now && ["active", "pending_verification"].includes(x.r.status)).reverse();
  const past = list.filter((x) => !upcoming.includes(x));
  const [nl] = await db.select().from(consents).where(and(sql`lower(${consents.email}) = ${user.email.toLowerCase()}`, eq(consents.purpose, "newsletter")));

  const Row = ({ r, o }: (typeof list)[number]) => {
    const s = r.snapshot;
    return (
      <li className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href={`/erlebnis/${s.offerSlug}`} className="font-display text-lg font-bold hover:text-forest">{s.offerTitle}</Link>
          <p className="flex flex-wrap gap-x-3 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><CalendarDays className="size-4" />{formatDateTime(s.startsAt, s.timezone)}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{s.placeName}</span>
            <span>{r.seats} Pers. · {r.totalCents ? formatMoney(r.totalCents, r.currency) + " vor Ort" : "kostenlos"}</span>
          </p>
          <p className="text-[13px] font-semibold">
            {r.code} · {r.status === "active" ? <span className="text-good">Reserviert</span> : r.status === "pending_verification" ? <span className="text-amber">Bestätigung ausstehend</span> : r.status === "cancelled" ? <span className="text-danger">Storniert</span> : <span className="text-muted">Abgelaufen</span>}
            {o.status === "cancelled" && <span className="text-danger"> · Termin abgesagt</span>}
            {o.status === "confirmed" && r.status === "active" && <span className="text-good"> · Findet statt</span>}
          </p>
        </div>
        {upcoming.some((u) => u.r.id === r.id) && o.startsAt > now && o.status !== "cancelled" && (
          <form action={cancelByAccount}>
            <input type="hidden" name="reservationId" value={r.id} />
            <button className="btn-secondary btn-sm">Stornieren</button>
          </form>
        )}
      </li>
    );
  };

  return (
    <div className="container-page max-w-4xl py-10">
      <h1 className="text-4xl font-bold">Hallo {user.name.split(" ")[0]}!</h1>
      {msgKey && <p className={`mt-4 rounded-xl p-3 font-medium ${MSG[msgKey][1] ? "bg-good-bg text-good" : "bg-danger-bg text-danger"}`} role="status">{MSG[msgKey][0]}</p>}
      {!user.emailVerifiedAt && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl bg-amber-bg p-4 text-amber sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 font-medium"><MailWarning className="size-5" /> Bitte bestätige deine E-Mail-Adresse {user.email}.</p>
          <form action={resendVerification}><button className="btn-secondary btn-sm">Link erneut senden</button></form>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/dashboard" className="card flex items-center gap-3 p-4 hover:shadow-[var(--shadow-float)]">
          <LayoutDashboard className="size-6 text-forest" />
          <span><strong className="block">{host ? "Gastgeber-Bereich" : "Meine Treffen"}</strong><span className="text-sm text-muted">{host ? "Erlebnisse, Termine, Reservierungen" : "Kostenlose Treffen erstellen und verwalten"}</span></span>
        </Link>
        {!host && (
          <Link href="/gastgeber-werden" className="card flex items-center gap-3 p-4 hover:shadow-[var(--shadow-float)]">
            <span className="text-2xl">▲</span>
            <span><strong className="block">Gastgeber werden</strong><span className="text-sm text-muted">Kurse & Erlebnisse anbieten</span></span>
          </Link>
        )}
      </div>

      <section id="reservierungen" className="mt-10 scroll-mt-24">
        <h2 className="text-2xl font-bold">Meine Reservierungen</h2>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-muted">Keine bevorstehenden Reservierungen. <Link href="/erlebnisse" className="text-forest underline">Jetzt entdecken</Link></p>
        ) : (
          <ul className="mt-4 space-y-3">{upcoming.map((x) => <Row key={x.r.id} {...x} />)}</ul>
        )}
        {past.length > 0 && (
          <details className="mt-5">
            <summary className="cursor-pointer font-semibold">Vergangene & stornierte ({past.length})</summary>
            <ul className="mt-3 space-y-3">{past.map((x) => <Row key={x.r.id} {...x} />)}</ul>
          </details>
        )}
        {!user.emailVerifiedAt && <p className="mt-3 text-sm text-muted">Reservierungen ohne Konto werden nach Bestätigung deiner E-Mail-Adresse hier angezeigt.</p>}
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Profil</h2>
        <form action={updateProfile} className="card mt-4 grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" defaultValue={user.name} className="field" /></div>
          <div><span className="label">E-Mail</span><p className="field flex items-center bg-sand-light/50">{user.email}</p></div>
          <button className="btn-primary">Speichern</button>
        </form>
      </section>

      <section id="datenschutz" className="mt-10 scroll-mt-24">
        <h2 className="text-2xl font-bold">Datenschutz</h2>
        <div className="card mt-4 divide-y divide-line">
          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold">Newsletter</p><p className="text-sm text-muted">{nl?.status === "granted" ? "Angemeldet (freiwillig, jederzeit widerrufbar)" : "Nicht angemeldet"}</p></div>
            {nl?.status === "granted" && <form action={withdrawNewsletter}><button className="btn-secondary btn-sm">Abbestellen</button></form>}
          </div>
          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold">Datenauskunft</p><p className="text-sm text-muted">Alle zu deinem Konto gespeicherten Daten als Datei herunterladen.</p></div>
            <a href="/api/konto/export" className="btn-secondary btn-sm"><Download className="size-4" /> Daten exportieren</a>
          </div>
          <form action={deleteAccount} className="p-5">
            <p className="font-semibold text-danger">Konto löschen</p>
            <p className="text-sm text-muted">Künftige Reservierungen werden storniert, personenbezogene Daten in vergangenen Reservierungen anonymisiert. Dies kann nicht rückgängig gemacht werden.</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <label htmlFor="confirm" className="sr-only">Zur Bestätigung LÖSCHEN eingeben</label>
              <input id="confirm" name="confirm" placeholder="Zur Bestätigung LÖSCHEN eingeben" className="field sm:max-w-xs" />
              <button className="btn-danger"><Trash2 className="size-4" /> Endgültig löschen</button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
