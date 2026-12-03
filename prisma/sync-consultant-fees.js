/**
 * Apply the clinic's current fees to existing consultant profiles and paid
 * service overrides. Run after roster setup so newly created profiles are
 * covered too. Bookings, payments and ledger history are never modified.
 *
 * Usage: npm run db:sync-consultant-fees
 */
const consultantFees = require("./consultant-fees.json");

async function syncConsultantFees(prisma) {
  return prisma.$transaction(async (tx) => {
    const results = [];
    for (const [slug, feeMinor] of Object.entries(consultantFees)) {
      const slugs = slug === "madhumati-dhumak"
        ? [slug, "dr-madhumati-dhumak"]
        : [slug];
      const consultants = await tx.therapist.updateMany({
        where: { slug: { in: slugs }, feeMinor: { not: feeMinor } },
        data: { feeMinor },
      });
      // Public booking and team/service pages prefer these explicit rates
      // over the default fee. The introductory call must stay free.
      const serviceRates = await tx.therapistServiceRate.updateMany({
        where: {
          therapist: { slug: { in: slugs } },
          service: { slug: { not: "free-15-minute-call" } },
          feeMinor: { not: feeMinor },
        },
        data: { feeMinor },
      });
      results.push({ slug, feeMinor, consultants: consultants.count, serviceRates: serviceRates.count });
    }
    return results;
  }, { timeout: 30000 });
}

module.exports = { syncConsultantFees };

if (require.main === module) {
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  syncConsultantFees(prisma)
    .then((results) => console.log("Consultant fees synchronised.", results))
    .catch((error) => {
      console.error("Failed to synchronise consultant fees:", error.message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
