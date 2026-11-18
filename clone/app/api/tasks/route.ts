import { NextResponse, type NextRequest } from "next/server";
import { createCompanyTask, listCompanyTasks } from "@/lib/data";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { CreateTaskInput } from "@/lib/schemas";

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    return NextResponse.json({ tasks: listCompanyTasks(session) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const input = await parseBody(req, CreateTaskInput);
    const task = createCompanyTask(session, input);
    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
