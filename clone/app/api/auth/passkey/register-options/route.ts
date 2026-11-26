import { NextResponse, type NextRequest } from "next/server";
import {
  readRequestSession,
  handleApiError,
  enforceRateLimit,
} from "@/lib/api-helpers";
import { createRegistrationOptionsFor, putChallenge } from "@/lib/passkey";

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "passkey:register-options", 10, 60);
  if (limited) return limited;
  try {
    const session = readRequestSession(req);
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }
    const options = await createRegistrationOptionsFor(
      session.operatorId,
      session.email,
      null,
    );
    putChallenge(`reg:${session.operatorId}`, options.challenge);
    return NextResponse.json(options);
  } catch (err) {
    return handleApiError(err);
  }
}
