import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/authz";
import {
  handleApiError,
  parseBody,
  readRequestSession,
} from "@/lib/api-helpers";
import { updateBuildRequestStatus } from "@/lib/data";
import { PatchBuildRequestInput } from "@/lib/schemas";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = readRequestSession(req);
    const decision = authorize(session, "manage_billing");
    if (!decision.ok || !session) {
      return NextResponse.json(
        { error: decision.ok ? "Unauthorized" : decision.error },
        { status: decision.ok ? 401 : decision.status },
      );
    }
    const input = await parseBody(req, PatchBuildRequestInput);
    const request = updateBuildRequestStatus(session, params.id, input.status);
    return NextResponse.json({ buildRequest: request });
  } catch (err) {
    return handleApiError(err);
  }
}
