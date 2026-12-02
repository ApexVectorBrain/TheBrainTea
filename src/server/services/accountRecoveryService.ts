import { createHash, randomBytes } from "crypto";
import { Resend } from "resend";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { badRequest } from "@/server/http";

type Purpose = "VERIFY_EMAIL" | "RESET_PASSWORD";
const TOKEN_LIFETIME_MS = 30 * 60 * 1000;

export function accountTokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function publicOrigin(): string {
  const base = process.env.APP_BASE_URL;
  if (!base) throw new Error("APP_BASE_URL is not configured");
  const url = new URL(base);
  if (url.username || url.password || (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && url.hostname === "localhost" && url.protocol === "http:"))) {
    throw new Error("APP_BASE_URL is invalid");
  }
  return url.origin;
}

export async function sendAccountLink(user: { id: string; sessionVersion: number }, email: string, purpose: Purpose) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) throw new Error("Email service is not configured");
  const origin = publicOrigin();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = accountTokenHash(token);
  const page = purpose === "VERIFY_EMAIL" ? "verify-email" : "reset-password";
  // A fragment stays out of HTTP request logs and Referer headers.
  const url = `${origin}/therapist/${page}#token=${encodeURIComponent(token)}`;
  await prisma.accountToken.create({ data: {
    userId: user.id,
    userVersion: user.sessionVersion,
    purpose,
    tokenHash,
    targetEmail: email,
    expiresAt: new Date(Date.now() + TOKEN_LIFETIME_MS),
  } });
  try {
    const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: email,
      subject: purpose === "VERIFY_EMAIL" ? "Verify your consultant email" : "Reset your consultant password",
      text: `${purpose === "VERIFY_EMAIL" ? "Verify your email" : "Reset your password"} using this link within 30 minutes:\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
    });
    if (result.error) throw new Error("Email delivery failed");
  } catch {
    await prisma.accountToken.deleteMany({ where: { tokenHash } }).catch(() => undefined);
    throw new Error("Email delivery failed");
  }
}

export async function consumeAccountToken(token: string, purpose: Purpose, newPassword?: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw badRequest("This link is invalid or has expired.");
  const tokenHash = accountTokenHash(token);
  const passwordHash = purpose === "RESET_PASSWORD" && newPassword ? await hashPassword(newPassword) : null;
  await prisma.$transaction(async (tx) => {
    const record = await tx.accountToken.findUnique({ where: { tokenHash }, include: { user: true } });
    const now = new Date();
    if (!record || record.purpose !== purpose || record.consumedAt || record.expiresAt <= now || record.user.role !== "THERAPIST" || record.user.sessionVersion !== record.userVersion) {
      throw badRequest("This link is invalid or has expired.");
    }
    if (purpose === "VERIFY_EMAIL" && (!record.user.mustSetEmail || !record.targetEmail)) throw badRequest("This link is invalid or has expired.");
    if (purpose === "RESET_PASSWORD" && (record.user.mustSetEmail || !passwordHash || record.targetEmail !== record.user.email)) throw badRequest("This link is invalid or has expired.");
    const used = await tx.accountToken.updateMany({ where: { id: record.id, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now } });
    if (used.count !== 1) throw badRequest("This link is invalid or has expired.");
    const changed = await tx.user.updateMany({
      where: { id: record.userId, sessionVersion: record.userVersion, ...(purpose === "VERIFY_EMAIL" ? { mustSetEmail: true } : { mustSetEmail: false }) },
      data: purpose === "VERIFY_EMAIL"
        ? { email: record.targetEmail!, mustSetEmail: false, sessionVersion: { increment: 1 } }
        : { passwordHash: passwordHash!, sessionVersion: { increment: 1 } },
    });
    if (changed.count !== 1) throw badRequest("This link is invalid or has expired.");
  });
}
