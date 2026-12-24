import { describe, expect, it } from "vitest";
import { buildPublicTeam, type PublicTeamRecord } from "../public-team";
import { canonicalTeamSlug } from "../team-slug";

function record(slug: string, status = "APPROVED", isActive = true): PublicTeamRecord {
  return { slug, status, isActive, name: `Name ${slug}`, bio: "First paragraph\n\nSecond paragraph", photo: null };
}

describe("public consultant profiles", () => {
  it("hides removed and suspended profiles while retaining existing pending biographies", () => {
    const team = buildPublicTeam([
      record("madhumati-dhumak", "ARCHIVED", false),
      record("ananya-saxena", "SUSPENDED", false),
      record("ananya-sunil-nair", "PENDING", false),
      record("gauri-ghorpade", "APPROVED", false),
      record("sharayu-harpale"),
    ]);
    const slugs = team.map(({ slug }) => slug);
    expect(slugs).not.toContain("madhumati-dhumak");
    expect(slugs).not.toContain("ananya-saxena");
    expect(slugs).not.toContain("gauri-ghorpade");
    expect(slugs).toContain("ananya-sunil-nair");
    expect(slugs).toContain("sharayu-harpale");
  });

  it("matches the legacy founder slug and keeps the curated biography", () => {
    expect(canonicalTeamSlug("dr-madhumati-dhumak")).toBe("madhumati-dhumak");
    expect(buildPublicTeam([record("dr-madhumati-dhumak")])[0]).toMatchObject({
      slug: "madhumati-dhumak",
      name: "Madhumati Dhumak",
    });
  });

  it("includes newly approved profiles without a curated biography", () => {
    expect(buildPublicTeam([record("new-consultant")]).find(({ slug }) => slug === "new-consultant")).toEqual({
      slug: "new-consultant",
      name: "Name new-consultant",
      role: "Consultant",
      photo: "",
      summary: "First paragraph",
      intro: ["First paragraph", "Second paragraph"],
      approaches: [],
      specialisations: [],
    });
    expect(buildPublicTeam([record("draft-consultant", "PENDING", false)])
      .some(({ slug }) => slug === "draft-consultant")).toBe(false);
  });
});
