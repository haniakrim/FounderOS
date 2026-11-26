"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, LogIn, Mail } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Divider";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Google sign-in is not configured on this server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local, or sign in with email below.",
  invalid_link: "That sign-in link was incomplete. Request a fresh link below.",
  expired_link: "That sign-in link expired or was already used. Request a new one.",
  oauth_state_invalid: "The sign-in state expired. Please start Google sign-in again.",
};

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "";
  const urlErrorKey = searchParams.get("error") ?? "";

  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(
    urlErrorKey ? ERROR_MESSAGES[urlErrorKey] ?? "Sign-in could not be completed." : null
  );
  const [magicSentLink, setMagicSentLink] = useState<string | null>(null);
  const [magicNotice, setMagicNotice] = useState<string | null>(null);
  const [passkeyEmail, setPasskeyEmail] = useState("");
  const [passkeyStep, setPasskeyStep] = useState(false);
  const [passkeyPending, setPasskeyPending] = useState(false);



  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setMagicNotice(null);
    setMagicSentLink(null);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      if (mode === "magic") {
        const res = await fetch("/api/auth/magic-link/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            purpose: "login",
            next: nextParam || undefined,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          devVerifyPath?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Could not send a sign-in link.");
          setPending(false);
          return;
        }
        setMagicNotice("Check your inbox for a 15-minute single-use sign-in link.");
        if (data.devVerifyPath) {
          setMagicSentLink(data.devVerifyPath);
        }
        setPending(false);
        return;
      }

      const res = await fetch("/api/auth/password/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          next: nextParam || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        redirectTo?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Check your email and password and try again.");
        setPending(false);
        return;
      }
      router.replace(data.redirectTo || "/dashboard");
    } catch {
      setError("Network error while signing in. Please try again.");
      setPending(false);
    }
  }

  async function continuePasskey() {
    if (!passkeyEmail.trim()) {
      setError("Enter the email for the passkey sign-in.");
      return;
    }
    setPasskeyPending(true);
    setError(null);
    try {
      const optsRes = await fetch("/api/auth/passkey/login-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: passkeyEmail.trim() }),
      });
      const optsData = (await optsRes.json()) as { error?: string };
      if (!optsRes.ok) {
        setError(optsData.error ?? "No passkey found for this email.");
        setPasskeyPending(false);
        return;
      }
      const { startAuthentication, browserSupportsWebAuthn } = await import(
        "@simplewebauthn/browser"
      );
      if (!browserSupportsWebAuthn()) {
        setError("This browser does not support passkeys.");
        setPasskeyPending(false);
        return;
      }
      const assertion = await startAuthentication({ optionsJSON: optsData as never });
      const loginRes = await fetch("/api/auth/passkey/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: passkeyEmail.trim(), response: assertion }),
      });
      const loginData = (await loginRes.json()) as { error?: string; redirectTo?: string };
      if (!loginRes.ok) {
        setError(loginData.error ?? "Passkey sign-in failed. Try again.");
        setPasskeyPending(false);
        return;
      }
      router.replace(loginData.redirectTo || "/dashboard");
    } catch {
      setError("Passkey sign-in was cancelled or could not start.");
      setPasskeyPending(false);
    }
  }

  const googleHref = nextParam
    ? `/api/auth/google/start?next=${encodeURIComponent(nextParam)}`
    : "/api/auth/google/start";

  return (
    <AuthCard
      icon={LogIn}
      titleId="login-title"
      title={`Sign in to ${BRAND.name}`}
      subtitle="Open your company workspace with your password or a single-use email link."
      error={error ? { id: "login-error", text: error } : undefined}
      footer={
        <div className="flex flex-col gap-2">
          <div>
            New to {BRAND.name}?{" "}
            <TextLink href="/signup" variant="standalone">
              Create your workspace
            </TextLink>
          </div>
          <div className="text-xs text-muted">
            <TextLink href="/welcome" variant="inline">
              Product tour
            </TextLink>{" "}
            ·{" "}
            <TextLink href="/pricing" variant="inline">
              Pricing
            </TextLink>{" "}
            ·{" "}
            <TextLink href="/privacy" variant="inline">
              Privacy
            </TextLink>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-2">
        <a
          href={googleHref}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-text hover:border-border-input focus-ring transition duration-fast ease-standard"
        >
          Continue with Google
        </a>
        <Button
          type="button"
          variant="quiet"
          size="md"
          className="w-full"
          disabled={pending}
          onClick={() => { setPasskeyStep((v) => !v); setError(null); }}
        >
          <KeyRound size={18} aria-hidden="true" />
          Sign in with a passkey
        </Button>
        {passkeyStep && (
          <div className="flex flex-col gap-2">
            <Input
              id="passkey-email"
              name="passkeyEmail"
              type="email"
              label="Email"
              autoComplete="email webauthn"
              value={passkeyEmail}
              onChange={(e) => setPasskeyEmail(e.target.value)}
            />
            <Button
              type="button"
              variant="primary"
              size="md"
              className="w-full"
              disabled={passkeyPending}
              loading={passkeyPending}
              onClick={continuePasskey}
            >
              Continue with passkey
            </Button>
          </div>
        )}
      </div>

      <Divider label="or" />

      <form id="login-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <fieldset disabled={pending} className="m-0 flex flex-col gap-4 border-0 p-0">
          <Input
            id="login-email"
            name="email"
            type="email"
            label="Email"
            required
            autoComplete="email"
            placeholder="you@yourcompany.com"
          />
          {mode === "password" && (
            <Input
              id="login-password"
              name="password"
              type="password"
              label="Password"
              required
              autoComplete="current-password"
              placeholder="8 characters or more"
              helperLink={{ href: "/forgot-password", label: "Forgot password?" }}
            />
          )}
        </fieldset>

        {magicNotice && (
          <div role="status" className="rounded-md border border-border bg-bg p-3 text-sm text-text">
            <p>{magicNotice}</p>
            {magicSentLink && (
              <p className="mt-2">
                <TextLink href={magicSentLink} variant="standalone">
                  Open local verification link
                </TextLink>
              </p>
            )}
          </div>
        )}

        <Button type="submit" variant="primary" size="lg" loading={pending}>
          {mode === "password" ? "Sign in" : "Email me a sign-in link"}
        </Button>

        <button
          type="button"
          onClick={() => {
            setMode((prev) => (prev === "password" ? "magic" : "password"));
            setError(null);
            setMagicNotice(null);
          }}
          className="inline-flex items-center justify-center gap-1.5 self-center rounded-sm text-sm text-accent underline underline-offset-4 focus-ring"
        >
          <Mail size={15} aria-hidden="true" />
          <span>
            {mode === "password"
              ? "Prefer a single-use email link?"
              : "Sign in with a password instead"}
          </span>
        </button>
      </form>
    </AuthCard>
  );
}

function SessionGate() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (alive && res.ok) {
          router.replace("/dashboard");
          return;
        }
      } catch {
        // network down: fall through to the form
      }
      if (alive) setChecking(false);
    })();
    return () => {
      alive = false;
    };
  }, [router]);
  if (checking) {
    return (
      <p className="text-sm text-muted" role="status">
        Checking your session…
      </p>
    );
  }
  return <LoginFormContent />;
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader brandHref="/welcome" />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <Suspense fallback={<div className="text-sm text-muted">Loading sign-in...</div>}>
          <LoginFormContent />
        </Suspense>
      </main>
      <footer className="py-6 text-center text-xs text-muted">
        {BRAND.name} · {BRAND.tagline}
      </footer>
    </div>
  );
}
