import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { listCompanyInboxMessages, markCompanyMessageRead } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";

const MarkReadInput = z.object({
  messageId: z.string().trim().min(1),
  read: z.boolean(),
});

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const unreadOnly = req.nextUrl.searchParams.get("unread") === "1";
    const channelId = req.nextUrl.searchParams.get("channelId") ?? undefined;
    const messages = listCompanyInboxMessages(session, { unreadOnly, channelId });
    return NextResponse.json({ messages });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, MarkReadInput);
    const message = markCompanyMessageRead(session, input.messageId, input.read);
    return NextResponse.json({ message });
  } catch (err) {
    return handleApiError(err);
  }
}
