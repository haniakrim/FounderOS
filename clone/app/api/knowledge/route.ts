import { NextResponse, type NextRequest } from "next/server";
import { createCompanyKnowledgeItem, listCompanyKnowledge } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateKnowledgeItemInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const q = req.nextUrl.searchParams.get("q") ?? undefined;
    return NextResponse.json({ items: listCompanyKnowledge(session, q) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateKnowledgeItemInput);
    const item = createCompanyKnowledgeItem(session, input);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
