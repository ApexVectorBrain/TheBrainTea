import HomeClient from "./HomeClient";
import { getPublicTeam } from "@/server/services/publicTeamService";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Therapist in Pune, Aundh | The Brain Tea Counselling",
  description: "Counselling and psychotherapy in Pune for individuals, couples, families and teens. Book a session in person or online.",
  alternates: { canonical: "/" },
  openGraph: { url: "/", images: [{ url: "/social-share.jpg", width: 1200, height: 630 }] },
};

export default async function HomePage() {
  const team = await getPublicTeam().catch(() => []);
  return <HomeClient showFounder={team.some((member) => member.slug === "madhumati-dhumak")} />;
}
