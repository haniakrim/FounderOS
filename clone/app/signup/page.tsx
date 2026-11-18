"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MailPlus } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Divider";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const deleted = searchParams.get("deleted") === "1";

  const [mode, setMode] = useState<"magic" | "password">("magic");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devVerifyPath, setDevVerifyPath] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setDevVerifyPath(null);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      if (mode === "password") {
        const res = await fetch("/api/auth/password/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as { error?: string; redirectTo?: string };
        if (!res.ok) {
          setError(data.error ?? "Could not create account.");
          setPending(false);
          return;
        }
        router.replace(data.redirectTo || "/name-company");
        return;
      }

      const res = await fetch("/api/auth/magic-link/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "signup" }),
      });
      const data = (await res.json()) as { error?: string; devVerifyPath?: string };
      if (!res.ok) {
        setError(data.error ?? "The verification link could not be sent.");
        setPending(false);
        return;
      }
      setSentTo(email);
      if (data.devVerifyPath) {
        setDevVerifyPath(data.devVerifyPath);
      }
      setPending(false);
    } catch {
      setError("Network error while starting sign-up.");
      setPending(false);
    }
  }

  return (
    <AuthCard
      icon={MailPlus}
      titleId="signup-title"
      title={`Start your ${BRAND.name} workspace`}
      subtitle="Verify your email first, then name your company workspace on the next step."
      error={error ? { id: "signup-error", text: error } : undefined}
      divider={<Divider />}
      footer={
        <>
          Already have a workspace?{" "}
          <TextLink href="/login" variant="standalone">
            Sign in instead
          </TextLink>
        </>
      }
    >
      {deleted && (
        <p role="status" className="rounded-md border border-border bg-bg p-3 text-sm text-muted">
          Your previous account and workspace records were permanently deleted.
        </p>
      )}

      {sentTo ? (
        <div role="status" className="flex flex-col gap-3 rounded-md border border-border bg-bg p-4 text-sm text-text">
          <p>
            We queued a 15-minute verification link for <strong>{sentTo}</strong>. Open it to name your company.
          </p>
          {devVerifyPath && (
            <p>
              <TextLink href={devVerifyPath} variant="standalone">
                Continue with local verification link
              </TextLink>
            </p>
          )}
        </div>
      ) : (
        <form id="signup-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            id="signup-email"
            name="email"
            type="email"
            label="Work email"
            required
            autoComplete="email"
            placeholder="you@yourcompany.com"
          />
          {mode === "password" && (
            <Input
              id="signup-password"
              name="password"
              type="password"
              label="Choose a password"
              required
              autoComplete="new-password"
              placeholder="8 characters or more"
            />
          )}
          <Button type="submit" variant="primary" size="lg" loading={pending}>
            {mode === "magic" ? "Email me a verification link" : "Create account"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setMode((prev) => (prev === "magic" ? "password" : "magic"));
              setError(null);
            }}
            className="self-center rounded-sm text-sm text-accent underline underline-offset-4 focus-ring"
          >
            {mode === "magic"
              ? "Set a password right away instead"
              : "Use a passwordless email link instead"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader brandHref="/welcome" />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <Suspense fallback={<div className="text-sm text-muted">Loading sign-up...</div>}>
          <SignupContent />
        </Suspense>
      </main>
      <footer className="py-6 text-center text-xs text-muted">
        {BRAND.name} · {BRAND.tagline}
      </footer>
    </div>
  );
}
