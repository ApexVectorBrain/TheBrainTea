import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findUser: vi.fn(), sendLink: vi.fn(), requireTherapist: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: mocks.findUser } } }));
vi.mock("@/lib/auth", () => ({ getSession: vi.fn(), comparePasswords: vi.fn() }));
vi.mock("@/server/services/accountRecoveryService", () => ({ sendAccountLink: mocks.sendLink }));
vi.mock("@/server/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/server/services/googleCalendarService", () => ({ createGoogleOAuthState: vi.fn(), googleAuthorizationUrl: vi.fn(), isGoogleCalendarConfigured: vi.fn(), missingFutureCalendarBookingIds: vi.fn() }));
vi.mock("@/server/http", async (original) => {
  const actual = await original<typeof import("@/server/http")>();
  return { ...actual, requireTherapist: mocks.requireTherapist, enforceRateLimit: vi.fn() };
});
import { POST as forgotPassword } from "@/app/api/auth/forgot-consultant-password/route";
import { GET as connectCalendar } from "@/app/api/therapist/google-calendar/connect/route";

describe("consultant first-login safeguards", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("does not send a password reset to a placeholder account", async () => {
    mocks.findUser.mockResolvedValue({ id: "u1", role: "THERAPIST", mustSetEmail: true, email: "doctor@placeholder.invalid", sessionVersion: 0 });
    const response = await forgotPassword(new Request("https://example.com/api/auth/forgot-consultant-password", { method: "POST", body: JSON.stringify({ email: "doctor@placeholder.invalid" }) }));
    expect(response.status).toBe(200);
    expect(mocks.sendLink).not.toHaveBeenCalled();
  });
  it("returns the same recovery response for an unknown address", async () => {
    mocks.findUser.mockResolvedValue(null);
    const response = await forgotPassword(new Request("https://example.com/api/auth/forgot-consultant-password", { method: "POST", body: JSON.stringify({ email: "unknown@example.com" }) }));
    expect(response.status).toBe(200);
    expect((await response.json()).message).toMatch(/if an eligible account exists/i);
    expect(mocks.sendLink).not.toHaveBeenCalled();
  });
  it("blocks Google connection until the consultant verifies an email", async () => {
    mocks.requireTherapist.mockResolvedValue({ session: { userId: "u1" }, therapistId: "t1" });
    mocks.findUser.mockResolvedValue({ mustSetEmail: true });
    const response = await connectCalendar(new Request("https://example.com/api/therapist/google-calendar/connect"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://example.com/therapist/setup-email");
  });
});
