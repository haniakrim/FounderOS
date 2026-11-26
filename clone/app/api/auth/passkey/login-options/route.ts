import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, enforceRateLimit, parseBody } from "@/lib/api-helpers";
import { EmailSchema } from "@/lib/schemas";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { createLoginOptionsFor, putChallenge } from "@/lib/passkey";

const LoginOptionsInput = z.object({ email: EmailSchema });

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:passkey-login-options", 10, 60);
  if (limited) return limited;
  try {
    const input = await parseBody(req, LoginOptionsInput);
    const db = getDb();
    const operator = db
      .prepare(`select id, email from operators where email = ?`)
      .get(input.email) as { id: string; email: string } | undefined;
    if (!operator) {
      return NextResponse.json(
        { error: "No passkey is set up for this email on this workspace." },
        { status: 404 },
      );
    }
    const options = await createLoginOptionsFor(operator.id);
    if (!options.allowCredentials || options.allowCredentials.length === 0) {
      return NextResponse.json(
        { error: "No passkey is set up for this email on this workspace." },
        { status: 404 },
      );
    }
    putChallenge(`login:${input.email}`, options.challenge);
    return NextResponse.json(options);
  } catch (err) {
    return handleApiError(err);
  }
}
