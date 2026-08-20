import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ icon: Icon, className = "", ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border border-ink-950/10 px-3 py-2.5 focus-within:border-brand-500 ${className}`}
    >
      {Icon ? <Icon size={16} className="text-ink-800/40" /> : null}
      <input type={visible ? "text" : "password"} className="w-full bg-transparent text-sm outline-none" {...inputProps} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        tabIndex={-1}
        aria-label={visible ? "Hide password" : "Show password"}
        className="flex-shrink-0 text-ink-800/40 hover:text-ink-800"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
