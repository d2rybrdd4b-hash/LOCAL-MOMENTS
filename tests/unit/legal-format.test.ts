import { describe, expect, it } from "vitest";
import { parseLegal, pendingLegalKeys, safeHref } from "@/lib/legal-format";

describe("Rechtstext-Format", () => {
  it("erkennt Überschriften, Absätze, Listen, Fett und Links", () => {
    const b = parseLegal("## Titel\nZeile eins\nZeile zwei\n\n- **A** punkt\n- [Link](/melden)\n\nText mit [extern](https://example.org).");
    expect(b.map((x) => x.t)).toEqual(["h2", "p", "ul", "p"]);
    expect(b[1]).toEqual({ t: "p", c: [{ t: "text", v: "Zeile eins" }, { t: "br" }, { t: "text", v: "Zeile zwei" }] });
    expect(b[2]).toMatchObject({ t: "ul", items: [[{ t: "bold", v: "A" }, { t: "text", v: " punkt" }], [{ t: "link", v: "Link", href: "/melden" }]] });
  });

  it("lässt keine gefährlichen Links zu", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("//evil.example")).toBeNull();
    expect(safeHref("http://unsicher.example")).toBeNull();
    expect(safeHref("mailto:kontakt@example.org")).toBe("mailto:kontakt@example.org");
    expect(parseLegal("[klick](javascript:alert(1))")[0]).toEqual({ t: "p", c: [{ t: "text", v: "klick" }, { t: "text", v: ")" }] });
  });

  it("HTML bleibt reiner Text", () => {
    expect(parseLegal("<script>x</script>")[0]).toEqual({ t: "p", c: [{ t: "text", v: "<script>x</script>" }] });
  });
});

describe("Welche Fassung muss bestätigt werden?", () => {
  const d = (s: string) => new Date(s);
  const versions = [
    { key: "datenschutz", version: 2, material: false, publishedAt: d("2027-01-01") },
    { key: "datenschutz", version: 3, material: true, publishedAt: d("2027-03-01") },
    { key: "datenschutz", version: 4, material: false, publishedAt: d("2027-04-01") },
  ];
  const run = (since: string, accepted: { key: string; version: number }[] = []) =>
    pendingLegalKeys({ keys: ["datenschutz", "richtlinien"], versions, accepted, since: { datenschutz: d(since), richtlinien: d(since) } });

  it("wer vor der wesentlichen Änderung registriert war, muss die neueste Fassung bestätigen", () => {
    expect(run("2026-12-01")).toEqual([{ key: "datenschutz", version: 4 }]);
  });
  it("wer danach registriert wurde, hat die Fassung schon akzeptiert", () => {
    expect(run("2027-03-15")).toEqual([]);
  });
  it("nach Bestätigung kein Hinweis mehr", () => {
    expect(run("2026-12-01", [{ key: "datenschutz", version: 4 }])).toEqual([]);
    expect(run("2026-12-01", [{ key: "datenschutz", version: 3 }])).toEqual([]);
  });
  it("nur unwesentliche Änderungen lösen keinen Hinweis aus", () => {
    expect(pendingLegalKeys({ keys: ["datenschutz"], versions: [versions[0]], accepted: [], since: { datenschutz: d("2026-01-01") } })).toEqual([]);
  });
});
