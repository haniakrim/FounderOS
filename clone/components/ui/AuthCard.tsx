import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle } from "lucide-react";

type AuthCardProps = {
  icon: LucideIcon;
  title: string;
  titleId: string;
  subtitle?: string;
  error?: { id: string; text: string };
  divider?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

export function AuthCard({
  icon: Icon,
  title,
  titleId,
  subtitle,
  error,
  divider,
  footer,
  children,
}: AuthCardProps) {
  return (
    <section aria-labelledby={titleId} className="w-full max-w-[var(--layout-card-w)]">
      <div className="rounded-none bg-transparent p-6 sm:rounded-lg sm:bg-surface sm:shadow-card sm:p-10">
        <div className="flex flex-col gap-6">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-pill bg-[var(--color-surface-2)] text-accent"
            aria-hidden="true"
          >
            <Icon size={24} strokeWidth={1.75} />
          </div>
          <div className="flex flex-col gap-1">
            <h1 id={titleId} className="text-xl font-semibold text-text">
              {title}
            </h1>
            {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
          </div>
          {children}
          {error && (
            <p
              id={error.id}
              role="alert"
              className="flex items-start gap-2 text-sm text-danger"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error.text}</span>
            </p>
          )}
          {divider}
          {footer && <div className="text-center text-sm">{footer}</div>}
        </div>
      </div>
    </section>
  );
}
