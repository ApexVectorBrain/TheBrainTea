import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ createUser: vi.fn(), createTherapist: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { $transaction: async (f: (tx: unknown) => Promise<unknown>) => f({ user: { create: m.createUser }, therapist: { create: m.createTherapist } }) } }));
vi.mock("@/lib/auth", () => ({ getSession: vi.fn(), hashPassword: async (value: string) => `hashed:${value}` }));
vi.mock("@/server/audit", () => ({ recordAudit: vi.fn() }));
vi.mock("@/server/services/commissionService", () => ({ getDefaultCommissionBps: vi.fn() }));
vi.mock("@/server/services/ledgerService", () => ({ consultantBalances: vi.fn() }));
vi.mock("@/server/http", async (original) => ({ ...(await original<typeof import("@/server/http")>()), requireAdmin: async () => ({ userId: "admin", role: "ADMIN" }) }));
import { POST } from "@/app/api/admin/consultants/route";

const input = { name: "Dr. Example", slug: "example", bio: "A profile.", photo: "/team/example.jpg", feeRupees: 0, email: "example@placeholder.invalid", password: "temporary-password-123", mustSetEmail: true, status: "PENDING", serviceIds: [] };
function request(body: object) { return new Request("https://example.com/api/admin/consultants", { method: "POST", body: JSON.stringify(body) }); }

describe("pending consultant account creation", () => {
  beforeEach(() => { vi.clearAllMocks(); m.createUser.mockResolvedValue({ id: "user" }); m.createTherapist.mockResolvedValue({ id: "therapist" }); });
  it("creates a placeholder login that requires email verification and is not bookable", async () => {
    const response = await POST(request(input));
    expect(response.status).toBe(201);
    expect(m.createUser).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ role: "THERAPIST", mustSetEmail: true, passwordHash: "hashed:temporary-password-123" }) }));
    expect(m.createTherapist).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ userId: "user", feeMinor: 0, status: "PENDING", isActive: false }) }));
  });
  it("rejects a zero-fee approved or service-assigned account", async () => {
    expect((await POST(request({ ...input, status: "APPROVED" }))).status).toBe(400);
    expect((await POST(request({ ...input, serviceIds: ["service"] }))).status).toBe(400);
    expect(m.createUser).not.toHaveBeenCalled();
  });
});
