"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createCompanyForOperator,
  deleteOperatorAccount,
  readServerSession,
  revokeAllSessionsForOperator,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
} from "./auth";
import {
  approveCompanyAgentRun,
  cancelCompanyAgentRun,
  createCompanyAgent,
  createCompanyBrandDeal,
  createCompanyCampaign,
  createCompanyContentItem,
  createCompanyDeal,
  createCompanyFinanceEntry,
  createCompanyInboxChannel,
  createCompanyKnowledgeItem,
  createCompanyLane,
  createCompanySocialAccount,
  createCompanyTask,
  markCompanyMessageRead,
  startCompanyAgentRun,
  syncCompanyInbox,
  updateCompanyDeal,
  updateCompanyTask,
} from "./data";
import { cancelCompanySubscriptionOneClick } from "./stripe";

function revalidateWorkspace() {
  revalidatePath("/dashboard");
  revalidatePath("/agents");
  revalidatePath("/inbox");
  revalidatePath("/deals");
  revalidatePath("/tasks");
  revalidatePath("/knowledge");
  revalidatePath("/finance");
  revalidatePath("/social");
  revalidatePath("/integrations");
  revalidatePath("/settings");
}

export async function startRunAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const agentId = String(formData.get("agentId") ?? "").trim();
  const dryRun = formData.get("dryRun") === "1";
  if (session && agentId) {
    startCompanyAgentRun(session, agentId, { dryRun });
  }
  revalidateWorkspace();
}

export async function approveRunAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const runId = String(formData.get("runId") ?? "").trim();
  if (session && runId) {
    approveCompanyAgentRun(session, runId);
  }
  revalidateWorkspace();
}

export async function cancelRunAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const runId = String(formData.get("runId") ?? "").trim();
  if (session && runId) {
    cancelCompanyAgentRun(session, runId);
  }
  revalidateWorkspace();
}

export async function createAgentAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const name = String(formData.get("name") ?? "").trim();
  const kindRaw = String(formData.get("kind") ?? "custom");
  const kind = (
    ["assistant", "monitor", "outbound", "custom"].includes(kindRaw) ? kindRaw : "custom"
  ) as "assistant" | "monitor" | "outbound" | "custom";
  const approvalRaw = String(formData.get("approvalMode") ?? "review");
  const approvalMode = (
    ["auto", "review", "dry_run"].includes(approvalRaw) ? approvalRaw : "review"
  ) as "auto" | "review" | "dry_run";
  const skillsStr = String(formData.get("skills") ?? "");
  const skills = skillsStr
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);
  const instructions = String(formData.get("instructions") ?? "").trim();
  const stepBudget = Math.max(1, Math.min(50, Number(formData.get("stepBudget") ?? 10) || 10));

  if (session && name) {
    createCompanyAgent(session, {
      name,
      kind,
      skills: skills.length ? skills : ["Custom playbook"],
      instructions,
      approvalMode,
      stepBudget,
    });
  }
  revalidateWorkspace();
}

export async function createLaneAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const name = String(formData.get("name") ?? "").trim();
  if (session && name) {
    createCompanyLane(session, { name });
  }
  revalidateWorkspace();
}

export async function createChannelAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const label = String(formData.get("label") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const kindRaw = String(formData.get("kind") ?? "imap");
  const kind = (
    ["imap", "slack", "whatsapp", "email_forward"].includes(kindRaw) ? kindRaw : "imap"
  ) as "imap" | "slack" | "whatsapp" | "email_forward";

  if (session && label) {
    createCompanyInboxChannel(session, { kind, label, address: address || undefined });
  }
  revalidateWorkspace();
}

export async function syncInboxAction(): Promise<void> {
  const session = readServerSession();
  if (session) {
    syncCompanyInbox(session);
  }
  revalidateWorkspace();
}

export async function toggleMessageReadAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const messageId = String(formData.get("messageId") ?? "").trim();
  const nextRead = formData.get("read") === "1";
  if (session && messageId) {
    markCompanyMessageRead(session, messageId, nextRead);
  }
  revalidateWorkspace();
}

export async function createDealAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const name = String(formData.get("name") ?? "").trim();
  const contactEmail = String(formData.get("contactEmail") ?? "").trim();
  const stageRaw = String(formData.get("stage") ?? "lead");
  const stage = (
    ["lead", "qualified", "proposal", "client", "lost"].includes(stageRaw) ? stageRaw : "lead"
  ) as "lead" | "qualified" | "proposal" | "client" | "lost";
  const dollars = Number(formData.get("valueDollars") ?? 0);
  const valueCents = Number.isFinite(dollars) && dollars > 0 ? Math.round(dollars * 100) : 0;
  const notes = String(formData.get("notes") ?? "").trim();

  if (session && name) {
    createCompanyDeal(session, {
      name,
      stage,
      contactEmail: contactEmail || undefined,
      valueCents,
      notes: notes || undefined,
    });
  }
  revalidateWorkspace();
}

