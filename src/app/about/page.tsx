import About from "./AboutClient";
import { getPublicTeam } from "@/server/services/publicTeamService";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  return <About team={await getPublicTeam()} />;
}
