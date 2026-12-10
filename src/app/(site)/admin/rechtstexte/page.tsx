import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, FileText } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { legalOverview } from "@/lib/legal";
import { formatDate } from "@/lib/time";

export const metadata = { title: "Rechtstexte" };

export default async function Page() {
  const user = await requireAdmin();
  if (user.role !== "admin") redirect("/admin?fehler=rechte");
  const docs = await legalOverview();
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Rechtstexte</h1>
      <p className="text-muted">
        Hier änderst du Impressum, Datenschutzerklärung und Bedingungen. Jede Änderung wird als neue Version veröffentlicht und ist sofort auf der Website
        sichtbar. Bei wesentlichen Änderungen bestätigen angemeldete Nutzer die neue Fassung beim nächsten Besuch.
      </p>
      <div className="card divide-y divide-line">
        {docs.map((d) => (
          <Link key={d.key} href={`/admin/rechtstexte/${d.key}`} className="flex items-center gap-3 px-5 py-4 hover:bg-cream">
            <FileText className="size-5 text-forest" strokeWidth={1.8} />
            <span className="grow">
              <span className="block font-semibold">{d.title}</span>
              <span className="text-sm text-muted">
                Version {d.version} · {d.publishedAt ? `seit ${formatDate(d.publishedAt, "Europe/Berlin")}` : "Ausgangsfassung (Entwurf)"}
                {d.audience === "all" ? " · Bestätigung durch alle Nutzer möglich" : d.audience === "hosts" ? " · Bestätigung durch Gastgeber möglich" : ""}
              </span>
            </span>
            <ChevronRight className="size-5 text-muted" />
          </Link>
        ))}
      </div>
      <p className="text-sm text-muted">Alle Texte sind Entwürfe und müssen vor dem Livebetrieb juristisch geprüft werden.</p>
    </div>
  );
}
