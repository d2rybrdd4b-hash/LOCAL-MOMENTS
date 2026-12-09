import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ExternalLink, FileText } from "lucide-react";
import { db } from "@/db";
import { auditLogs, hostDocuments, hostProfiles, offers, places, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/time";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { HOST_STATUS, StatusBadge } from "@/components/dashboard-ui";
import { DOC_LABEL } from "@/components/host-documents";
import { Avatar } from "@/components/media";
import { reviewDocument, reviewHost } from "@/actions/admin";

export const metadata = { title: "Gastgeber prüfen" };
const TZ = "Europe/Berlin";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [row] = await db.select({ h: hostProfiles, u: users, place: places }).from(hostProfiles).innerJoin(users, eq(hostProfiles.userId, users.id)).leftJoin(places, eq(hostProfiles.placeId, places.id)).where(eq(hostProfiles.id, id));
  if (!row) notFound();
  const { h, u } = row;
  const [docs, hostOffers, log] = await Promise.all([
    db.select().from(hostDocuments).where(eq(hostDocuments.hostId, id)).orderBy(desc(hostDocuments.createdAt)),
    db.select().from(offers).where(eq(offers.hostId, id)),
    db.select().from(auditLogs).where(eq(auditLogs.targetId, id)).orderBy(desc(auditLogs.createdAt)).limit(20),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-5">
      <Link href="/admin/gastgeber" className="text-sm text-muted hover:underline">← Gastgeber</Link>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={h.displayName} src={h.avatarPath} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold">{h.displayName}</h1>
          <p className="text-muted">{h.tagline} · {row.place?.name ?? "–"}</p>
        </div>
        <StatusBadge status={h.status} map={HOST_STATUS} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <section className="card space-y-4 p-5">
          <h2 className="text-xl font-bold">Angaben</h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Konto</dt><dd>{u.name} · {u.email} {u.emailVerifiedAt ? "(bestätigt)" : "(nicht bestätigt)"}</dd></div>
            <div><dt className="text-muted">Tätigkeit</dt><dd className="capitalize">{h.businessType ?? "–"}{h.companyName ? ` · ${h.companyName}` : ""}</dd></div>
            <div><dt className="text-muted">Website</dt><dd>{h.website ? <a href={h.website} target="_blank" rel="noopener noreferrer nofollow" className="underline">{h.website}</a> : "–"}</dd></div>
            <div><dt className="text-muted">Kontakt für Gäste</dt><dd>{[h.publicEmail, h.publicPhone].filter(Boolean).join(" · ") || "–"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted">Über</dt><dd className="whitespace-pre-line">{h.bio}</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted">Angegebene Qualifikationen</dt><dd>{h.specialty ?? "–"}</dd></div>
          </dl>
          <h2 className="pt-2 text-xl font-bold">Nachweise ({docs.length})</h2>
          {docs.length === 0 && <p className="text-muted">Keine Nachweise hochgeladen.</p>}
          <ul className="space-y-2">
            {docs.map((d) => (
              <li key={d.id} className="rounded-xl border border-line p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <FileText className="size-5 text-muted" />
                  <a href={`/api/admin/dokumente/${d.id}`} target="_blank" className="font-semibold underline">{d.label}</a>
                  <span className="text-sm text-muted">{DOC_LABEL[d.type]} · {d.mimeType === "application/pdf" ? "PDF" : "Bild"} · {(d.sizeBytes / 1048576).toFixed(1)} MB</span>
                  {d.validUntil && <span className={`text-sm ${d.validUntil < today ? "font-semibold text-danger" : "text-muted"}`}>gültig bis {d.validUntil.split("-").reverse().join(".")}{d.validUntil < today ? " (abgelaufen)" : ""}</span>}
                  <span className="ml-auto text-sm font-semibold">{d.status === "accepted" ? "✓ akzeptiert" : d.status === "rejected" ? "✗ abgelehnt" : "offen"}</span>
                </div>
                <form action={reviewDocument} className="mt-2 flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={d.id} />
                  <input name="note" className="field max-w-xs py-1.5 text-sm" placeholder="Hinweis (optional)" defaultValue={d.reviewNote ?? ""} />
                  <button name="status" value="accepted" className="btn btn-secondary btn-sm">Akzeptieren</button>
                  <button name="status" value="rejected" className="btn btn-ghost btn-sm text-danger">Ablehnen</button>
                </form>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">Jeder Abruf eines Nachweises wird im Protokoll vermerkt.</p>
        </section>
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="text-xl font-bold">Entscheidung</h2>
            <ActionForm action={reviewHost} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={h.id} />
              <div>
                <label className="label" htmlFor="verifiedScope">Öffentlicher Prüfumfang (bei Freigabe)</label>
                <input id="verifiedScope" name="verifiedScope" className="field" defaultValue={h.verifiedScope ?? ""} placeholder="z. B. Identität, Gewerbeanmeldung und Bergwanderführer-Ausbildung geprüft" />
                <p className="hint">Wird genau so auf dem Profil angezeigt. Nur nennen, was tatsächlich geprüft wurde.</p>
                <FieldError name="verifiedScope" />
              </div>
              <div>
                <label className="label" htmlFor="note">Hinweis / Begründung an den Gastgeber</label>
                <textarea id="note" name="note" rows={3} className="field" defaultValue={h.reviewNote ?? ""} />
                <FieldError name="note" />
              </div>
              <div className="flex flex-wrap gap-2">
                <SubmitButton name="decision" value="approve">Freigeben</SubmitButton>
                <SubmitButton name="decision" value="changes" className="btn btn-secondary">Änderungen erbitten</SubmitButton>
                <SubmitButton name="decision" value="reject" className="btn btn-ghost text-danger">Ablehnen</SubmitButton>
                {h.status === "approved" && <SubmitButton name="decision" value="suspend" className="btn btn-danger">Sperren</SubmitButton>}
              </div>
              {h.status === "approved" && <p className="text-xs text-muted">Sperren sagt alle kommenden Termine ab und informiert die Teilnehmenden.</p>}
            </ActionForm>
          </section>
          <section className="card p-5">
            <h2 className="text-xl font-bold">Angebote ({hostOffers.length})</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {hostOffers.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2">
                  <Link href={`/admin/angebote/${o.id}`} className="underline">{o.title}</Link>
                  <StatusBadge status={o.status} />
                </li>
              ))}
            </ul>
            {h.status === "approved" && <Link href={`/gastgeber/${h.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-forest">Öffentliches Profil <ExternalLink className="size-4" /></Link>}
          </section>
          <section className="card p-5">
            <h2 className="text-xl font-bold">Verlauf</h2>
            <ul className="mt-2 space-y-1 text-sm text-muted">
              {log.map((l) => <li key={l.id}>{formatDateTime(l.createdAt, TZ)} – {l.action}</li>)}
              {h.submittedAt && <li>{formatDateTime(h.submittedAt, TZ)} – eingereicht</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
