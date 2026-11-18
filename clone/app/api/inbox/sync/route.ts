import { NextResponse, type NextRequest } from "next/server";
import { syncCompanyInbox } from "@/lib/data";
import { enforceRateLimit, handleApiError, readRequestSession } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "inbox:sync", 10, 60);
  if (limited) return limited;

  try {
    const session = readRequestSession(req);
    const result = syncCompanyInbox(session);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
