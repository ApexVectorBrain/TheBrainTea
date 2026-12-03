import { describe, expect, it, vi } from "vitest";
import consultantFees from "../../../prisma/consultant-fees.json";
import publicRoster from "../../../prisma/public-roster.json";
import { TEAM } from "../team-data";

const { syncConsultantFees } = require("../../../prisma/sync-consultant-fees.js");

describe("consultant fee rollout", () => {
  it("covers the entire public roster with the requested fees in paise", () => {
    expect(consultantFees).toEqual({
      "madhumati-dhumak": 165000,
      "apoorva-aggarwal": 160000,
      "krutika-a-sonigra": 145000,
      "sharayu-harpale": 130000,
      "gauri-ghorpade": 130000,
      "shwetha-jayakrishnan": 130000,
      "ananya-sunil-nair": 130000,
      "ananya-saxena": 130000,
    });
    expect(Object.keys(consultantFees).sort()).toEqual(TEAM.map(({ slug }) => slug).sort());
    for (const consultant of publicRoster.newPublicConsultants) {
      expect(consultant.feeMinor).toBe(consultantFees[consultant.slug]);
    }
    for (const member of TEAM.filter(({ fee }) => fee)) {
      const rupees = consultantFees[member.slug] / 100;
      expect(member.fee).toContain(`₹${rupees.toLocaleString("en-IN")} / session`);
    }
  });

  it("updates defaults and paid overrides atomically, including the legacy Madhumati slug", async () => {
    // Only fee-bearing models are available: touching booking/payment history
    // or account/profile settings would fail this test.
    const tx = {
      therapist: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      therapistServiceRate: { updateMany: vi.fn().mockResolvedValue({ count: 2 }) },
    };
    const prisma = { $transaction: vi.fn(async (work) => work(tx)) };
    const result = await syncConsultantFees(prisma);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.therapist.updateMany).toHaveBeenCalledTimes(8);
    expect(tx.therapistServiceRate.updateMany).toHaveBeenCalledTimes(8);
    for (const [index, [slug, feeMinor]] of Object.entries(consultantFees).entries()) {
      const slugs = slug === "madhumati-dhumak" ? [slug, "dr-madhumati-dhumak"] : [slug];
      expect(tx.therapist.updateMany).toHaveBeenNthCalledWith(index + 1, {
        where: { slug: { in: slugs }, feeMinor: { not: feeMinor } },
        data: { feeMinor },
      });
      expect(tx.therapistServiceRate.updateMany).toHaveBeenNthCalledWith(index + 1, {
        where: {
          therapist: { slug: { in: slugs } },
          service: { slug: { not: "free-15-minute-call" } },
          feeMinor: { not: feeMinor },
        },
        data: { feeMinor },
      });
    }
    expect(result).toHaveLength(8);
  });

  it("propagates a failed update so the transaction rolls back", async () => {
    const tx = {
      therapist: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      therapistServiceRate: { updateMany: vi.fn().mockRejectedValue(new Error("Database failure")) },
    };
    const prisma = { $transaction: async (work) => work(tx) };
    await expect(syncConsultantFees(prisma)).rejects.toThrow("Database failure");
    expect(tx.therapist.updateMany).toHaveBeenCalledOnce();
  });
});
