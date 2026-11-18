import { NextResponse, type NextRequest } from "next/server";
import {
  createCompanyFinanceEntry,
  getCompanySubscription,
  listCompanyFinanceEntries,
} from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateFinanceEntryInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const fromStr = req.nextUrl.searchParams.get("from");
    const toStr = req.nextUrl.searchParams.get("to");
    const entries = listCompanyFinanceEntries(session, {
      from: fromStr ? Number(fromStr) : undefined,
      to: toStr ? Number(toStr) : undefined,
    });
    const subscription = getCompanySubscription(session);
    return NextResponse.json({ entries, subscription });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateFinanceEntryInput);
    const entry = createCompanyFinanceEntry(session, input);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
