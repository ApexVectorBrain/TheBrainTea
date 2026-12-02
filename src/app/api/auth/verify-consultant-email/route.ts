import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, handleApi } from "@/server/http";
import { consumeAccountToken } from "@/server/services/accountRecoveryService";

export const POST = handleApi(async (request: Request) => {
  enforceRateLimit(request, "verify-consultant-email", 15, 15 * 60 * 1000);
  const { token } = z.object({ token: z.string().max(100) }).strict().parse(await request.json());
  await consumeAccountToken(token, "VERIFY_EMAIL");
  return NextResponse.json({ message: "Email verified. Sign in with your new email." });
});
