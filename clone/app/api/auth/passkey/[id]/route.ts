import { NextResponse, type NextRequest } from "next/server";
import {
  readRequestSession,
  handleApiError,
  enforceRateLimit,
} from "@/lib/api-helpers";
import {
  credentialDeleteRules,
  listPasskeys,
  removePasskeyIdentity,
} from "@/lib/passkey";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const limited = enforceRateLimit(req, "auth:passkey-delete", 10, 60);
  if (limited) return limited;
  try {
    const session = readRequestSession(req);
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { error: "Passkey id is required." },
        { status: 400 },
      );
    }
    const passkeys = listPasskeys(session.operatorId);
    const target = passkeys.find((p) => p.id === id);
    if (!target) {
      return NextResponse.json(
        { error: "Passkey not found." },
        { status: 404 },
      );
    }
    const rules = credentialDeleteRules(session.operatorId, id);
    if (!rules.hasOtherPasskey && !rules.hasPassword) {
      return NextResponse.json(
        {
          error:
            "Keep at least one way in: add a password or another passkey first.",
        },
        { status: 403 },
      );
    }
    removePasskeyIdentity(session.operatorId, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
