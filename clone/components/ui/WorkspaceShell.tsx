import type { ReactNode } from "react";
import {
  Activity,
  BookOpen,
  Bot,
  Briefcase,
  CheckSquare,
  Compass,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Map,
  Plug,
  Repeat,
  Settings,
  Share2,
  ShieldAlert,
  UserRoundCheck,
  Users,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { signOutAction } from "@/lib/actions";
import type { SessionInfo } from "@/lib/auth";
import { Button } from "./Button";
import { QuickCaptureModal } from "./QuickCaptureModal";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Company now", icon: LayoutDashboard },
  { href: "/agents", label: "Agents & Runs", icon: Bot },
  { href: "/approvals", label: "Approvals & Caps", icon: ShieldAlert },
  { href: "/workflows", label: "Workflows", icon: Repeat },
  { href: "/people", label: "People", icon: Users },
  { href: "/timeline", label: "Timeline & Audit", icon: Activity },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/deals", label: "Client Funnel", icon: Briefcase },
  { href: "/tasks", label: "Task Board", icon: CheckSquare },
  { href: "/knowledge", label: "Knowledge Base", icon: BookOpen },
  { href: "/finance", label: "Spend & Billing", icon: CreditCard },
  { href: "/leads", label: "Build Requests", icon: UserRoundCheck },
  { href: "/social", label: "Growth & Studio", icon: Share2 },
  { href: "/integrations", label: "Integrations", icon: Plug },
  { href: "/roadmap", label: "Roadmap", icon: Map },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function WorkspaceShell({
  session,
  currentPath,
  title,
  subtitle,
  actions,
  children,
}: {
  session: SessionInfo;
  currentPath: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text lg:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-text focus:shadow-ring"
      >
        Skip to content
      </a>

      <aside
        aria-label="Workspace navigation"
        className="w-full shrink-0 border-b border-border bg-surface lg:w-[260px] lg:border-b-0 lg:border-r"
      >
        <div className="flex h-16 items-center justify-between px-4 lg:px-6">
          <a
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-sm text-base font-semibold text-text focus-ring"
          >
            <Compass size={18} className="text-accent" aria-hidden="true" />
            <span>{session.companyName || BRAND.name}</span>
          </a>
          <span className="rounded-pill border border-border bg-bg px-2 py-0.5 text-xs font-medium uppercase text-muted">
            {session.companyPlan || "free"}
          </span>
        </div>

        <nav
          aria-label="Primary"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-4 lg:pb-6"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPath === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition duration-fast ease-standard focus-ring ${
                  active
                    ? "border border-border bg-bg text-accent"
                    : "text-muted hover:bg-bg hover:text-text"
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-border px-4 md:px-10">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted">{session.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <QuickCaptureModal />
            <ThemeToggle />
            <form action={signOutAction}>
              <Button type="submit" variant="ghost" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 md:px-10">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-xl font-semibold text-text">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
