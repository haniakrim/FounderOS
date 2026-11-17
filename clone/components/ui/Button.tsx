import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type ButtonVariant = "primary" | "quiet" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: ReactNode;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-105",
  quiet: "bg-surface text-text border border-border hover:border-border-input",
  ghost: "text-text-muted hover:text-text",
  danger: "bg-danger text-on-accent hover:brightness-105",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3",
  md: "h-10 px-4",
  lg: "h-12 w-full px-4",
};

const BASE_CLASSES = [
  "inline-flex items-center justify-center gap-2 rounded-pill",
  "text-sm font-semibold",
  "transition duration-fast ease-standard",
  "active:translate-y-px",
  "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100",
  "focus-ring",
].join(" ");

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const label = loading ? (
    <>
      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      <span className="sr-only">{children}</span>
    </>
  ) : (
    children
  );

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        className ?? ""
      }`}
      {...(loading ? { "aria-busy": true as const } : undefined)}
      {...rest}
    >
      {label}
    </button>
  );
}
