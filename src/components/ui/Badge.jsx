const TONE_CLASSES = {
  brand: "bg-brand-50 text-brand-700",
  rose: "bg-accent-rose/10 text-accent-rose",
  amber: "bg-accent-amber/15 text-accent-amber",
  coral: "bg-accent-coral/10 text-accent-coral",
  muted: "bg-surface-muted text-ink-800/60",
};

export default function Badge({ children, tone = "muted" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        TONE_CLASSES[tone] ?? TONE_CLASSES.muted
      }`}
    >
      {children}
    </span>
  );
}
