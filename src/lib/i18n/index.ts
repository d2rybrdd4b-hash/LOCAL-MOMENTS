import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { de, type Dict } from "./de";
import { en } from "./en";
import type { Locale } from "@/config/brand";

export const LOCALE_COOKIE = "aoc_lang";
const dicts: Record<Locale, Dict> = { de, en };

export const getLocale = cache(async (): Promise<Locale> => {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return v === "en" ? "en" : "de";
});

export async function getDict(): Promise<{ t: Dict; locale: Locale }> {
  const locale = await getLocale();
  return { t: dicts[locale], locale };
}
export type { Dict };
