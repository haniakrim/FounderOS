"use client";

import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";

export default function ForgotPasswordPage() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [devResetPath, setDevResetPath] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    try {
      const res = await fetch("/api/auth/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { error?: string; devResetPath?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not send password reset email.");
        setPending(false);
        return;
      }
      setSent(true);
      if (data.devResetPath) setDevResetPath(data.devResetPath);
      setPending(false);
    } catch {
      setError("Network error while requesting reset link.");
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader brandHref="/welcome" />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <AuthCard
          icon={KeyRound}
          titleId="forgot-title"
          title="Reset your password"
          subtitle="Enter your workspace email and we will send a 15-minute reset link."
          error={error ? { id: "forgot-error", text: error } : undefined}
          footer={
            <TextLink href="/login" variant="standalone">
              Back to sign in
            </TextLink>
          }
        >
          {sent ? (
            <div role="status" className="flex flex-col gap-2 rounded-md border border-border bg-bg p-4 text-sm text-text">
              <p>If an account matches that address, a single-use reset link is on its way.</p>
              {devResetPath && (
                <p>
                  <TextLink href={devResetPath} variant="standalone">
                    Open local reset link
                  </TextLink>
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                id="forgot-email"
                name="email"
                type="email"
                label="Email"
                required
                autoComplete="email"
                placeholder="you@yourcompany.com"
              />
              <Button type="submit" variant="primary" size="lg" loading={pending}>
                Send reset link
              </Button>
            </form>
          )}
        </AuthCard>
      </main>
    </div>
  );
}
