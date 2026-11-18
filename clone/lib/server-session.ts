import { redirect } from "next/navigation";
import { readServerSession, type SessionInfo } from "./auth";
import { ensureDemoSeed } from "@/scripts/seed";

export function requireWorkspaceSession(currentPath: string): SessionInfo {
  // Read cookies() first so Next.js treats authenticated pages as dynamic per-request routes
  const session = readServerSession();
  if (process.env.AUTO_SEED !== "false") {
    ensureDemoSeed();
  }
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(currentPath)}`);
  }
  if (!session.companyId) {
    redirect("/name-company");
  }
  return session;
}
