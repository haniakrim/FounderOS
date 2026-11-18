"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    try {
      const res = await fetch("/api/auth/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not reset password.");
        setPending(false);
        return;
      }
      router.replace(data.redirectTo || "/dashboard");
    } catch {
      setError("Network error while resetting password.");
      setPending(false);
    }
  }

  return (
    <AuthCard
      icon={KeyRound}
      titleId="reset-title"
      title="Choose a new password"
      subtitle="Saving a new password signs out any older sessions on other devices."
      error={error ? { id: "reset-error", text: error } : undefined}
      footer={
        <TextLink href="/login" variant="standalone">
          Back to sign in
        </TextLink>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="reset-password"
          name="password"
          type="password"
          label="New password"
          required
          autoComplete="new-password"
          placeholder="8 characters or more"
        />
        <Button type="submit" variant="primary" size="lg" loading={pending}>
          Save new password
        </Button>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader brandHref="/welcome" />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <Suspense fallback={<div className="text-sm text-muted">Loading...</div>}>
          <ResetForm />
        </Suspense>
      </main>
    </div>
  );
}
