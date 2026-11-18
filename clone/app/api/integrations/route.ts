import { NextResponse, type NextRequest } from "next/server";
import { listCompanyIntegrations } from "@/lib/data";
import { handleApiError, readRequestSession } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    return NextResponse.json({ integrations: listCompanyIntegrations(session) });
  } catch (err) {
    return handleApiError(err);
  }
}
