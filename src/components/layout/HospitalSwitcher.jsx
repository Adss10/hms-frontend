import { useState } from "react";
import { Building2, Check, ChevronDown, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

// Only renders once there's more than one membership to switch between - a
// single-hospital user (the common case) never sees a dropdown that would
// only ever contain their own current hospital.
export default function HospitalSwitcher() {
  const { session, chooseHospital, error } = useAuth();
  const [open, setOpen] = useState(false);
  const [switchingTo, setSwitchingTo] = useState(null);

  const memberships = session?.hospitalMemberships ?? [];
  if (memberships.length < 2) return null;

  async function handleSwitch(hospitalId) {
    if (hospitalId === session?.hospitalId) {
      setOpen(false);
      return;
    }
    setSwitchingTo(hospitalId);
    try {
      // Navigates/reloads the page on success (see AuthContext.chooseHospital)
      // - this component doesn't need to do anything else on the happy path.
      await chooseHospital(hospitalId);
    } catch {
      setSwitchingTo(null);
      // error surfaced via useAuth().error below
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full bg-surface-card px-4 py-2 text-sm font-medium text-ink-800 shadow-card"
      >
        <Building2 size={16} className="text-brand-600" />
        <span className="max-w-[10rem] truncate">{session?.hospitalName ?? "Select hospital"}</span>
        <ChevronDown size={14} className="text-ink-800/40" />
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-40 mt-2 w-64 rounded-xl bg-surface-card p-1.5 shadow-pop">
            <p className="px-3 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-800/40">
              Switch hospital
            </p>
            {memberships.map((m) => {
              const isCurrent = m.hospitalId === session?.hospitalId;
              const isSwitching = switchingTo === m.hospitalId;
              return (
                <button
                  key={m.hospitalId}
                  disabled={isSwitching}
                  onClick={() => handleSwitch(m.hospitalId)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-ink-800 hover:bg-surface-muted disabled:opacity-60"
                >
                  <span>
                    <span className="block font-medium">{m.hospitalName}</span>
                    {m.role ? <span className="block text-xs text-ink-800/50">{m.role}</span> : null}
                  </span>
                  {isSwitching ? (
                    <Loader2 size={16} className="animate-spin text-ink-800/40" />
                  ) : isCurrent ? (
                    <Check size={16} className="text-brand-600" />
                  ) : null}
                </button>
              );
            })}
            {error ? <p className="px-3 pb-1.5 pt-1 text-xs text-accent-rose">{error}</p> : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
