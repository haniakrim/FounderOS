// FounderOS clone — Tailwind v3 theme mapping for the design tokens.
// Values come from the CSS custom properties in replica/design/tokens.css,
// so one theme swap (data-theme="light") retints every utility.
// Note: with var() colours, Tailwind's alpha modifier (bg-accent/50) does not
// resolve — use the tokens' paired values or color-mix() instead.
// Copy the `theme.extend` object into tailwind.config.js (or import this).

/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        bg: "var(--color-bg)",
        surface: "var(--color-surface)",
        border: "var(--color-border)",
        "border-input": "var(--color-border-input)",
        text: "var(--color-text)",
        muted: "var(--color-text-muted)",
        accent: "var(--color-accent)",
        "on-accent": "var(--color-on-accent)",
        danger: "var(--color-danger)",
        success: "var(--color-success)",
        warning: "var(--color-warning)",
      },
      fontFamily: {
        sans: "var(--font-sans)",
        mono: "var(--font-mono)",
      },
      fontSize: {
        xs: ["var(--text-xs-size)", "var(--text-xs-line)"],
        sm: ["var(--text-sm-size)", "var(--text-sm-line)"],
        base: ["var(--text-base-size)", "var(--text-base-line)"],
        lg: ["var(--text-lg-size)", "var(--text-lg-line)"],
        xl: ["var(--text-xl-size)", "var(--text-xl-line)"],
        display: ["var(--text-display-size)", "var(--text-display-line)"],
      },
      spacing: {
        1: "var(--space-1)", 2: "var(--space-2)", 3: "var(--space-3)",
        4: "var(--space-4)", 5: "var(--space-5)", 6: "var(--space-6)",
        8: "var(--space-8)", 10: "var(--space-10)", 12: "var(--space-12)",
        16: "var(--space-16)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        pill: "var(--radius-pill)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        pop: "var(--shadow-pop)",
        ring: "var(--focus-ring)",
      },
      transitionDuration: {
        fast: "var(--motion-fast)",
        base: "var(--motion-base)",
      },
      transitionTimingFunction: {
        standard: "var(--motion-ease)",
      },
    },
  },
};
