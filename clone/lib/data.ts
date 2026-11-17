// Fake data layer for the vertical slice. Signatures match the architecture
// route table so the real SQLite layer (lib/db.ts) swaps in without screen changes.

export interface Company {
  id: string;
  name: string;
}

export interface Operator {
  id: string;
  email: string;
}

export type AgentStatus = "idle" | "running";

export interface Agent {
  id: string;
  name: string;
  skills: readonly string[];
  status: AgentStatus;
}

export type RunStatus = "queued" | "running" | "succeeded" | "failed";

export interface Run {
  id: string;
  agentId: string;
  status: RunStatus;
  startedAt: number;
}

export type RunEventKind = "message" | "tool_call" | "decision" | "finish";

export interface RunEvent {
  id: string;
  runId: string;
  kind: RunEventKind;
  text: string;
  at: number;
}

export interface Session {
  operator: Operator;
  company: Company;
}

const COMPANY: Company = { id: "company-1", name: "North Star Studio" };

const AGENTS = [
  {
    id: "agent-outreach",
    name: "Outreach",
    skills: ["Cold email", "Follow-up drafts", "CRM notes"],
  },
  {
    id: "agent-inbox",
    name: "Inbox triage",
    skills: ["Email sorting", "Labels", "Snoozes"],
  },
  {
    id: "agent-deals",
    name: "Deal follow-up",
    skills: ["Pipeline checks", "Reminders", "Handoff notes"],
  },
] as const;

const SEED_RUNS = [
  {
    id: "run-inbox-finished",
    agentId: "agent-inbox",
    status: "succeeded" as const,
    startedAt: 1768718400,
  },
  {
    id: "run-outreach-queued",
    agentId: "agent-outreach",
    status: "queued" as const,
    startedAt: 1768712400,
  },
] as const;

const SEED_EVENTS = [
  {
    id: "event-1",
    runId: "run-inbox-finished",
    kind: "message" as const,
    text: "Sent two follow-ups to warm leads and flagged the reply that asked for pricing.",
    at: 1768718410,
  },
  {
    id: "event-2",
    runId: "run-inbox-finished",
    kind: "tool_call" as const,
    text: "Pulled the unread list and grouped the last day of mail by sender.",
    at: 1768718425,
  },
  {
    id: "event-3",
    runId: "run-inbox-finished",
    kind: "decision" as const,
    text: "Kept billing threads out of snooze so they stay on the operator's list.",
    at: 1768718438,
  },
  {
    id: "event-4",
    runId: "run-inbox-finished",
    kind: "finish" as const,
    text: "Triage done: 38 messages sorted, 3 need a human.",
    at: 1768718460,
  },
] as const;

let runs: Run[] = [...SEED_RUNS];
let runEvents: RunEvent[] = [...SEED_EVENTS];
let runSeq = SEED_RUNS.length;

function isActive(run: Run): boolean {
  return run.status === "queued" || run.status === "running";
}

function latestEventAt(): number {
  return runs.reduce((max, run) => Math.max(max, run.startedAt), 0);
}

export function listAgents(): Agent[] {
  return AGENTS.map((agent) => ({
    id: agent.id,
    name: agent.name,
    skills: agent.skills,
    status: runs.some((run) => run.agentId === agent.id && isActive(run))
      ? "running"
      : "idle",
  }));
}

export function startRun(agentId: string): Run | null {
  const active = runs.find((run) => run.agentId === agentId && isActive(run));
  if (active) {
    return active;
  }
  runSeq += 1;
  const run: Run = {
    id: `run-${runSeq}`,
    agentId,
    status: "queued",
    startedAt: latestEventAt() + 60,
  };
  runs = [...runs, run];
  return run;
}

export function getLatestRun(agentId: string): Run | null {
  const forAgent = runs.filter((run) => run.agentId === agentId);
  if (forAgent.length === 0) {
    return null;
  }
  return forAgent.reduce((latest, run) => (run.startedAt > latest.startedAt ? run : latest));
}

export function listRunEvents(runId: string): RunEvent[] {
  return runEvents
    .filter((event) => event.runId === runId)
    .sort((a, b) => a.at - b.at);
}

export function latestRunOverall(): Run | null {
  if (runs.length === 0) {
    return null;
  }
  return runs.reduce((latest, run) => (run.startedAt > latest.startedAt ? run : latest));
}

export async function signIn(email: string): Promise<Session> {
  return {
    operator: { id: "operator-1", email: email.trim() || "founder@northstar.example" },
    company: { ...COMPANY },
  };
}
