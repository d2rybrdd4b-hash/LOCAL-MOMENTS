import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ExternalLink } from "lucide-react";
import { db } from "@/db";
import { auditLogs, categories, hostProfiles, offers, places, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDateTime, formatDuration } from "@/lib/time";
import { offerChecklist } from "@/lib/offers";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { HOST_STATUS, StatusBadge } from "@/components/dashboard-ui";
import { OfferImage } from "@/components/media";
import { reviewOffer } from "@/actions/admin";

export const metadata = { title: "Angebot prüfen" };

function F({ l, v }: { l: string; v: React.ReactNode }) {
  return <div><dt className="text-muted">{l}</dt><dd className="whitespace-pre-line">{v || "–"}</dd></div>;
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [row] = await db
    .select({ o: offers, owner: users, cat: categories, place: places, host: hostProfiles })
    .from(offers)
    .innerJoin(users, eq(offers.ownerUserId, users.id))
    .innerJoin(categories, eq(offers.categoryId, categories.id))
    .innerJoin(places, eq(offers.placeId, places.id))
    .leftJoin(hostProfiles, eq(offers.hostId, hostProfiles.id))
    .where(eq(offers.id, id));
  if (!row) notFound();
  const { o, owner, cat, place, host } = row;
  const log = await db.select().from(auditLogs).where(eq(auditLogs.targetId, id)).orderBy(desc(auditLogs.createdAt)).limit(20);
  const checks = offerChecklist(o);
  return (
    <div className="space-y-5">
      <Link href="/admin/angebote" className="text-sm text-muted hover:underline">← Angebote</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{o.title}</h1>
          <p className="text-muted">{o.type === "meetup" ? "Kostenloses Treffen" : "Erlebnis"} · {cat.nameDe}{cat.requiresProfessional ? " (Qualifikation erforderlich)" : ""} · {place.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={o.status} />
          <Link href={`/erlebnis/${o.slug}?vorschau=1`} target="_blank" className="btn btn-secondary btn-sm"><ExternalLink className="size-4" /> Vorschau</Link>
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <section className="card space-y-4 p-5">
          <div className="grid grid-cols-3 gap-2">
            {o.images.slice(0, 3).map((img) => (
              <div key={img.path} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-sage"><OfferImage image={img} sizes="200px" /></div>
            ))}
          </div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <F l="Kurzbeschreibung" v={o.shortDescription} />
            <F l="Treffpunkt" v={`${o.meetingPoint}${o.address ? `, ${o.address}` : ""}`} />
            <div className="sm:col-span-2"><F l="Beschreibung" v={o.description} /></div>
            <F l="Preis" v={o.priceCents ? `${formatMoney(o.priceCents, o.currency)} p. P.` : "kostenlos"} />
            <F l="Dauer" v={formatDuration(o.durationMinutes)} />
            <F l="Bezahlung" v={o.paymentTerms} />
            <F l="Stornierung" v={o.cancellationPolicy} />
            <F l="Wetter" v={o.weatherPolicy} />
            <F l="Voraussetzungen" v={o.requirements} />
            <F l="Inklusive" v={o.included.join(", ")} />
            <F l="Eigene Kosten" v={o.ownCosts} />
          </dl>
          <ul className="space-y-1 text-sm">{checks.map((c) => <li key={c.label}>{c.ok ? "✓" : "✗"} {c.label}</li>)}</ul>
        </section>
        <div className="space-y-5">
          <section className="card p-5 text-sm">
            <h2 className="mb-2 text-xl font-bold">Anbieter</h2>
            <p>{owner.name} · {owner.email}</p>
            {host ? (
              <p className="mt-1 flex items-center gap-2">Gastgeberprofil: <Link href={`/admin/gastgeber/${host.id}`} className="underline">{host.displayName}</Link> <StatusBadge status={host.status} map={HOST_STATUS} /></p>
            ) : (
              <p className="mt-1 text-muted">Privates Treffen (kein Gastgeberprofil)</p>
            )}
            {host?.verifiedScope && <p className="mt-1 text-muted">Geprüft: {host.verifiedScope}</p>}
          </section>
          <section className="card p-5">
            <h2 className="text-xl font-bold">Entscheidung</h2>
            <ActionForm action={reviewOffer} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={o.id} />
              {cat.requiresProfessional && o.type === "experience" && (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="qualified" className="mt-1 accent-forest" />
                  <span>Qualifikation und Versicherung für „{cat.nameDe}“ liegen geprüft vor.</span>
                </label>
              )}
              <FieldError name="qualified" />
              <div>
                <label className="label" htmlFor="note">Hinweis / Begründung</label>
                <textarea id="note" name="note" rows={3} className="field" defaultValue={o.reviewNote ?? ""} />
                <FieldError name="note" />
              </div>
              <div className="flex flex-wrap gap-2">
                {o.status !== "published" && <SubmitButton name="decision" value="publish">Veröffentlichen</SubmitButton>}
                <SubmitButton name="decision" value="changes" className="btn btn-secondary">Änderungen erbitten</SubmitButton>
                <SubmitButton name="decision" value="reject" className="btn btn-ghost text-danger">Ablehnen</SubmitButton>
                {o.status === "published" && <SubmitButton name="decision" value="suspend" className="btn btn-danger">Sperren</SubmitButton>}
              </div>
              {o.status === "published" && <p className="text-xs text-muted">Sperren oder Ablehnen sagt alle kommenden Termine ab und informiert die Teilnehmenden.</p>}
            </ActionForm>
          </section>
          <section className="card p-5 text-sm">
            <h2 className="mb-2 text-xl font-bold">Verlauf</h2>
            <ul className="space-y-1 text-muted">{log.map((l) => <li key={l.id}>{formatDateTime(l.createdAt, "Europe/Berlin")} – {l.action}</li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
