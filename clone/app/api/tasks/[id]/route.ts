import { NextResponse, type NextRequest } from "next/server";
import { updateCompanyTask } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { PatchTaskInput } from "@/lib/schemas";

export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = readRequestSession(req);
    const patch = await parseBody(req, PatchTaskInput);
    const task = updateCompanyTask(session, context.params.id, patch);
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}
