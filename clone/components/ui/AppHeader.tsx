import type { ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";

type AppHeaderProps = {
  actions?: ReactNode;
};

const SKIP_LINK_CLASSES = [
  "sr-only",
  "focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10",
  "focus:bg-surface focus:px-4 focus:py-2 focus:rounded-md focus:shadow-ring focus:text-text",
].join(" ");

export function AppHeader({ actions }: AppHeaderProps) {
  return (
    <header className="relative flex h-16 w-full shrink-0 items-center justify-between px-4 md:px-10">
      <a href="#main" className={SKIP_LINK_CLASSES}>
        Skip to content
      </a>
      <a href="/" aria-label="CrewOS" className="text-lg font-semibold text-text focus-ring rounded-sm">
        CrewOS
      </a>
      <div className="flex items-center gap-2">{actions ?? <ThemeToggle />}</div>
    </header>
  );
}
