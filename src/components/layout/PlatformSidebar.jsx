import { NavLink } from "react-router-dom";
import { Building2, CreditCard, LayoutDashboard, ShieldAlert, Users2 } from "lucide-react";

// Deliberately not the same NAV_GROUPS as the hospital Sidebar - a Platform
// Admin manages tenants, not clinical/operational data, and should never see
// hospital-scoped nav items (Patients, Appointments, etc.) even as disabled
// entries. See spec §8/§68.
const PLATFORM_NAV = [
  { to: "/platform", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/platform/hospitals", label: "Hospitals", icon: Building2 },
  { to: "/platform/subscriptions", label: "Subscriptions", icon: CreditCard },
  { to: "/platform/users", label: "Platform Users", icon: Users2 },
  { to: "/platform/audit", label: "Platform Audit", icon: ShieldAlert },
];

export default function PlatformSidebar({ open, onNavigate }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-slate-900 to-black px-4 py-6 text-white transition-transform lg:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="mb-1 flex items-center gap-2 px-2">
        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-amber-500">
          <ShieldAlert size={20} />
        </span>
        <span>
          <span className="block font-display text-lg font-bold leading-tight tracking-tight">Arogayam</span>
          <span className="block text-[11px] font-medium leading-tight text-white/40">
            Powered by Global Health Matrix
          </span>
        </span>
      </div>
      <p className="mb-7 mt-3 px-2 text-[11px] font-medium uppercase tracking-wider text-white/40">
        Platform administration
      </p>

      <nav className="flex-1 space-y-1">
        {PLATFORM_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-amber-500 text-black shadow-pop"
                  : "text-white/65 hover:translate-x-0.5 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Icon size={18} strokeWidth={2} />
            <span className="flex-1">{label}</span>
          </NavLink>
        ))}
      </nav>

      <p className="mt-4 rounded-lg bg-white/5 px-3 py-3 text-xs text-white/50">
        Platform Admins don't have direct access to hospital clinical data.
      </p>
    </aside>
  );
}
