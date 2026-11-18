import { NextResponse, type NextRequest } from "next/server";
import { updateCompanyDeal } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { PatchDealInput } from "@/lib/schemas";

export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = readRequestSession(req);
    const patch = await parseBody(req, PatchDealInput);
    const deal = updateCompanyDeal(session, context.params.id, patch);
    return NextResponse.json({ deal });
  } catch (err) {
    return handleApiError(err);
  }
}
