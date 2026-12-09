import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowRight, MapPin } from "lucide-react";
import { db } from "@/db";
import { places } from "@/db/schema";
import { getDict } from "@/lib/i18n";
import { onePerOffer, searchOccurrences } from "@/lib/queries";
import { OccurrenceTile } from "@/components/occurrence";
import { EmptyState } from "@/components/section";

const RADIUS = 15;

async function load(slug: string) {
  const [place] = await db.select().from(places).where(eq(places.slug, slug));
  if (!place) return null;
  const list = onePerOffer(await searchOccurrences({ ort: place.slug, radius: RADIUS }, { limit: 60 }));
  return { place, list };
}

/** Regionale Seite – nur indexierbar, wenn es tatsächlich Angebote gibt (keine leeren SEO-Seiten). */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await load((await params).slug);
  if (!d) return { robots: { index: false } };
  return {
    title: `Erlebnisse in ${d.place.name} und Umgebung`,
    description: `${d.list.length} Erlebnisse und Treffen in ${d.place.name} und bis ${RADIUS} km Umkreis – Termine ansehen und Platz reservieren.`,
    alternates: { canonical: `/orte/${d.place.slug}` },
    robots: d.list.length < 2 ? { index: false, follow: true } : undefined,
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { t, locale } = await getDict();
  return (
    <div className="container-page py-10 lg:py-14">
      <p className="flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4" /> Allgäu · bis {RADIUS} km Umkreis</p>
      <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Erlebnisse in {d.place.name}</h1>
      {d.place.intro && <p className="mt-4 max-w-2xl text-lg text-ink/85">{d.place.intro}</p>}
      <div className="mt-8">
        {d.list.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{d.list.map((o) => <OccurrenceTile key={o.id} o={o} t={t} locale={locale} />)}</div>
        ) : (
          <EmptyState title={`In ${d.place.name} sind gerade keine Termine geplant`} sub="Schau in der Umgebung oder organisiere selbst ein Treffen." action={<Link href="/treffen/neu" className="btn btn-primary">Treffen organisieren</Link>} />
        )}
      </div>
      <Link href={`/erlebnisse?ort=${d.place.slug}&radius=${RADIUS}&view=karte`} className="mt-8 inline-flex items-center gap-1.5 font-semibold text-forest">Auf der Karte ansehen <ArrowRight className="size-4" /></Link>
    </div>
  );
}
