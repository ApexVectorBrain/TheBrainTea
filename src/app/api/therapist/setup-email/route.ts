import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { comparePasswords } from "@/lib/auth";
import { badRequest, conflict, enforceRateLimit, forbidden, handleApi, requireTherapist } from "@/server/http";
import { sendAccountLink } from "@/server/services/accountRecoveryService";

const schema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(100) }).strict();

export const POST = handleApi(async (request: Request) => {
  enforceRateLimit(request, "therapist-email-setup", 5, 15 * 60 * 1000);
  const { session } = await requireTherapist(request);
  const { email, password } = schema.parse(await request.json());
  const address = email.toLowerCase();
  if (address.endsWith(".invalid")) throw badRequest("Please provide a real email address.");
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user?.mustSetEmail) throw forbidden("Email setup has already been completed.");
  if (!(await comparePasswords(password, user.passwordHash))) throw badRequest("Current password is incorrect.");
  if (await prisma.user.findUnique({ where: { email: address }, select: { id: true } })) throw conflict("That email is already in use.");
  await sendAccountLink(user, address, "VERIFY_EMAIL");
  return NextResponse.json({ message: "Check your email for a verification link." });
});
