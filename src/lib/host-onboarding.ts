import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { hostDocuments, type HostProfile, type User } from "@/db/schema";
import { getHostProfileForUser } from "./auth";

export type OnboardingState = {
  user: User | null;
  host: HostProfile | null;
  docs: (typeof hostDocuments.$inferSelect)[];
  done: [boolean, boolean, boolean, boolean];
  current: 1 | 2 | 3 | 4;
  nextHref: string;
};

export async function onboardingState(user: User | null): Promise<OnboardingState> {
  const host = user ? await getHostProfileForUser(user.id) : null;
  const docs = host ? await db.select().from(hostDocuments).where(eq(hostDocuments.hostId, host.id)) : [];
  const valid = docs.filter((d) => d.status !== "rejected");
  const d1 = !!user?.emailVerifiedAt;
  const d2 = !!host;
  const d3 = valid.some((d) => d.type === "identity") && valid.some((d) => d.type === "business_registration");
  const d4 = !!host && ["submitted", "approved"].includes(host.status);
  const current = !d1 ? 1 : !d2 ? 2 : !d3 ? 3 : 4;
  const nextHref = !user
    ? "/registrieren?next=/gastgeber-werden/profil"
    : !d1
      ? "/konto?hinweis=verifizieren"
      : !d2
        ? "/gastgeber-werden/profil"
        : !d3
          ? "/gastgeber-werden/nachweise"
          : "/gastgeber-werden/pruefung";
  return { user, host, docs, done: [d1, d2, d3, d4], current, nextHref };
}
