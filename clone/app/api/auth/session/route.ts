import { NextResponse, type NextRequest } from "next/server";
import { readRequestSession } from "@/lib/api-helpers";
import { ensureDemoSeed } from "@/scripts/seed";

export async function GET(req: NextRequest) {
  if (process.env.AUTO_SEED !== "false") {
    ensureDemoSeed();
  }
  const session = readRequestSession(req);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    operator: {
      id: session.operatorId,
      email: session.email,
      role: session.role,
    },
    company: session.companyId
      ? {
          id: session.companyId,
          name: session.companyName,
          slug: session.companySlug,
          plan: session.companyPlan ?? "free",
        }
      : null,
  });
}
