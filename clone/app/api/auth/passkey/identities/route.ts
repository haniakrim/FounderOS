import { NextResponse, type NextRequest } from "next/server";
import {
  readRequestSession,
  handleApiError,
  enforceRateLimit,
} from "@/lib/api-helpers";
import { listPasskeys } from "@/lib/passkey";

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "passkey:list", 30, 60);
  if (limited) return limited;
  try {
    const session = readRequestSession(req);
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }
    return NextResponse.json({ passkeys: listPasskeys(session.operatorId) });
  } catch (err) {
    return handleApiError(err);
  }
}
