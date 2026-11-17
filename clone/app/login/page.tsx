"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn } from "lucide-react";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Divider";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { signIn } from "@/lib/data";

// Fake session call plus a minimum spinner window so the submit state reads.
const SUBMIT_MIN_MS = 600;
const PHASE_TWO_HINT = "Google and passkey sign-in arrive in phase 2.";

export default function LoginPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    try {
      await Promise.all([signIn(email), wait(SUBMIT_MIN_MS)]);
      router.replace("/name-company");
    } catch {
      setError("That sign-in did not go through. Check your details and try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <AuthCard
          icon={LogIn}
          titleId="login-title"
          title="Sign in to CrewOS"
          subtitle="Reach your company workspace with your email and password."
          error={
            error
              ? {
                  id: "login-error",
                  text: error,
                }
              : undefined
          }
          footer={
            <>
              New here?{" "}
              <TextLink href="/signup" variant="standalone">
                Send yourself a sign-up link
              </TextLink>
            </>
          }
        >
          <form id="login-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
            <fieldset disabled={pending} className="m-0 flex flex-col gap-4 border-0 p-0">
              <div className="flex flex-col gap-2">
                <Button variant="quiet" size="md" className="w-full" disabled={pending}>
                  Continue with Google
                </Button>
                <Button variant="quiet" size="md" className="w-full" disabled={pending}>
                  <KeyRound size={18} aria-hidden="true" />
                  Sign in with a passkey
                </Button>
                <p className="text-center text-xs text-muted">{PHASE_TWO_HINT}</p>
              </div>
              <Divider label="or" />
              <Input
                id="login-email"
                name="email"
                type="email"
                label="Email"
                required
                autoComplete="email"
                placeholder="you@yourcompany.com"
              />
              <Input
                id="login-password"
                name="password"
                type="password"
                label="Password"
                required
                autoComplete="current-password"
                placeholder="8 characters or more"
                helperLink={{ href: "/login", label: "Forgot?" }}
              />
            </fieldset>
            <Button type="submit" variant="primary" size="lg" loading={pending}>
              Sign in
            </Button>
          </form>
        </AuthCard>
      </main>
    </div>
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
