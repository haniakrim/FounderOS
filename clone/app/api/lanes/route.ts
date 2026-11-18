import { NextResponse, type NextRequest } from "next/server";
import { createCompanyLane, listCompanyLanes } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateLaneInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    return NextResponse.json({ lanes: listCompanyLanes(session) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateLaneInput);
    const lane = createCompanyLane(session, input);
    return NextResponse.json({ lane }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
