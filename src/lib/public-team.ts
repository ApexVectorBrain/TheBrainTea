import { TEAM, type TeamMember } from "./team-data";
import { canonicalTeamSlug } from "./team-slug";

export interface PublicTeamRecord {
  slug: string;
  name: string;
  bio: string;
  photo: string | null;
  status: string;
  isActive: boolean;
}

/** Keep curated biographies visible until their matching profile is removed or suspended. */
export function buildPublicTeam(records: PublicTeamRecord[]): TeamMember[] {
  const bySlug = new Map(records.map((record) => [canonicalTeamSlug(record.slug), record]));
  const members: TeamMember[] = [];
  for (const member of TEAM) {
    const record = bySlug.get(member.slug);
    if (record && record.status !== "PENDING" && !(record.status === "APPROVED" && record.isActive)) continue;
    members.push(member);
    bySlug.delete(member.slug);
  }
  for (const [slug, record] of bySlug) {
    if (record.status !== "APPROVED" || !record.isActive) continue;
    members.push({
      slug,
      name: record.name,
      role: "Consultant",
      photo: record.photo ?? "",
      summary: record.bio.split(/\n\s*\n/)[0] || record.name,
      intro: record.bio.split(/\n\s*\n/).filter(Boolean),
      approaches: [],
      specialisations: [],
    });
  }
  return members;
}
