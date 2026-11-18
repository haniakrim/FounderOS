import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getSessionByToken, SESSION_COOKIE_NAME, type SessionInfo } from "./auth";
import { AccessError } from "./data";
import { checkRateLimit } from "./rate-limit";

export function readRequestSession(req: NextRequest): SessionInfo | null {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return getSessionByToken(token);
}

export function clientKey(req: NextRequest, scope: string): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `${scope}:${forwarded || "local"}`;
}

export function enforceRateLimit(
  req: NextRequest,
  scope: string,
  limit = 10,
  windowSeconds = 60
): NextResponse | null {
  const res = checkRateLimit(clientKey(req, scope), limit, windowSeconds);
  if (!res.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait before trying again." },
      {
        status: 429,
        headers: { "Retry-After": String(res.retryAfterSeconds) },
      }
    );
  }
  return null;
}

export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ZodError([
      {
        code: "custom",
        path: [],
        message: "Request body must be valid JSON.",
      },
    ]);
  }
  return schema.parse(raw);
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof AccessError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const first = err.issues[0]?.message ?? "Invalid input.";
    return NextResponse.json({ error: first, issues: err.issues }, { status: 400 });
  }
  return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
}
