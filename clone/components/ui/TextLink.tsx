import type { ReactNode } from "react";

type TextLinkVariant = "inline" | "standalone";

type TextLinkProps = {
  href: string;
  children: ReactNode;
  variant?: TextLinkVariant;
  className?: string;
};

const BASE_CLASSES =
  "text-sm text-accent underline underline-offset-3 hover:decoration-2 hover:brightness-110 focus-ring rounded-sm transition duration-fast ease-standard";

const VARIANT_CLASSES: Record<TextLinkVariant, string> = {
  inline: "font-normal",
  standalone: "font-medium",
};

export function TextLink({ href, children, variant = "inline", className }: TextLinkProps) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${className ?? ""}`}
      {...(external ? { target: "_blank", rel: "noreferrer" } : undefined)}
    >
      {children}
    </a>
  );
}
