import { Compass } from "lucide-react";
import { BRAND } from "@/lib/brand";

export function Splash({ label = "Checking your session" }: { label?: string }) {
  return (
    <div
      aria-busy="true"
      role="status"
      aria-label={label}
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg"
    >
      <div className="inline-flex items-center gap-2 text-lg font-semibold text-text">
        <Compass size={22} className="text-accent" aria-hidden="true" />
        <span>{BRAND.name}</span>
      </div>
      <div
        role="presentation"
        className="h-0.5 w-[var(--splash-bar-w)] animate-pulse rounded-pill bg-accent"
      />
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
