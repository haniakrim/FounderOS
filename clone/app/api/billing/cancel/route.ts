import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/authz";
import { readRequestSession } from "@/lib/api-helpers";
import { cancelCompanySubscriptionOneClick } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const session = readRequestSession(req);
  const decision = authorize(session, "manage_billing");
  if (!decision.ok) {
    return NextResponse.json({ error: decision.error }, { status: decision.status });
  }
  cancelCompanySubscriptionOneClick(decision.companyId);
  return NextResponse.json({ ok: true, status: "canceled" });
}
