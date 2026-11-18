import { NextResponse, type NextRequest } from "next/server";
import { createCompanyInboxChannel, listCompanyInboxChannels } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateInboxChannelInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    return NextResponse.json({ channels: listCompanyInboxChannels(session) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateInboxChannelInput);
    const channel = createCompanyInboxChannel(session, input);
    return NextResponse.json({ channel }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
