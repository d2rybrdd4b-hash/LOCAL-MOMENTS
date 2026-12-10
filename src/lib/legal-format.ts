/**
 * Einfaches, sicheres Textformat für Rechtstexte (kein HTML, kein Markdown-Paket nötig).
 *
 *   ## Überschrift
 *   Absatz – einfache Zeilenumbrüche bleiben erhalten.
 *   - Aufzählungspunkt
 *   **fett** und [Linktext](/pfad) bzw. [Linktext](https://…) oder (mailto:…)
 *
 * Blöcke werden durch eine Leerzeile getrennt. Links sind nur auf interne Pfade, https und mailto erlaubt.
 */
export type Inline = { t: "text"; v: string } | { t: "bold"; v: string } | { t: "link"; v: string; href: string } | { t: "br" };
export type Block = { t: "h2"; c: Inline[] } | { t: "p"; c: Inline[] } | { t: "ul"; items: Inline[][] };

export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^\/(?!\/)[^\s]*$/.test(h)) return h;
  if (/^https:\/\/[^\s]+$/i.test(h)) return h;
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(h)) return h;
  return null;
}

export function parseInline(line: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m.index > last) out.push({ t: "text", v: line.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: "bold", v: m[1] });
    else {
      const href = safeHref(m[3]);
      out.push(href ? { t: "link", v: m[2], href } : { t: "text", v: m[2] });
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ t: "text", v: line.slice(last) });
  return out;
}

export function parseLegal(body: string): Block[] {
  const blocks: Block[] = [];
  const chunks = body.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  for (const raw of chunks) {
    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    let para: string[] = [];
    let list: string[] = [];
    const flushPara = () => {
      if (!para.length) return;
      const c: Inline[] = [];
      para.forEach((l, i) => {
        if (i) c.push({ t: "br" });
        c.push(...parseInline(l));
      });
      blocks.push({ t: "p", c });
      para = [];
    };
    const flushList = () => {
      if (list.length) blocks.push({ t: "ul", items: list.map(parseInline) });
      list = [];
    };
    for (const l of lines) {
      if (l.startsWith("## ")) {
        flushPara();
        flushList();
        blocks.push({ t: "h2", c: parseInline(l.slice(3).trim()) });
      } else if (/^[-*] /.test(l)) {
        flushPara();
        list.push(l.slice(2).trim());
      } else {
        flushList();
        para.push(l);
      }
    }
    flushPara();
    flushList();
  }
  return blocks;
}

/** Welche Fassungen muss eine Person (noch) bestätigen? Reine Funktion, damit sie gut testbar ist. */
export type VersionInfo = { key: string; version: number; material: boolean; publishedAt: Date };

export function pendingLegalKeys(opts: {
  keys: string[];
  versions: VersionInfo[];
  accepted: { key: string; version: number }[];
  /** Ab wann gilt die Person als einverstanden mit dem damaligen Stand (z. B. Registrierung)? */
  since: Record<string, Date | undefined>;
}): { key: string; version: number }[] {
  const out: { key: string; version: number }[] = [];
  for (const key of opts.keys) {
    const vs = opts.versions.filter((v) => v.key === key).sort((a, b) => a.version - b.version);
    if (!vs.length) continue;
    const since = opts.since[key];
    // Stand bei Registrierung bzw. Zustimmung: letzte Version, die zu diesem Zeitpunkt schon galt (sonst Ausgangsfassung 1)
    const baseline = since ? vs.filter((v) => v.publishedAt.getTime() <= since.getTime()).reduce((m, v) => Math.max(m, v.version), 1) : 1;
    const acc = opts.accepted.filter((a) => a.key === key).reduce((m, a) => Math.max(m, a.version), 0);
    const known = Math.max(baseline, acc);
    const latest = vs[vs.length - 1];
    if (vs.some((v) => v.material && v.version > known)) out.push({ key, version: latest.version });
  }
  return out;
}
