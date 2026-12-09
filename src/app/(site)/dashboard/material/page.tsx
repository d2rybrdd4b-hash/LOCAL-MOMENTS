import Link from "next/link";
import { Download, MessageCircle, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { ownOccurrences, ownOffers } from "@/lib/dashboard";
import { getDefaultRegion } from "@/lib/queries";
import { formatDayShort, formatTime } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { socialTemplate } from "@/lib/ai";
import { CARD_FORMATS } from "@/lib/share-card";
import { appUrl } from "@/config/brand";
import { CopyField } from "@/components/copy-field";
import { PrintButton } from "@/components/print-button";
import { EmptyState } from "@/components/section";

export const metadata = { title: "Werbematerial" };

export default async function Page({ searchParams }: { searchParams: Promise<{ angebot?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser({ verified: true });
  const tz = (await getDefaultRegion()).timezone;
  const offers = (await ownOffers(user.id)).filter((o) => o.status === "published");
  if (!offers.length)
    return (
      <div>
        <h1 className="mb-5 text-3xl font-bold">Werbematerial</h1>
        <EmptyState title="Noch nichts zu teilen" sub="Sobald ein Angebot veröffentlicht ist, findest du hier Link, QR-Code und Bilder für Instagram & WhatsApp." />
      </div>
    );
  const offer = offers.find((o) => o.id === sp.angebot) ?? offers[0];
  const [next] = await ownOccurrences(user.id, { offerId: offer.id, from: new Date(), limit: 1 });
  const path = `/erlebnis/${offer.slug}`;
  const url = appUrl(path);
  const price = (next?.occ.priceCents ?? offer.priceCents) === 0 ? "kostenlos" : `${formatMoney(next?.occ.priceCents ?? offer.priceCents, offer.currency)} p. P., Bezahlung vor Ort`;
  const text = socialTemplate({ title: offer.title, when: next ? `${formatDayShort(next.occ.startsAt, tz)}, ${formatTime(next.occ.startsAt, tz)} Uhr` : null, place: offer.meetingPoint, price, url });
  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-3xl font-bold">Werbematerial</h1>
        <p className="text-muted">Alles wird aus den echten Daten deines Angebots erzeugt – keine erfundenen Bewertungen oder Teilnehmerzahlen.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {offers.map((o) => (
            <Link key={o.id} href={`/dashboard/material?angebot=${o.id}`} className="chip" data-active={o.id === offer.id || undefined}>{o.title}</Link>
          ))}
        </div>
      </div>
      <section className="card grid gap-6 p-5 sm:p-7 md:grid-cols-[1fr_220px]">
        <div className="space-y-4">
          <CopyField label="Link zum Angebot" value={url} />
          <div>
            <span className="label">Textvorschlag (ohne KI, aus deinen Angaben)</span>
            <textarea readOnly className="field font-mono text-sm" rows={7} defaultValue={text} />
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><MessageCircle className="size-4" /> Per WhatsApp teilen</a>
            <PrintButton label="Aushang drucken" className="btn btn-ghost btn-sm" />
          </div>
          <p className="flex items-start gap-2 rounded-xl bg-cream p-3 text-xs text-muted print:hidden">
            <Sparkles className="mt-0.5 size-4 shrink-0" /> KI-Textvorschläge sind vorbereitet, aber in Phase 1 nicht aktiv. Es werden keine Daten an KI-Dienste übertragen.
          </p>
        </div>
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/qr?p=${encodeURIComponent(path + "?utm_source=qr")}`} alt={`QR-Code zu ${offer.title}`} className="mx-auto w-full max-w-[220px] rounded-xl border border-line bg-white p-2" />
          <a href={`/api/qr?format=png&p=${encodeURIComponent(path + "?utm_source=qr")}`} download={`qr-${offer.slug}.png`} className="btn btn-ghost btn-sm mt-2 print:hidden"><Download className="size-4" /> QR als PNG</a>
        </div>
      </section>
      <section className="print:hidden">
        <h2 className="mb-3 text-2xl font-bold">Bilder für Social Media</h2>
        <div className="grid items-start gap-4 sm:grid-cols-3">
          {(Object.keys(CARD_FORMATS) as (keyof typeof CARD_FORMATS)[]).map((f) => {
            const src = `/api/karte/${offer.slug}?format=${f}${next ? `&termin=${next.occ.id}` : ""}`;
            return (
              <figure key={f} className="card p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Vorschau ${CARD_FORMATS[f].label}`} loading="lazy" className="w-full rounded-lg border border-line" style={{ aspectRatio: `${CARD_FORMATS[f].width}/${CARD_FORMATS[f].height}` }} />
                <figcaption className="mt-2 flex items-center justify-between text-sm">
                  <span>{CARD_FORMATS[f].label}</span>
                  <a href={src} download={`${offer.slug}-${f}.png`} className="font-semibold text-forest">Download</a>
                </figcaption>
              </figure>
            );
          })}
        </div>
        {offer.images[0]?.illustrative && <p className="mt-2 text-xs text-muted">Hinweis: Das verwendete Bild ist als Beispielbild gekennzeichnet. Ersetze es vor dem Teilen durch ein eigenes Foto.</p>}
      </section>
    </div>
  );
}
