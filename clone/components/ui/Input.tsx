"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { TextLink } from "./TextLink";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "id" | "className"> & {
  id: string;
  label: string;
  type: "text" | "email" | "password" | "number";
  required?: boolean;
  helperLink?: { href: string; label: string };
  className?: string;
};

const FIELD_CLASSES = [
  "h-10 w-full rounded-md border border-border-input",
  "bg-bg px-3 text-sm text-text",
  "placeholder:text-muted",
  "transition duration-fast ease-standard",
  "hover:border-muted focus:border-accent focus:outline-none focus:shadow-ring",
  "disabled:opacity-50",
].join(" ");

export function Input({
  id,
  label,
  type,
  required = false,
  helperLink,
  className,
  ...rest
}: InputProps) {
  const [revealed, setRevealed] = useState(false);
  const revealable = type === "password";
  const effectiveType = revealable && revealed ? "text" : type;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-text">
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </label>
        {helperLink && (
          <TextLink href={helperLink.href} variant="standalone">
            {helperLink.label}
          </TextLink>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          type={effectiveType}
          required={required}
          className={`${FIELD_CLASSES} ${revealable ? "pr-10" : ""} ${className ?? ""}`}
          {...rest}
        />
        {revealable && (
          <button
            type="button"
            aria-label={revealed ? "Hide password" : "Show password"}
            onClick={() => setRevealed((shown) => !shown)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-text focus-ring rounded-md"
          >
            {revealed ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}

export function InputError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="text-sm text-danger">
      {children}
    </p>
  );
}
