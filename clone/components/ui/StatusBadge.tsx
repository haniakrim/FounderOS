export type StatusVariant = "pending" | "running" | "error" | "neutral";

const ROLE_CLASSES: Record<StatusVariant, string> = {
  pending: "text-muted border-border",
  running: "text-success border-success",
  error: "text-danger border-danger",
  neutral: "text-muted border-border",
};

const ROLE_DOT: Record<StatusVariant, string> = {
  pending: "bg-muted",
  running: "bg-success",
  error: "bg-danger",
  neutral: "bg-muted",
};

type StatusBadgeProps = {
  variant: StatusVariant;
  label: string;
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-pill border px-2 text-xs font-medium ${ROLE_CLASSES[variant]}`}
    >
      <span aria-hidden="true" className={`h-1 w-1 rounded-pill ${ROLE_DOT[variant]}`} />
      {label}
    </span>
  );
}
