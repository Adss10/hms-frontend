import { NavLink } from "react-router-dom";
import { ChevronRight, HeartPulse } from "lucide-react";
import { NAV_GROUPS } from "../../config/navigation.js";
import { usePermissions } from "../../lib/usePermissions.js";

export default function Sidebar({ open, onNavigate }) {
  const { has, hasAny } = usePermissions();

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.permission && !has(item.permission)) return false;
      if (item.anyOf && !hasAny(item.anyOf)) return false;
      return true;
    }),
  })).filter((group) => group.items.length > 0);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-ink-900 to-ink-950 px-4 py-6 text-white transition-transform lg:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="mb-8 flex items-center gap-2 px-2">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-500">
          <HeartPulse size={20} />
        </span>
        <span className="font-display text-lg font-bold tracking-tight">GHM · HMS</span>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-6 overflow-y-auto pb-4">
        {visibleGroups.map((group, i) => (
          <div key={i}>
            {group.label ? (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/35">
                {group.label}
              </p>
            ) : null}
            <ul className="space-y-1">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-brand-500 text-white shadow-pop"
                          : "text-white/65 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <Icon size={18} strokeWidth={2} />
                    <span className="flex-1">{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <a
        href="#"
        className="mt-4 flex items-center justify-between rounded-lg bg-white/5 px-3 py-3 text-xs font-medium text-white/70 hover:bg-white/10"
      >
        Need help with setup?
        <ChevronRight size={14} />
      </a>
    </aside>
  );
}
