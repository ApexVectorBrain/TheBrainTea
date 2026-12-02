import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findToken: vi.fn(), markUsed: vi.fn(), updateUser: vi.fn(), createToken: vi.fn(), deleteToken: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: {
  accountToken: { findUnique: mocks.findToken, updateMany: mocks.markUsed, create: mocks.createToken, deleteMany: mocks.deleteToken },
  user: { updateMany: mocks.updateUser },
  $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn({ accountToken: { findUnique: mocks.findToken, updateMany: mocks.markUsed }, user: { updateMany: mocks.updateUser } }),
} }));
vi.mock("@/lib/auth", () => ({ hashPassword: async (value: string) => `hashed:${value}`, getSession: vi.fn() }));
vi.mock("resend", () => ({ Resend: class { emails = { send: mocks.send }; } }));
import { accountTokenHash, consumeAccountToken, sendAccountLink } from "../accountRecoveryService";

const token = "a".repeat(43);
function record(overrides: Record<string, unknown> = {}) {
  return { id: "t1", userId: "u1", purpose: "RESET_PASSWORD", userVersion: 0, targetEmail: "doctor@example.com", consumedAt: null, expiresAt: new Date(Date.now() + 60_000), user: { role: "THERAPIST", mustSetEmail: false, sessionVersion: 0, email: "doctor@example.com" }, ...overrides };
}

describe("consultant account recovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findToken.mockResolvedValue(record());
    mocks.markUsed.mockResolvedValue({ count: 1 });
    mocks.updateUser.mockResolvedValue({ count: 1 });
  });
  it("consumes a valid reset once and revokes older sessions", async () => {
    await consumeAccountToken(token, "RESET_PASSWORD", "new password 123");
    expect(mocks.findToken).toHaveBeenCalledWith(expect.objectContaining({ where: { tokenHash: accountTokenHash(token) } }));
    expect(mocks.updateUser).toHaveBeenCalledWith(expect.objectContaining({ data: { passwordHash: "hashed:new password 123", sessionVersion: { increment: 1 } } }));
    mocks.findToken.mockResolvedValue(record({ consumedAt: new Date() }));
    await expect(consumeAccountToken(token, "RESET_PASSWORD", "new password 123")).rejects.toThrow(/invalid or has expired/i);
  });
  it("rejects expired, wrong-purpose, pending-email and older-version links", async () => {
    for (const invalid of [
      record({ expiresAt: new Date(0) }),
      record({ purpose: "VERIFY_EMAIL" }),
      record({ user: { role: "THERAPIST", mustSetEmail: true, sessionVersion: 0, email: "doctor@example.com" } }),
      record({ user: { role: "THERAPIST", mustSetEmail: false, sessionVersion: 1, email: "doctor@example.com" } }),
    ]) {
      mocks.findToken.mockResolvedValue(invalid);
      await expect(consumeAccountToken(token, "RESET_PASSWORD", "new password 123")).rejects.toThrow(/invalid or has expired/i);
    }
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("does not change the password when another request used the link first", async () => {
    mocks.markUsed.mockResolvedValue({ count: 0 });
    await expect(consumeAccountToken(token, "RESET_PASSWORD", "new password 123")).rejects.toThrow(/invalid or has expired/i);
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("sets an email only from a valid verification link", async () => {
    mocks.findToken.mockResolvedValue(record({ purpose: "VERIFY_EMAIL", targetEmail: "doctor@example.com", user: { role: "THERAPIST", mustSetEmail: true, sessionVersion: 0, email: "temporary@placeholder.invalid" } }));
    await consumeAccountToken(token, "VERIFY_EMAIL");
    expect(mocks.updateUser).toHaveBeenCalledWith(expect.objectContaining({ data: { email: "doctor@example.com", mustSetEmail: false, sessionVersion: { increment: 1 } } }));
  });
  it("stores a digest instead of the emailed token", async () => {
    vi.stubEnv("APP_BASE_URL", "https://example.com");
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubEnv("RESEND_FROM_EMAIL", "noreply@example.com");
    mocks.createToken.mockResolvedValue({}); mocks.send.mockResolvedValue({ data: { id: "mail" } });
    await sendAccountLink({ id: "u1", sessionVersion: 0 }, "doctor@example.com", "RESET_PASSWORD");
    const sent = mocks.send.mock.calls[0][0].text as string;
    const raw = sent.match(/#token=([A-Za-z0-9_-]+)/)?.[1];
    expect(raw).toBeTruthy();
    expect(mocks.createToken.mock.calls[0][0].data.tokenHash).toBe(accountTokenHash(raw!));
    expect(JSON.stringify(mocks.createToken.mock.calls[0][0])).not.toContain(raw);
    vi.unstubAllEnvs();
  });
});