export async function moveDealStageAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const dealId = String(formData.get("dealId") ?? "").trim();
  const stageRaw = String(formData.get("stage") ?? "lead");
  const stage = (
    ["lead", "qualified", "proposal", "client", "lost"].includes(stageRaw) ? stageRaw : "lead"
  ) as "lead" | "qualified" | "proposal" | "client" | "lost";
  if (session && dealId) {
    updateCompanyDeal(session, dealId, { stage });
  }
  revalidateWorkspace();
}

export async function createTaskAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const title = String(formData.get("title") ?? "").trim();
  const laneId = String(formData.get("laneId") ?? "").trim() || null;
  const statusRaw = String(formData.get("status") ?? "todo");
  const status = (
    ["todo", "doing", "in_review", "done"].includes(statusRaw) ? statusRaw : "todo"
  ) as "todo" | "doing" | "in_review" | "done";

  if (session && title) {
    createCompanyTask(session, { title, laneId, status });
  }
  revalidateWorkspace();
}

export async function moveTaskStatusAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const taskId = String(formData.get("taskId") ?? "").trim();
  const statusRaw = String(formData.get("status") ?? "todo");
  const status = (
    ["todo", "doing", "in_review", "done"].includes(statusRaw) ? statusRaw : "todo"
  ) as "todo" | "doing" | "in_review" | "done";
  if (session && taskId) {
    updateCompanyTask(session, taskId, { status });
  }
  revalidateWorkspace();
}

export async function createKnowledgeAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const tagsRaw = String(formData.get("tags") ?? "");
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);

  if (session && title) {
    createCompanyKnowledgeItem(session, { title, body, tags });
  }
  revalidateWorkspace();
}

export async function createFinanceEntryAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const kindRaw = String(formData.get("kind") ?? "manual");
  const kind = (
    ["charge", "payout", "refund", "fee", "manual"].includes(kindRaw) ? kindRaw : "manual"
  ) as "charge" | "payout" | "refund" | "fee" | "manual";
  const dollars = Number(formData.get("amountDollars") ?? 0);
  const amountCents = Number.isFinite(dollars) ? Math.round(dollars * 100) : 0;
  const memo = String(formData.get("memo") ?? "").trim();

  if (session && amountCents !== 0) {
    createCompanyFinanceEntry(session, {
      kind,
      amountCents: kind === "fee" || kind === "refund" ? -Math.abs(amountCents) : amountCents,
      memo: memo || undefined,
    });
  }
  revalidateWorkspace();
}

export async function cancelSubscriptionAction(): Promise<void> {
  const session = readServerSession();
  if (session?.companyId) {
    cancelCompanySubscriptionOneClick(session.companyId);
  }
  revalidateWorkspace();
}

export async function createSocialAccountAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const platform = String(formData.get("platform") ?? "").trim();
  const handle = String(formData.get("handle") ?? "").trim();
  if (session && platform && handle) {
    createCompanySocialAccount(session, { platform, handle });
  }
  revalidateWorkspace();
}

export async function createCampaignAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const name = String(formData.get("name") ?? "").trim();
  const channel = String(formData.get("channel") ?? "").trim();
  if (session && name && channel) {
    createCompanyCampaign(session, { name, channel, status: "live" });
  }
  revalidateWorkspace();
}

export async function createBrandDealAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const brand = String(formData.get("brand") ?? "").trim();
  const dollars = Number(formData.get("valueDollars") ?? 0);
  const valueCents = Number.isFinite(dollars) && dollars > 0 ? Math.round(dollars * 100) : 0;
  if (session && brand) {
    createCompanyBrandDeal(session, { brand, valueCents });
  }
  revalidateWorkspace();
}

export async function createContentItemAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const kindRaw = String(formData.get("kind") ?? "post");
  const kind = (["post", "script", "asset"].includes(kindRaw) ? kindRaw : "post") as
    | "post"
    | "script"
    | "asset";
  if (session && title) {
    createCompanyContentItem(session, { title, body, kind, status: "draft" });
  }
  revalidateWorkspace();
}

export async function renameCompanyAction(formData: FormData): Promise<void> {
  const session = readServerSession();
  const name = String(formData.get("companyName") ?? "").trim();
  if (session && name.length >= 2) {
    const rawCookie = cookies().get(SESSION_COOKIE_NAME)?.value;
    createCompanyForOperator(session.operatorId, name, rawCookie);
  }
  revalidateWorkspace();
}

export async function signOutAction(): Promise<void> {
  const store = cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  revokeSessionByToken(raw);
  store.delete(SESSION_COOKIE_NAME);
  redirect("/login");
}

export async function signOutEverywhereAction(): Promise<void> {
  const session = readServerSession();
  if (session) {
    revokeAllSessionsForOperator(session.operatorId);
  }
  cookies().delete(SESSION_COOKIE_NAME);
  redirect("/login");
}

export async function deleteAccountAction(): Promise<void> {
  const session = readServerSession();
  if (session) {
    deleteOperatorAccount(session.operatorId);
  }
  cookies().delete(SESSION_COOKIE_NAME);
  redirect("/signup?deleted=1");
}
