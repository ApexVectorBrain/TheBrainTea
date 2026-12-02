import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { enforceRateLimit, handleApi } from "@/server/http";
import { sendAccountLink } from "@/server/services/accountRecoveryService";

export const POST = handleApi(async (request: Request) => {
  enforceRateLimit(request, "forgot-consultant-password", 10, 15 * 60 * 1000);
  const { email } = z.object({ email: z.string().trim().email().max(254) }).strict().parse(await request.json());
  const address = email.toLowerCase();
  const accountKey = createHash("sha256").update(address).digest("hex");
  enforceRateLimit(request, `forgot-consultant-password-${accountKey}`, 3, 15 * 60 * 1000);
  const user = await prisma.user.findUnique({ where: { email: address }, select: { id: true, email: true, role: true, mustSetEmail: true, sessionVersion: true } });
  if (user?.role === "THERAPIST" && !user.mustSetEmail && !user.email.endsWith(".invalid")) {
    try { await sendAccountLink(user, user.email, "RESET_PASSWORD"); }
    catch { console.error("Consultant password-recovery email could not be sent"); }
  }
  return NextResponse.json({ message: "If an eligible account exists, a reset link will be emailed." });
});
