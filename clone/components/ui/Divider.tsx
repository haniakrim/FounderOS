type DividerProps = {
  label?: string;
};

export function Divider({ label }: DividerProps) {
  if (!label) {
    return <div role="presentation" className="h-px w-full bg-border" />;
  }
  return (
    <div role="separator" aria-label={label} className="flex items-center gap-3">
      <div className="h-px flex-1 bg-border" />
      <span className="text-xs text-muted">{label}</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}
