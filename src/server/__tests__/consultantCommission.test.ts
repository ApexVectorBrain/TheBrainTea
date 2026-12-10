import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "@/app/api/admin/consultants/[id]/route";

const { getSession, findConsultant, findService, tx, transaction } = vi.hoisted(() => {
  const tx = {
    therapist: { findUnique: vi.fn(), update: vi.fn() },
    therapistServiceRate: { upsert: vi.fn() },
    commissionSetting: { create: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  return {
    getSession: vi.fn(),
    findConsultant: vi.fn(),
    findService: vi.fn(),
    tx,
    transaction: vi.fn(async (write: (client: typeof tx) => Promise<void>) => write(tx)),
  };
});

vi.mock("@/lib/auth", () => ({ getSession }));
vi.mock("@/lib/db", () => ({
  prisma: { therapist: { findUnique: findConsultant }, service: { findUnique: findService }, $transaction: transaction },
}));

function updateConsultant(body: Record<string, unknown>) {
  return PATCH(
    new Request("https://example.invalid/api/admin/consultants/example", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: "example" }) },
  );
}

describe("admin consultant commission", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSession.mockResolvedValue({ userId: "admin", role: "ADMIN" });
    findConsultant.mockResolvedValue({ id: "example", feeMinor: 0, services: [] });
    tx.therapist.findUnique.mockResolvedValue({ commissionBps: 3000 });
  });

  it.each([0, 3255, 10000])("sets %i basis points independently of the session fee", async (commissionBps) => {
    expect((await updateConsultant({ commissionBps })).status).toBe(200);
    expect(tx.therapist.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: "example" },
      data: { commissionBps },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ action: "commission.set_override", entityId: "example" }),
    }));
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it("clears the override to restore the default", async () => {
    expect((await updateConsultant({ commissionBps: null })).status).toBe(200);
    expect(tx.therapist.update).toHaveBeenCalledWith({
      where: { id: "example" },
      data: { commissionBps: null },
    });
    expect(tx.commissionSetting.create).not.toHaveBeenCalled();
  });

  it("rejects invalid rates and prevents reception from changing commission", async () => {
    expect((await updateConsultant({ commissionBps: 10001 })).status).toBe(400);
    getSession.mockResolvedValue({ userId: "desk", role: "RECEPTIONIST" });
    expect((await updateConsultant({ commissionBps: 3255 })).status).toBe(403);
    expect(transaction).not.toHaveBeenCalled();
  });

  it("rejects a combined update before saving commission if a service price is invalid", async () => {
    const response = await updateConsultant({
      commissionBps: 3255,
      servicePrices: [{ serviceId: "unassigned", feeRupees: 1000 }],
    });
    expect(response.status).toBe(404);
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe("admin consultant service prices", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSession.mockResolvedValue({ userId: "admin", role: "ADMIN" });
    findConsultant.mockResolvedValue({ id: "example", services: [{ id: "free-call" }, { id: "paid" }] });
    findService.mockResolvedValue({ id: "free-call" });
  });

  it("accepts a zero discovery-call price alongside a paid session rate", async () => {
    const result = await updateConsultant({
      servicePrices: [
        { serviceId: "free-call", feeRupees: 0 },
        { serviceId: "paid", feeRupees: 1500 },
      ],
    });
    expect(result.status).toBe(200);
    expect(tx.therapistServiceRate.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: { therapistId: "example", serviceId: "free-call", feeMinor: 0 },
    }));
    expect(tx.therapistServiceRate.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: { therapistId: "example", serviceId: "paid", feeMinor: 150000 },
    }));
  });

  it.each([
    { serviceId: "free-call", feeRupees: 100 },
    { serviceId: "paid", feeRupees: 0 },
  ])("rejects an incompatible price for $serviceId before writing", async (price) => {
    const result = await updateConsultant({ servicePrices: [price] });
    expect(result.status).toBe(400);
    expect(transaction).not.toHaveBeenCalled();
  });
});
