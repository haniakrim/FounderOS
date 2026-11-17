"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Splash } from "@/components/ui/Splash";

// Session-check stand-in: hold the boot screen, then hand off to /login.
const SESSION_CHECK_MS = 2200;

export default function BootPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/login");
    }, SESSION_CHECK_MS);
    return () => clearTimeout(timer);
  }, [router]);

  return <Splash />;
}
