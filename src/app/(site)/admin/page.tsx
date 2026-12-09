import Link from "next/link";
import { and, eq, gte, sql } from "drizzle-orm";
import { CalendarDays, Flag, Handshake, Mail, Mountain, ShieldCheck, Ticket, Users } from "lucide-react";
import { db } from "@/db";
import { hostProfiles, notifications, occurrences, offers, reports, reservations, users, visitStats } from "@/db/schema";
import { mailConfigured } from "@/lib/mail";
import { StatCard } from "@/components/dashboard-ui";

export const metadata = { title: "Übersicht" };
const c = sql<number>`count(*)::int`;
const one = async (q: Promise<{ n: number }[]>) => Number((await q)[0]?.n ?? 0);

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const now = new Date();
  const d30 = new Date(now.getTime() - 30 * 86400000);
  const [usersN, hostsOk, hostsPending, offersPub, offersPending, reportsOpen, res30, seats30, occUpcoming, mailFailed, mailLogged, partnerVisits] = await Promise.all([
    one(db.select({ n: c }).from(users).where(eq(users.status, "active"))),
    one(db.select({ n: c }).from(hostProfiles).where(eq(hostProfiles.status, "approved"))),
    one(db.select({ n: c }).from(hostProfiles).where(eq(hostProfiles.status, "submitted"))),
    one(db.select({ n: c }).from(offers).where(eq(offers.status, "published"))),
    one(db.select({ n: c }).from(offers).where(eq(offers.status, "pending_review"))),
    one(db.select({ n: c }).from(reports).where(eq(reports.status, "open"))),
    one(db.select({ n: c }).from(reservations).where(and(eq(reservations.status, "active"), gte(reservations.createdAt, d30)))),
    one(db.select({ n: sql<number>`coalesce(sum(${reservations.seats}),0)::int` }).from(reservations).where(and(eq(reservations.status, "active"), gte(reservations.createdAt, d30)))),
    one(db.select({ n: c }).from(occurrences).where(and(gte(occurrences.startsAt, now), sql`${occurrences.status} in ('scheduled','confirmed')`))),
    one(db.select({ n: c }).from(notifications).where(eq(notifications.status, "failed"))),
    one(db.select({ n: c }).from(notifications).where(eq(notifications.status, "logged_only"))),
    one(db.select({ n: sql<number>`coalesce(sum(${visitStats.count}),0)::int` }).from(visitStats).where(and(gte(visitStats.day, d30.toISOString().slice(0, 10)), sql`${visitStats.source} like 'partner:%'`))),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Übersicht</h1>
      {sp.fehler === "rechte" && <p className="rounded-xl bg-danger-bg p-3 text-sm text-danger">Dieser Bereich ist Administratoren vorbehalten.</p>}
      {sp.demo === "entfernt" && <p className="rounded-xl bg-good-bg p-3 text-sm text-good">Demo-Daten wurden entfernt.</p>}
      {!mailConfigured() && (
        <p className="rounded-xl bg-amber-bg p-4 text-sm text-amber">
          <strong>E-Mail-Versand ist nicht eingerichtet.</strong> E-Mails werden nur protokolliert ({mailLogged} bisher) und <u>nicht</u> zugestellt. Bitte SMTP in der .env konfigurieren (siehe docs/SETUP.md).
        </p>
      )}
      <section aria-label="Zu erledigen" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Link href="/admin/gastgeber"><StatCard icon={<ShieldCheck className="size-4 text-forest" />} label="Gastgeber in Prüfung" value={hostsPending} sub={`${hostsOk} freigegeben`} /></Link>
        <Link href="/admin/angebote"><StatCard icon={<Mountain className="size-4 text-forest" />} label="Angebote in Prüfung" value={offersPending} sub={`${offersPub} veröffentlicht`} /></Link>
        <Link href="/admin/meldungen"><StatCard icon={<Flag className="size-4 text-forest" />} label="Offene Meldungen" value={reportsOpen} /></Link>
        <Link href="/admin/emails"><StatCard icon={<Mail className="size-4 text-forest" />} label="Fehlgeschlagene E-Mails" value={mailFailed} /></Link>
      </section>
      <section aria-label="Statistik" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Users className="size-4 text-forest" />} label="Aktive Konten" value={usersN} />
        <StatCard icon={<Ticket className="size-4 text-forest" />} label="Reservierungen" value={res30} sub={`${seats30} Plätze, letzte 30 Tage`} />
        <StatCard icon={<CalendarDays className="size-4 text-forest" />} label="Kommende Termine" value={occUpcoming} />
        <StatCard icon={<Handshake className="size-4 text-forest" />} label="Partner-Aufrufe" value={partnerVisits} sub="letzte 30 Tage" />
      </section>
      <p className="text-sm text-muted">Alle Zahlen stammen direkt aus der Datenbank. Es werden keine personenbezogenen Besucherdaten erhoben; Zugriffe über Partnerlinks werden nur als Tagessumme gezählt.</p>
    </div>
  );
}
