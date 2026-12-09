/** Geldbeträge werden ausschließlich als ganzzahlige Cent-Beträge verarbeitet. */
export function formatMoney(cents: number, currency = "EUR", locale = "de"): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "de-DE", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** "49", "49,5", "49,50", "49.90" → Cent. Gibt null bei ungültiger Eingabe zurück. */
export function parseMoneyToCents(input: string): number | null {
  const s = input.trim().replace(/\s|€/g, "");
  if (!/^\d{1,5}([.,]\d{1,2})?$/.test(s)) return null;
  const [eur, ct = ""] = s.replace(",", ".").split(".");
  return Number(eur) * 100 + Number(ct.padEnd(2, "0"));
}
