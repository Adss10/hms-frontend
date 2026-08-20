import { useState } from "react";
import { ChevronDown, KeyRound, LogOut, Menu, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import HospitalSwitcher from "./HospitalSwitcher.jsx";
import NotificationBell from "../ui/NotificationBell.jsx";
import ChangePasswordModal from "../ui/ChangePasswordModal.jsx";
import dayjs from "dayjs";

export default function Topbar({ onMenuClick }) {
  const { session, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const initials = `${session?.firstName?.[0] ?? ""}${session?.lastName?.[0] ?? ""}`.toUpperCase() || "U";

  return (
    <>
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-ink-950/5 bg-surface/80 px-4 py-4 backdrop-blur sm:px-8">
      <div className="flex items-center gap-3">
        <button
          className="rounded-lg p-2 text-ink-800 hover:bg-surface-muted lg:hidden"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <div className="hidden items-center gap-2 rounded-full bg-surface-card px-4 py-2 text-sm text-ink-800/50 shadow-card sm:flex">
          <Search size={16} />
          <input
            placeholder="Search patients, doctors, appointments…"
            className="w-64 bg-transparent outline-none placeholder:text-ink-800/40"
          />
        </div>

        <HospitalSwitcher />
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <span className="hidden rounded-full bg-surface-card px-4 py-2 text-xs font-medium text-ink-800/60 shadow-card md:inline-flex">
          {dayjs().format("dddd, D MMM YYYY")}
        </span>

        <NotificationBell />

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full bg-surface-card py-1.5 pl-1.5 pr-3 shadow-card transition hover:shadow-pop"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
              {initials}
            </span>
            <span className="hidden text-left text-sm sm:block">
              <span className="block font-medium leading-tight">
                {session?.firstName ?? "Admin"} {session?.lastName ?? ""}
              </span>
              <span className="block text-xs text-ink-800/50 leading-tight">
                {session?.hospitalName ?? "Hospital admin"}
              </span>
            </span>
            <ChevronDown size={14} className={`text-ink-800/40 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
          </button>

          {menuOpen ? (
            <div className="animate-scale-in absolute right-0 top-full mt-2 w-44 origin-top-right rounded-xl bg-surface-card p-1.5 shadow-pop">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setChangePasswordOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-800 hover:bg-surface-muted"
              >
                <KeyRound size={16} />
                Change password
              </button>
              <button
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-800 hover:bg-surface-muted"
              >
                <LogOut size={16} />
                Log out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>

    <ChangePasswordModal open={changePasswordOpen} onClose={() => setChangePasswordOpen(false)} />
    </>
  );
}
