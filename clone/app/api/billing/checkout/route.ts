import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authorize } from "@/lib/authz";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { createStripeCheckoutUrl } from "@/lib/stripe";

const CheckoutInput = z.object({
  plan: z.enum(["pro", "business"]),
  interval: z.enum(["monthly", "annual"]).default("monthly"),
});

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const decision = authorize(session, "manage_billing");
    if (!decision.ok || !session) {
      return NextResponse.json(
        { error: decision.ok ? "Unauthorized" : decision.error },
        { status: decision.ok ? 401 : decision.status }
      );
    }
    const input = await parseBody(req, CheckoutInput);
    const appUrl = process.env.APP_URL?.trim() || req.nextUrl.origin;
    const result = await createStripeCheckoutUrl({
      companyId: decision.companyId,
      operatorEmail: session.email,
      plan: input.plan,
      interval: input.interval,
      appUrl,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, configured: false }, { status: 503 });
    }
    return NextResponse.json({ url: result.url, configured: true });
  } catch (err) {
    return handleApiError(err);
  }
}
