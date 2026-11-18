"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";

export default function NameCompanyPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    const name = String(new FormData(event.currentTarget).get("companyName") ?? "").trim();
    try {
      const res = await fetch("/api/auth/magic-link/name-company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save company name.");
        setPending(false);
        return;
      }
      router.replace(data.redirectTo || "/dashboard");
    } catch {
      setError("Network error while creating workspace.");
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <AuthCard
          icon={Building2}
          titleId="name-company-title"
          title="Name your company"
          subtitle="Your agents, inbox channels, deals, and ledger records belong to this workspace."
          error={error ? { id: "name-company-error", text: error } : undefined}
          footer={
            <TextLink href="/login" variant="standalone">
              Switch account
            </TextLink>
          }
        >
          <form id="name-company-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="company-name"
              name="companyName"
              type="text"
              label="Company name"
              required
              autoComplete="organization"
              placeholder="For example, Harborline Studio"
            />
            <Button type="submit" variant="primary" size="lg" loading={pending}>
              Open workspace
            </Button>
          </form>
        </AuthCard>
      </main>
    </div>
  );
}
