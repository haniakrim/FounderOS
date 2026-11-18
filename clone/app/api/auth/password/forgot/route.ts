import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { issueMagicLink } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";
import { enforceRateLimit, handleApiError, parseBody } from "@/lib/api-helpers";
import { checkRateLimit } from "@/lib/rate-limit";
import { EmailSchema } from "@/lib/schemas";

const ForgotInput = z.object({ email: EmailSchema });

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:forgot", 6, 60);
  if (limited) return limited;

  try {
    const input = await parseBody(req, ForgotInput);
    const emailLimit = checkRateLimit(`forgot-email:${input.email}`, 4, 300);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Wait a few minutes before retrying." },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfterSeconds) } }
      );
    }

    const issued = issueMagicLink(input.email, "forgot");
    let devResetPath: string | undefined;

    // Uniform 202 response prevents account enumeration
    if (issued.operatorExists) {
      const appUrl = process.env.APP_URL?.trim() || req.nextUrl.origin;
      const resetPath = `/reset-password?token=${encodeURIComponent(issued.rawToken)}`;
      const fullUrl = `${appUrl}${resetPath}`;
      const mail = await sendTransactionalEmail({
        to: input.email,
        purpose: "password_reset",
        subject: "Reset your workspace password",
        text: `Use this single-use link within 15 minutes to set a new password: ${fullUrl}`,
        html: `<p>Use this single-use link within 15 minutes to set a new password:</p><p><a href="${fullUrl}">${fullUrl}</a></p>`,
        actionPath: resetPath,
      });
      const isLoopback =
        req.nextUrl.hostname === "localhost" || req.nextUrl.hostname === "127.0.0.1";
      if (isLoopback && mail.delivered === "dev_local") {
        devResetPath = resetPath;
      }
    }

    return NextResponse.json({ ok: true, devResetPath }, { status: 202 });
  } catch (err) {
    return handleApiError(err);
  }
}
