import Link from "next/link";
import Image from "next/image";
import { HandCoins, HeartHandshake, MapPinned, ShieldCheck } from "lucide-react";

export const metadata = { title: "Über uns", description: "Warum es den Allgäu Offline Club gibt – und was wir bewusst nicht machen.", alternates: { canonical: "/ueber-uns" } };

const VALUES = [
  { icon: MapPinned, t: "Regional", d: "Echte Menschen, echte Orte im Allgäu. Keine Massenware, keine anonymen Anbieter." },
  { icon: ShieldCheck, t: "Ehrlich", d: "Keine erfundenen Bewertungen, keine künstliche Verknappung, keine Fake-Teilnehmerzahlen. Was geprüft wurde, sagen wir genau." },
  { icon: HandCoins, t: "Fair", d: "In der ersten Phase keine Gebühren und keine Provision. Bezahlt wird direkt beim Gastgeber." },
  { icon: HeartHandshake, t: "Offline zuerst", d: "Kein Feed, keine Likes, keine Follower. Die App hilft beim Finden – das Erlebnis passiert draußen." },
];

export default function Page() {
  return (
    <div>
      <section className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-16">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-muted uppercase">Über uns</p>
          <h1 className="mt-3 text-4xl leading-tight font-bold sm:text-5xl">Weniger Bildschirm. Mehr <span className="swoosh">Allgäu</span>.</h1>
          <p className="mt-5 text-lg text-ink/85">
            Der Allgäu Offline Club bringt Menschen zusammen, die Lust auf echte Erlebnisse haben: eine Sonnenaufgangswanderung, einen Drechselkurs, einen
            Spieleabend mit neuen Leuten. Wir zeigen, was in deiner Nähe passiert – und dann legst du das Handy weg.
          </p>
          <p className="mt-4 text-ink/85">
            Hinter dem Club steht [Betreiber/Team – kurze, ehrliche Vorstellung ergänzen]. Wir betreiben die Plattform bewusst schlank, damit sie langfristig
            unabhängig bleibt.
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)]">
          <Image src="/demo/gruppe-draussen.jpg" alt="Gruppe beim gemeinsamen Ausflug (Beispielbild)" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          <span className="absolute bottom-2 left-2 rounded bg-ink/60 px-1.5 py-0.5 text-[10px] text-white">Beispielbild</span>
        </div>
      </section>
      <section className="container-page pb-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <div key={v.t} className="card p-5">
              <v.icon className="size-7 text-forest" strokeWidth={1.6} />
              <p className="mt-3 text-xl font-bold">{v.t}</p>
              <p className="mt-1 text-muted">{v.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/erlebnisse" className="btn btn-primary">Erlebnisse entdecken</Link>
          <Link href="/gastgeber-werden" className="btn btn-secondary">Gastgeber werden</Link>
          <Link href="/kontakt" className="btn btn-ghost">Kontakt</Link>
        </div>
      </section>
    </div>
  );
}
