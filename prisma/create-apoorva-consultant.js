/**
 * One-time account setup. Run only against the intended clinic database after
 * the additive schema has been applied. This never changes an existing user,
 * consultant, price, service, schedule, booking, or password.
 *
 * Supply CONSULTANT_TEMP_PASSWORD securely through the environment; do not
 * put it in source control or command-line arguments. The reserved .invalid
 * email is replaced only after the consultant verifies her own address.
 */
const { PrismaClient } = require("@prisma/client");
const consultantFees = require("./consultant-fees.json");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();
const email = "apoorva-aggarwal@placeholder.invalid";
const slug = "apoorva-aggarwal";
const bio = "Dr. Apoorva Aggarwal is a consultant psychiatrist who takes a holistic approach to stress and brain-related concerns. She believes medication and therapy each have a role in care, and begins by understanding the problem before developing a structured plan that may involve either or both.\n\nHer clinical approach is structured and evidence-based, with attention to underlying patterns as well as symptom management. She aims to provide care that is warm, individualised, practical and grounded.";

async function main() {
  const password = process.env.CONSULTANT_TEMP_PASSWORD;
  if (!password || password.length < 16 || password.length > 100) throw new Error("Set a temporary password of 16–100 characters.");
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    const existingUser = await tx.user.findUnique({ where: { email }, select: { id: true } });
    const existingTherapist = await tx.therapist.findUnique({ where: { slug }, select: { id: true } });
    if (existingUser || existingTherapist) throw new Error("The placeholder account or consultant profile already exists; no changes were made.");
    const user = await tx.user.create({ data: { email, passwordHash, role: "THERAPIST", mustSetEmail: true } });
    await tx.therapist.create({ data: {
      userId: user.id,
      name: "Dr. Apoorva Aggarwal",
      slug,
      photo: "/team/apoorva-aggarwal.jpg",
      bio,
      // The session fee is configured; services and schedule still need
      // admin setup before this pending consultant can be approved.
      feeMinor: consultantFees[slug],
      status: "PENDING",
      isActive: false,
    } });
  });
  console.log("Consultant account created. Booking remains disabled pending clinic setup.");
}

main().catch(() => {
  console.error("Consultant account was not created. Check configuration and existing records.");
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
