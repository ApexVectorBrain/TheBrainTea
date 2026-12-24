import { prisma } from "@/lib/db";
import { buildPublicTeam } from "@/lib/public-team";

export async function getPublicTeam() {
  const consultants = await prisma.therapist.findMany({
    select: { slug: true, name: true, bio: true, photo: true, status: true, isActive: true },
    orderBy: { name: "asc" },
  });
  return buildPublicTeam(consultants);
}
