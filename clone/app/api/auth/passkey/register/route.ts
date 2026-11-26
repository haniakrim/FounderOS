import { NextResponse, type NextRequest } from "next/server";
import {
  readRequestSession,
  handleApiError,
  enforceRateLimit,
  parseBody,
} from "@/lib/api-helpers";
import { z } from "zod";
import {
  verifyRegistrationFor,
  upsertPasskeyIdentity,
  takeChallenge,
  bytesToBase64url,
} from "@/lib/passkey";

const RegisterInput = z.object({
  response: z.unknown(),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:passkey-register", 10, 60);
  if (limited) return limited;
  try {
    const session = readRequestSession(req);
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }
    const input = await parseBody(req, RegisterInput);
    const challenge = takeChallenge(`reg:${session.operatorId}`);
    if (!challenge) {
      return NextResponse.json(
        { error: "Start the passkey setup again." },
        { status: 400 },
      );
    }
    const reqOrigin = new URL(req.url).origin;
    const verification = await verifyRegistrationFor(
      input.response as never,
      challenge,
      reqOrigin,
    );
    const { verified, registrationInfo } = verification;
    if (!verified || !registrationInfo) {
      return NextResponse.json(
        { error: "Passkey could not be verified." },
        { status: 400 },
      );
    }
    upsertPasskeyIdentity(session.operatorId, {
      credentialId: registrationInfo.credential.id,
      publicKey: bytesToBase64url(registrationInfo.credential.publicKey),
      counter: registrationInfo.credential.counter,
      deviceType: registrationInfo.credentialDeviceType,
      backedUp: registrationInfo.credentialBackedUp,
      createdAt: Math.floor(Date.now() / 1000),
      label:
        registrationInfo.credentialDeviceType === "multiDevice"
          ? "Synced passkey"
          : "This device passkey",
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
