import { NextResponse, type NextRequest } from "next/server";
import { authorize } from "@/lib/authz";
import {
  enforceRateLimit,
  handleApiError,
  parseBody,
  readRequestSession,
} from "@/lib/api-helpers";
import {
  createBuildRequest,
  listBuildRequests,
  type BuildRequest,
} from "@/lib/data";
import { CreateBuildRequestInput } from "@/lib/schemas";
import { sendTransactionalEmail } from "@/lib/email";
import { BRAND } from "@/lib/brand";

const DFY_BASE_URL = "/pricing#dfy-intake";

async function sendProspectConfirmation(req: BuildRequest): Promise<void> {
  try {
    await sendTransactionalEmail({
      to: req.email,
      subject: `Your ${BRAND.name} build-out request`,
      text: [
        `Hi ${req.name},`,
        `We received your build-out request for ${req.companyName}.`,
        "A Match & Co. engineer will reply from this address within one business day.",
        `Nothing has been charged. A build-out starts with a call; your plan fee only starts one month from now.`,
      ].join("\n"),
      html: [
        `<p>Hi ${req.name},</p>`,
        `<p>We received your build-out request for ${req.companyName}.</p>`,
        `<p>A ${BRAND.name} engineer will reply from this address within one business day.</p>`,
        `<p>Nothing has been charged. A build-out starts with a call; your plan fee only starts one month from now.</p>`,
      ].join(""),
      purpose: "build_request",
      actionPath: DFY_BASE_URL,
    });
  } catch {
    // Never fail the public submission because the provider is down.
  }
}

async function sendOperatorAlert(req: BuildRequest): Promise<void> {
  const operatorInbox = process.env.OPERATOR_INBOX_EMAIL?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!operatorInbox || !from) return;

  try {
    await sendTransactionalEmail({
      to: operatorInbox,
      subject: `New build request: ${req.companyName} (${req.teamSize})`,
      text: [
        `Name: ${req.name}`,
        `Email: ${req.email}`,
        `Company: ${req.companyName}`,
        `Team size: ${req.teamSize}`,
        req.note ? `Note: ${req.note}` : "Note: (none)",
      ].join("\n"),
      html: [
        `<p>Name: ${req.name}</p><p>Email: ${req.email}</p>`,
        `<p>Company: ${req.companyName}</p><p>Team size: ${req.teamSize}</p>`,
        `<p>Note: ${req.note || "(none)"}</p>`,
      ].join(""),
      purpose: "build_request",
    });
  } catch {
    // Lead is already stored; an alert outage must not 500 the POST.
  }
}

export async function POST(req: NextRequest) {
  try {
    const blocked = enforceRateLimit(req, "build_request", 5, 3600);
    if (blocked) return blocked;
    const input = await parseBody(req, CreateBuildRequestInput);
    const request = createBuildRequest(input);
    await sendProspectConfirmation(request);
    await sendOperatorAlert(request);
    return NextResponse.json(
      { id: request.id, status: request.status },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const decision = authorize(session, "manage_billing");
    if (!decision.ok || !session) {
      return NextResponse.json(
        { error: decision.ok ? "Unauthorized" : decision.error },
        { status: decision.ok ? 401 : decision.status },
      );
    }
    return NextResponse.json({ buildRequests: listBuildRequests(session) });
  } catch (err) {
    return handleApiError(err);
  }
}
