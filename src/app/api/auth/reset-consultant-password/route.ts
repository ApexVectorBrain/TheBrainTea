import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit, handleApi } from "@/server/http";
import { consumeAccountToken } from "@/server/services/accountRecoveryService";

export const POST = handleApi(async (request: Request) => {
  enforceRateLimit(request, "reset-consultant-password", 15, 15 * 60 * 1000);
  const { token, password } = z.object({ token: z.string().max(100), password: z.string().min(10).max(100) }).strict().parse(await request.json());
  await consumeAccountToken(token, "RESET_PASSWORD", password);
  return NextResponse.json({ message: "Password updated. Please sign in." });
});
