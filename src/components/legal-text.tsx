import Link from "next/link";
import { parseLegal, type Inline } from "@/lib/legal-format";

function Inlines({ c }: { c: Inline[] }) {
  return (
    <>
      {c.map((x, i) =>
        x.t === "br" ? <br key={i} />
        : x.t === "bold" ? <strong key={i}>{x.v}</strong>
        : x.t === "link" ? (x.href.startsWith("/") ? <Link key={i} href={x.href}>{x.v}</Link> : <a key={i} href={x.href} rel="noopener noreferrer" target={x.href.startsWith("http") ? "_blank" : undefined}>{x.v}</a>)
        : <span key={i}>{x.v}</span>,
      )}
    </>
  );
}

/** Zeigt einen Rechtstext im einfachen Textformat an (kein HTML, daher sicher). */
export function LegalText({ body }: { body: string }) {
  return (
    <>
      {parseLegal(body).map((b, i) =>
        b.t === "h2" ? <h2 key={i}><Inlines c={b.c} /></h2>
        : b.t === "ul" ? <ul key={i}>{b.items.map((it, j) => <li key={j}><Inlines c={it} /></li>)}</ul>
        : <p key={i}><Inlines c={b.c} /></p>,
      )}
    </>
  );
}
