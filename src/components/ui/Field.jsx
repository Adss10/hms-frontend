const CONTROL_CLASSES =
  "w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

export default function Field({ label, error, required, children }) {
  return (
    <label className="block">
      {label ? (
        <span className="mb-1 block text-sm font-medium text-ink-800">
          {label}
          {required ? <span className="text-accent-rose"> *</span> : null}
        </span>
      ) : null}
      {children}
      {error ? <span className="mt-1 block text-xs text-accent-rose">{error}</span> : null}
    </label>
  );
}

export function TextInput(props) {
  return <input {...props} className={`${CONTROL_CLASSES} ${props.className ?? ""}`} />;
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={`${CONTROL_CLASSES} ${props.className ?? ""}`}>
      {children}
    </select>
  );
}

export function TextArea(props) {
  return <textarea {...props} className={`${CONTROL_CLASSES} ${props.className ?? ""}`} />;
}
