import type { ReactNode } from "react";
import { Compass } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { ThemeToggle } from "./ThemeToggle";

type AppHeaderProps = {
  actions?: ReactNode;
  brandHref?: string;
};

const SKIP_LINK_CLASSES = [
  "sr-only",
  "focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20",
  "focus:bg-surface focus:px-4 focus:py-2 focus:rounded-md focus:shadow-ring focus:text-text",
].join(" ");

export function AppHeader({ actions, brandHref = "/" }: AppHeaderProps) {
  return (
    <header className="relative flex h-16 w-full shrink-0 items-center justify-between px-4 md:px-10">
      <a href="#main" className={SKIP_LINK_CLASSES}>
        Skip to content
      </a>
      <a
        href={brandHref}
        aria-label={BRAND.name}
        className="inline-flex items-center gap-2 rounded-sm text-lg font-semibold text-text focus-ring"
      >
        <Compass size={20} className="text-accent" aria-hidden="true" />
        <span>{BRAND.name}</span>
      </a>
      <div className="flex items-center gap-2">{actions ?? <ThemeToggle />}</div>
    </header>
  );
}
