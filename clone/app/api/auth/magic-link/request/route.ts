import { NextResponse, type NextRequest } from "next/server";
import { issueMagicLink } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";
import { enforceRateLimit, handleApiError, parseBody } from "@/lib/api-helpers";
import { checkRateLimit } from "@/lib/rate-limit";
import { MagicLinkRequestInput } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:magic-link", 8, 60);
  if (limited) return limited;

  try {
    const input = await parseBody(req, MagicLinkRequestInput);
    const emailLimit = checkRateLimit(`magic-email:${input.email}`, 5, 300);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many link requests for this address. Wait a few minutes." },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfterSeconds) } }
      );
    }

    const issued = issueMagicLink(input.email, input.purpose, input.next);
    const appUrl = process.env.APP_URL?.trim() || req.nextUrl.origin;
    const verifyPath = `/api/auth/magic-link/verify?token=${encodeURIComponent(issued.rawToken)}`;
    const fullUrl = `${appUrl}${verifyPath}`;

    const mail = await sendTransactionalEmail({
      to: input.email,
      purpose: "magic_link",
      subject: "Your single-use sign-in link",
      text: `Open this link within 15 minutes to enter your workspace: ${fullUrl}`,
      html: `<p>Open this single-use link within 15 minutes to enter your workspace:</p><p><a href="${fullUrl}">${fullUrl}</a></p>`,
      actionPath: verifyPath,
    });

    const isLoopback =
      req.nextUrl.hostname === "localhost" || req.nextUrl.hostname === "127.0.0.1";

    return NextResponse.json(
      {
        ok: true,
        delivery: mail.delivered,
        // Only expose local verification path on loopback when Resend is unconfigured
        devVerifyPath: isLoopback && mail.delivered === "dev_local" ? verifyPath : undefined,
      },
      { status: 202 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
