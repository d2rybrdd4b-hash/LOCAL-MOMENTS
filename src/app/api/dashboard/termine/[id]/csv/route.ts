import { getCurrentUser } from "@/lib/auth";
import { loadOwnOccurrence } from "@/lib/occurrence-access";
import { formatDateTime } from "@/lib/time";
import { audit } from "@/lib/audit";

const esc = (v: unknown) => {
  const s = String(v ?? "");
  // Schutz vor CSV-/Formel-Injection in Tabellenprogrammen
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Teilnehmerliste als CSV (nur Eigentümer/Administration, nur bestätigte Reservierungen). */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const data = await loadOwnOccurrence(user, id);
  if (!data) return new Response("Not found", { status: 404 });
  const rows = data.reservations.filter((r) => r.status === "active");
  const header = ["Reservierung", "Name", "E-Mail", "Telefon", "Personen", "Preis p. P.", "Gesamt (vor Ort)", "Nachricht", "Anwesenheit"];
  const lines = [
    `# ${data.offer.title} – ${formatDateTime(data.occ.startsAt, data.region.timezone)}`,
    header.map(esc).join(";"),
    ...rows.map((r) =>
      [r.code, r.name, r.email, r.phone ?? "", r.seats, (r.unitPriceCents / 100).toFixed(2).replace(".", ","), (r.totalCents / 100).toFixed(2).replace(".", ","), r.note ?? "", r.attendance].map(esc).join(";"),
    ),
  ];
  await audit(user.id, "participants.export", "occurrence", id, { rows: rows.length });
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="teilnehmer-${data.occ.startsAt.toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
