import { getReservationByManageToken } from "@/lib/booking";
import { appUrl, brand } from "@/config/brand";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
const stamp = (d: Date | string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Kalendereintrag (iCalendar) für eine Reservierung – nur mit gültigem Verwaltungslink. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const token = new URL(req.url).searchParams.get("t") ?? "";
  const res = await getReservationByManageToken(code, token);
  if (!res) return new Response("Nicht gefunden", { status: 404 });
  const s = res.snapshot;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${brand.name}//DE`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${res.id}@offline-club`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(s.startsAt)}`,
    `DTEND:${stamp(s.endsAt)}`,
    `SUMMARY:${esc(s.offerTitle)}`,
    `LOCATION:${esc(`${s.meetingPoint}, ${s.placeName}`)}`,
    `DESCRIPTION:${esc(`Reservierung ${res.code} · ${res.seats} Person(en)\nGastgeber: ${s.hostName}\n${appUrl(`/erlebnis/${s.offerSlug}`)}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${res.code}.ics"` },
  });
}
