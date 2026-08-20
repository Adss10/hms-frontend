import { useState } from "react";
import { ChevronDown, KeyRound, LogOut, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import NotificationBell from "../ui/NotificationBell.jsx";
import ChangePasswordModal from "../ui/ChangePasswordModal.jsx";

// No hospital switcher, no hospital-scoped search - a Platform Admin
// session has no hospital context at all, so those Topbar affordances
// don't apply here. The notification bell DOES apply - Platform Admins
// get platform-level notifications (e.g. new hospital registrations),
// same self-service /notifications/me endpoints as the hospital Topbar.
export default function PlatformTopbar({ onMenuClick }) {
  const { session, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const initials = `${session?.firstName?.[0] ?? ""}${session?.lastName?.[0] ?? ""}`.toUpperCase() || "P";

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
        <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700">
          Platform Administrator
        </span>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell />

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full bg-surface-card py-1.5 pl-1.5 pr-3 shadow-card"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-amber-100 text-sm font-semibold text-amber-700">
              {initials}
            </span>
            <span className="hidden text-left text-sm sm:block">
              <span className="block font-medium leading-tight">
                {session?.firstName ?? "Platform"} {session?.lastName ?? "Admin"}
              </span>
            </span>
            <ChevronDown size={14} className="text-ink-800/40" />
          </button>

          {menuOpen ? (
            <div className="absolute right-0 top-full mt-2 w-44 rounded-xl bg-surface-card p-1.5 shadow-pop">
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
