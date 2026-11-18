"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Splash } from "@/components/ui/Splash";

export default function BootPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const res = await fetch("/api/auth/session", { credentials: "same-origin" });
        if (!active) return;
        if (!res.ok) {
          router.replace("/login");
          return;
        }
        const data = (await res.json()) as {
          authenticated?: boolean;
          company?: { id: string } | null;
        };
        if (data.authenticated && data.company?.id) {
          router.replace("/dashboard");
        } else if (data.authenticated) {
          router.replace("/name-company");
        } else {
          router.replace("/login");
        }
      } catch {
        if (active) router.replace("/login");
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main id="main">
      <Splash label="Checking your session" />
    </main>
  );
}
