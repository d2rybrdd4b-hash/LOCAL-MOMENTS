import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { partnerLinks, partners } from "@/db/schema";
import { appUrl, brand } from "@/config/brand";
import { LogoMark } from "@/components/icons";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Aushang", robots: { index: false } };

/** Druckbarer Aushang (A4) mit QR-Code für Partnerbetriebe. Enthält keine personenbezogenen Daten. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[a-z0-9-]{2,60}$/.test(code)) notFound();
  const [row] = await db.select({ l: partnerLinks, p: partners }).from(partnerLinks).innerJoin(partners, eq(partnerLinks.partnerId, partners.id)).where(eq(partnerLinks.code, code));
  if (!row) notFound();
  const short = appUrl(`/p/${code}`).replace(/^https?:\/\//, "");
  return (
    <main className="mx-auto flex min-h-screen max-w-[210mm] flex-col items-center bg-paper px-10 py-12 text-center print:min-h-0 print:p-0">
      <div className="mb-6 print:hidden"><PrintButton label="Aushang drucken" className="btn btn-primary" /></div>
      <div className="flex items-center gap-3 text-forest"><LogoMark className="h-10 w-auto" /><span className="font-display text-3xl font-bold">{brand.name}</span></div>
      <h1 className="mt-10 text-5xl leading-tight font-bold">Das echte Leben<br />wartet draußen.</h1>
      <p className="mt-5 max-w-md text-xl text-ink/80">Wanderungen, Workshops, Genuss und kostenlose Treffen in der Nähe – Termine ansehen und Platz reservieren.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/qr?p=${encodeURIComponent(`/p/${code}`)}`} alt="QR-Code" className="mt-10 size-72 rounded-2xl border border-line bg-white p-4" />
      <p className="mt-4 font-mono text-lg">{short}</p>
      <p className="mt-10 text-lg">Empfohlen von <strong>{row.p.name}</strong></p>
      <p className="mt-auto pt-10 text-sm text-muted">Keine Onlinezahlung – bezahlt wird direkt beim Veranstalter. Reservierung kostenlos.</p>
    </main>
  );
}
