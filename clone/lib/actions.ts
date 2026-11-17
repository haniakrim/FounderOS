"use server";

import { revalidatePath } from "next/cache";
import { startRun } from "./data";

export async function startRunAction(formData: FormData): Promise<void> {
  const agentId = String(formData.get("agentId") ?? "");
  if (agentId) {
    startRun(agentId);
  }
  revalidatePath("/dashboard");
}
