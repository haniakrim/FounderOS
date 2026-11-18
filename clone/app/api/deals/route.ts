import { NextResponse, type NextRequest } from "next/server";
import { createCompanyDeal, listCompanyDeals } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateDealInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    return NextResponse.json({ deals: listCompanyDeals(session) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateDealInput);
    const deal = createCompanyDeal(session, input);
    return NextResponse.json({ deal }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
