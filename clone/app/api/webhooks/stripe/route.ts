import { NextResponse, type NextRequest } from "next/server";
import { handleStripeWebhookEvent } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sigHeader = req.headers.get("stripe-signature");
  const result = handleStripeWebhookEvent(rawBody, sigHeader);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ received: true, duplicate: result.duplicate });
}
