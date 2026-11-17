export function Splash() {
  return (
    <div
      aria-busy="true"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg"
    >
      <span className="text-lg font-semibold text-text">CrewOS</span>
      <div
        role="presentation"
        className="h-0.5 w-[var(--splash-bar-w)] animate-pulse rounded-pill bg-accent"
      />
    </div>
  );
}
