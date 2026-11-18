import { NextResponse, type NextRequest } from "next/server";
import { createCompanyBrandDeal, listCompanyBrandDeals } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateBrandDealInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    return NextResponse.json({ brandDeals: listCompanyBrandDeals(session) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateBrandDealInput);
    const brandDeal = createCompanyBrandDeal(session, input);
    return NextResponse.json({ brandDeal }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
