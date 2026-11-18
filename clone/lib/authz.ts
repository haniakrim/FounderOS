export type OperatorRole = "owner" | "admin" | "member";

export type AuthAction =
  | "read"
  | "write"
  | "manage_agents"
  | "manage_integrations"
  | "manage_billing"
  | "delete_account";

export interface AuthPrincipal {
  operatorId: string;
  email: string;
  role: OperatorRole;
  companyId: string | null;
}

export type AuthzDecision =
  | { ok: true; companyId: string }
  | { ok: false; status: 401 | 403 | 404; error: string };

const ROLE_WEIGHT: Record<OperatorRole, number> = {
  member: 1,
  admin: 2,
  owner: 3,
};

const REQUIRED_ROLE: Record<AuthAction, OperatorRole> = {
  read: "member",
  write: "member",
  manage_agents: "admin",
  manage_integrations: "admin",
  manage_billing: "owner",
  delete_account: "owner",
};

/**
 * Single authorisation gate answering "can this operator perform this action on this company record?".
 * Foreign company IDs always return 404 (not 403) so resource existence is never leaked across tenants.
 */
export function authorize(
  principal: AuthPrincipal | null,
  action: AuthAction,
  resourceCompanyId?: string | null
): AuthzDecision {
  if (!principal) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  if (!principal.companyId) {
    return { ok: false, status: 403, error: "Workspace onboarding is not complete." };
  }
  if (resourceCompanyId !== undefined && resourceCompanyId !== principal.companyId) {
    return { ok: false, status: 404, error: "Resource not found." };
  }
  const needed = REQUIRED_ROLE[action];
  if (ROLE_WEIGHT[principal.role] < ROLE_WEIGHT[needed]) {
    return { ok: false, status: 403, error: "Insufficient permissions for this action." };
  }
  return { ok: true, companyId: principal.companyId };
}
