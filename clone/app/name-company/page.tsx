"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { AppHeader } from "@/components/ui/AppHeader";
import { AuthCard } from "@/components/ui/AuthCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";

export default function NameCompanyPage() {
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.replace("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8">
        <AuthCard
          icon={Building2}
          titleId="name-company-title"
          title="Name your company"
          subtitle="This is the workspace your agents and inboxes live under."
          footer={
            <TextLink href="/login" variant="standalone">
              Sign in with a password instead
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
              placeholder="For example, North Star Studio"
            />
            <Button type="submit" variant="primary" size="lg">
              Open the workspace
            </Button>
          </form>
        </AuthCard>
      </main>
    </div>
  );
}
