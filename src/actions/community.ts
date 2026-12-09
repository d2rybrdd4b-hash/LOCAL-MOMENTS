"use server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { offers, questions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { queueMail, deliverQueued } from "@/lib/mail";
import { appUrl } from "@/config/brand";

const CONTACT_RE = /(\+?\d[\d\s/-]{7,}\d)|([\w.+-]+@[\w-]+\.[\w.]+)/;

/** Organisatorische Frage zu einem Angebot (nur verifizierte Konten, Rate Limit, keine Kontaktdaten). */
export async function askQuestion(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/anmelden");
  const offerId = String(fd.get("offerId") ?? "");
  const body = String(fd.get("body") ?? "").trim().slice(0, 600);
  const [offer] = await db.select().from(offers).where(eq(offers.id, offerId));
  if (!offer || offer.status !== "published" || !offer.questionsEnabled || !user.emailVerifiedAt) redirect("/");
  if (body.length < 5) redirect(`/erlebnis/${offer.slug}#fragen`);
  if (!(await rateLimit(`q:${user.id}`, 5, 3600))) redirect(`/erlebnis/${offer.slug}?frage=limit#fragen`);
  // Kontaktdaten werden ausgeblendet, damit Teilnehmerdaten privat bleiben
  const clean = body.replace(CONTACT_RE, "[Kontaktdaten entfernt]");
  await db.insert(questions).values({ offerId, userId: user.id, body: clean });
  const [owner] = await db.select().from(users).where(eq(users.id, offer.ownerUserId));
  const id = await queueMail(db, {
    to: owner.email,
    userId: owner.id,
    type: "question_new",
    subject: `Neue Frage zu „${offer.title}“`,
    lines: [`Es gibt eine neue organisatorische Frage zu deinem Angebot:`, `„${clean}“`],
    action: { label: "Frage beantworten", url: appUrl(`/erlebnis/${offer.slug}#fragen`) },
  });
  await deliverQueued([id]);
  revalidatePath(`/erlebnis/${offer.slug}`);
  redirect(`/erlebnis/${offer.slug}?frage=ok#fragen`);
}

export async function answerQuestion(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/anmelden");
  const id = String(fd.get("questionId") ?? "");
  const answer = String(fd.get("answer") ?? "").trim().slice(0, 600);
  const [row] = await db.select({ q: questions, offer: offers }).from(questions).innerJoin(offers, eq(questions.offerId, offers.id)).where(eq(questions.id, id));
  if (!row || row.offer.ownerUserId !== user.id || answer.length < 2) redirect("/");
  await db.update(questions).set({ answer: answer.replace(CONTACT_RE, "[Kontaktdaten entfernt]"), answeredAt: new Date() }).where(eq(questions.id, id));
  redirect(`/erlebnis/${row.offer.slug}#fragen`);
}
