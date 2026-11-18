import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  approveCompanyAgentRun,
  cancelCompanyAgentRun,
  getCompanyRunWithEvents,
} from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";

const PatchRunInput = z.object({
  action: z.enum(["approve", "cancel"]),
});

export async function GET(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = readRequestSession(req);
    const data = getCompanyRunWithEvents(session, context.params.id);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, PatchRunInput);
    const run =
      input.action === "approve"
        ? approveCompanyAgentRun(session, context.params.id)
        : cancelCompanyAgentRun(session, context.params.id);
    return NextResponse.json({ run });
  } catch (err) {
    return handleApiError(err);
  }
}
