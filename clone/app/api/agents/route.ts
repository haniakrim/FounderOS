import { NextResponse, type NextRequest } from "next/server";
import { createCompanyAgent, listCompanyAgents } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateAgentInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    return NextResponse.json({ agents: listCompanyAgents(session) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateAgentInput);
    const agent = createCompanyAgent(session, input);
    return NextResponse.json({ agent }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
