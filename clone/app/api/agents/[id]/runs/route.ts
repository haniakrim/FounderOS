import { NextResponse, type NextRequest } from "next/server";
import { startCompanyAgentRun } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { StartRunInput } from "@/lib/schemas";

export async function POST(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = readRequestSession(req);
    let body = {};
    const text = await req.text();
    if (text.trim()) {
      body = StartRunInput.parse(JSON.parse(text));
    }
    const out = startCompanyAgentRun(session, context.params.id, body);
    return NextResponse.json(out, { status: out.alreadyActive ? 200 : 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
