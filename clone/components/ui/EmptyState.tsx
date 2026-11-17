import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Bot } from "lucide-react";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  hint: string;
  action?: ReactNode;
};

export function EmptyState({ icon: Icon = Bot, title, hint, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <Icon size={28} strokeWidth={1.75} className="text-muted" aria-hidden="true" />
      <p className="text-base font-semibold text-text">{title}</p>
      <p className="text-sm text-muted">{hint}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
