"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MailPlus } from "lucide-react";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Divider";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { signIn } from "@/lib/data";

const SUBMIT_MIN_MS = 600;

export default function SignupPage() {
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
      router.replace("/name-company?fresh=1");
    } catch {
      setError("The link could not be queued. Check the address and try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <AuthCard
          icon={MailPlus}
          titleId="signup-title"
          title="Get a sign-in link"
          subtitle="One email, one click, and your workspace is ready. No password yet."
          error={
            error
              ? {
                  id: "signup-error",
                  text: error,
                }
              : undefined
          }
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
          <form id="signup-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="signup-email"
              name="email"
              type="email"
              label="Email"
              required
              autoComplete="email"
              placeholder="you@yourcompany.com"
            />
            <Button type="submit" variant="primary" size="lg" loading={pending}>
              Send the link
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
