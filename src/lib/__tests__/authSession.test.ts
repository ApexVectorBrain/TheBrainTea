import { beforeEach, describe, expect, it, vi } from "vitest";

const findUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: findUser } } }));
import { getSession, signToken } from "../auth";

function request(version?: number) {
  const token = signToken({ userId: "u1", email: "old@example.com", role: "THERAPIST", ...(version === undefined ? {} : { sessionVersion: version }) });
  return new Request("https://example.com", { headers: { cookie: `auth_token=${token}` } });
}

describe("consultant session invalidation", () => {
  beforeEach(() => findUser.mockReset());
  it("accepts existing version-zero sessions and uses the current account email", async () => {
    findUser.mockResolvedValue({ role: "THERAPIST", email: "new@example.com", sessionVersion: 0 });
    expect(await getSession(request())).toMatchObject({ userId: "u1", email: "new@example.com" });
  });
  it("rejects sessions issued before a password reset or email change", async () => {
    findUser.mockResolvedValue({ role: "THERAPIST", email: "new@example.com", sessionVersion: 1 });
    expect(await getSession(request(0))).toBeNull();
    expect(await getSession(request(1))).toMatchObject({ userId: "u1" });
  });
  it("rejects sessions when the account was deleted or its role changed", async () => {
    findUser.mockResolvedValueOnce(null).mockResolvedValueOnce({ role: "ADMIN", email: "a@example.com", sessionVersion: 0 });
    expect(await getSession(request())).toBeNull();
    expect(await getSession(request())).toBeNull();
  });
});
