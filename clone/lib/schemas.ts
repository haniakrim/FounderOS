import { z } from "zod";

export const EmailSchema = z
  .string()
  .trim()
  .min(3, "Enter a valid email address.")
  .max(254, "Email address is too long.")
  .email("Enter a valid email address.")
  .transform((v) => v.toLowerCase());

export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be 128 characters or fewer.");

export const SafeNextPathSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => {
    if (!val) return undefined;
    if (!val.startsWith("/") || val.startsWith("//") || val.includes("\\")) {
      return undefined;
    }
    return val;
  });

export const PasswordLoginInput = z.object({
  email: EmailSchema,
  password: z.string().min(1, "Enter your password.").max(128),
  next: SafeNextPathSchema,
});

export const PasswordSignupInput = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  displayName: z.string().trim().max(80).optional(),
  next: SafeNextPathSchema,
});

export const MagicLinkRequestInput = z.object({
  email: EmailSchema,
  purpose: z.enum(["login", "signup", "forgot"]).default("signup"),
  next: SafeNextPathSchema,
});

export const NameCompanyInput = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters.")
    .max(80, "Company name must be 80 characters or fewer."),
});

export const PasswordResetInput = z.object({
  token: z.string().trim().min(16, "Invalid or expired reset link.").max(256),
  password: PasswordSchema,
});

export const CreateAgentInput = z.object({
  name: z.string().trim().min(1, "Agent name is required.").max(80),
  kind: z
    .enum(["assistant", "monitor", "outbound", "custom"])
    .default("assistant"),
  skills: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  instructions: z.string().trim().max(2000).default(""),
  approvalMode: z.enum(["auto", "review", "dry_run"]).default("review"),
  stepBudget: z.number().int().min(1).max(50).default(10),
});

export const StartRunInput = z.object({
  laneId: z.string().trim().max(80).optional(),
  dryRun: z.boolean().optional(),
});

export const CreateLaneInput = z.object({
  name: z.string().trim().min(1, "Lane name is required.").max(60),
  sort: z.number().int().min(0).max(999).default(0),
});

export const CreateInboxChannelInput = z.object({
  kind: z.enum(["imap", "slack", "whatsapp", "email_forward"]),
  label: z.string().trim().min(1, "Channel label is required.").max(80),
  address: z.string().trim().max(160).optional(),
});

export const CreateDealInput = z.object({
  name: z.string().trim().min(1, "Deal name is required.").max(120),
  stage: z
    .enum(["lead", "qualified", "proposal", "client", "lost"])
    .default("lead"),
  contactEmail: z.string().trim().email().max(254).optional().or(z.literal("")),
  valueCents: z.number().int().min(0).max(1_000_000_000).default(0),
  currency: z.string().trim().length(3).default("USD"),
  notes: z.string().trim().max(2000).optional(),
});

export const PatchDealInput = z.object({
  stage: z.enum(["lead", "qualified", "proposal", "client", "lost"]).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  valueCents: z.number().int().min(0).max(1_000_000_000).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const CreateTaskInput = z.object({
  title: z.string().trim().min(1, "Task title is required.").max(160),
  laneId: z.string().trim().max(80).nullable().optional(),
  status: z.enum(["todo", "doing", "in_review", "done"]).default("todo"),
  dueAt: z.number().int().positive().nullable().optional(),
});

export const PatchTaskInput = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  laneId: z.string().trim().max(80).nullable().optional(),
  status: z.enum(["todo", "doing", "in_review", "done"]).optional(),
  dueAt: z.number().int().positive().nullable().optional(),
});

export const CreateSocialAccountInput = z.object({
  platform: z.string().trim().min(1).max(40),
  handle: z.string().trim().min(1).max(80),
});

export const CreateCampaignInput = z.object({
  name: z.string().trim().min(1).max(120),
  channel: z.string().trim().min(1).max(40),
  status: z.enum(["draft", "live", "done", "paused"]).default("draft"),
});

export const CreateBrandDealInput = z.object({
  brand: z.string().trim().min(1).max(120),
  stage: z
    .enum(["outreach", "negotiating", "signed", "delivered", "paid"])
    .default("outreach"),
  valueCents: z.number().int().min(0).max(1_000_000_000).default(0),
  currency: z.string().trim().length(3).default("USD"),
});

export const CreateContentItemInput = z.object({
  kind: z.enum(["post", "script", "asset"]).default("post"),
  title: z.string().trim().min(1).max(140),
  body: z.string().trim().max(5000).default(""),
  status: z.enum(["idea", "draft", "review", "published"]).default("idea"),
  campaignId: z.string().trim().max(80).nullable().optional(),
});

export const CreateFinanceEntryInput = z.object({
  kind: z
    .enum(["charge", "payout", "refund", "fee", "manual"])
    .default("manual"),
  amountCents: z.number().int().min(-1_000_000_000).max(1_000_000_000),
  currency: z.string().trim().length(3).default("USD"),
  memo: z.string().trim().max(240).optional(),
});

export const CreateKnowledgeItemInput = z.object({
  source: z.enum(["operator", "agent", "document"]).default("operator"),
  title: z.string().trim().min(1, "Title is required.").max(140),
  body: z.string().trim().max(10_000).default(""),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).default([]),
});

export const TeamSizeValues = z.enum([
  "just_me",
  "2_5",
  "6_15",
  "16_50",
  "50_plus",
]);
export const BuildRequestStatus = z.enum([
  "new",
  "replied",
  "booked",
  "won",
  "archived",
]);

export const CreateBuildRequestInput = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: EmailSchema,
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters.")
    .max(120, "Company name must be 120 characters or fewer."),
  teamSize: TeamSizeValues,
  note: z
    .string()
    .trim()
    .max(2000, "Note must be 2000 characters or fewer.")
    .default(""),
});

export const PatchBuildRequestInput = z.object({
  status: BuildRequestStatus,
});
