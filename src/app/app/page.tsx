import { redirect } from "next/navigation";
import packageJson from "../../../package.json";
import { AppShell } from "@/components/app-shell";
import { GameProvider } from "@/components/game/game-provider";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppPage() {
  const session = await getSession();
  if (!session) redirect("/?erro=login");

  return (
    <GameProvider>
      <AppShell session={session} version={packageJson.version} />
    </GameProvider>
  );
}
