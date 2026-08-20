import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { Key, Lock, Pencil, Plus, Power, PowerOff, Trash2, Unlock } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  activatePlatformUser,
  deactivatePlatformUser,
  deletePlatformUser,
  listPlatformUsers,
  lockPlatformUser,
  unlockPlatformUser,
} from "../../lib/api/platform.js";
import PlatformUserFormModal from "./PlatformUserFormModal.jsx";
import PlatformResetPasswordDialog from "./PlatformResetPasswordDialog.jsx";

export default function PlatformUsersPage() {
  const { session } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formTarget, setFormTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [lockTarget, setLockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [actionError, setActionError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    listPlatformUsers()
      .then(setUsers)
      .catch(() => setError("Couldn't load platform admin accounts."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function runGuarded(action) {
    setActionError(null);
    try {
      await action();
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || "That action couldn't be completed.");
    }
  }

  async function handleToggleStatus() {
    await runGuarded(() => (statusTarget.isActive ? deactivatePlatformUser(statusTarget.id) : activatePlatformUser(statusTarget.id)));
    setStatusTarget(null);
  }

  async function handleToggleLock() {
    await runGuarded(() => (lockTarget.isLocked ? unlockPlatformUser(lockTarget.id) : lockPlatformUser(lockTarget.id)));
    setLockTarget(null);
  }

  async function handleDelete() {
    await runGuarded(() => deletePlatformUser(deleteTarget.id));
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Platform Users</h1>
          <p className="text-sm text-ink-800/60">Platform-operator accounts - separate from any hospital's staff or admins.</p>
        </div>
        <button
          onClick={() => setFormTarget({})}
          className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-black shadow-pop hover:bg-amber-400"
        >
          <Plus size={16} /> Add platform admin
        </button>
      </div>

      {actionError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{actionError}</p> : null}

      <Card>
        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No platform admin accounts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Admin</th>
                  <th className="py-2 pr-4 font-medium">Last login</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-semibold text-ink-800/70">
                          {u.firstName?.[0]}
                          {u.lastName?.[0]}
                        </span>
                        <span>
                          <span className="block font-medium text-ink-950">
                            {u.firstName} {u.lastName}
                            {u.id === session?.userId ? <span className="ml-2 text-xs font-normal text-ink-800/40">(You)</span> : null}
                          </span>
                          <span className="block text-xs text-ink-800/50">{u.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{u.lastLoginAt ? dayjs(u.lastLoginAt).format("D MMM YYYY, h:mm A") : "Never"}</td>
                    <td className="py-3 pr-4">
                      <div className="flex gap-1.5">
                        <Badge tone={u.isActive ? "brand" : "muted"}>{u.isActive ? "Active" : "Inactive"}</Badge>
                        {u.isLocked ? <Badge tone="rose">Locked</Badge> : null}
                      </div>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setFormTarget(u)} aria-label="Edit admin" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setResetTarget(u)} aria-label="Reset password" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                          <Key size={15} />
                        </button>
                        <button onClick={() => setLockTarget(u)} aria-label={u.isLocked ? "Unlock admin" : "Lock admin"} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                          {u.isLocked ? <Unlock size={15} /> : <Lock size={15} />}
                        </button>
                        <button onClick={() => setStatusTarget(u)} aria-label={u.isActive ? "Deactivate admin" : "Activate admin"} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                          {u.isActive ? <PowerOff size={15} /> : <Power size={15} />}
                        </button>
                        <button onClick={() => setDeleteTarget(u)} aria-label="Delete admin" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PlatformUserFormModal open={!!formTarget} user={formTarget && formTarget.id ? formTarget : null} onClose={() => setFormTarget(null)} onSaved={load} />

      <PlatformResetPasswordDialog user={resetTarget} onClose={() => setResetTarget(null)} />

      <ConfirmDialog
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        tone="brand"
        title={statusTarget?.isActive ? "Deactivate admin?" : "Activate admin?"}
        description={statusTarget ? `${statusTarget.email} will be marked ${statusTarget.isActive ? "inactive" : "active"}. This is blocked if it would leave zero usable platform admin accounts.` : ""}
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
      />

      <ConfirmDialog
        open={!!lockTarget}
        onClose={() => setLockTarget(null)}
        onConfirm={handleToggleLock}
        tone="brand"
        title={lockTarget?.isLocked ? "Unlock admin?" : "Lock admin?"}
        description={lockTarget ? `${lockTarget.email} will be ${lockTarget.isLocked ? "unlocked and able to log in again" : "locked out"}. This is blocked if it would leave zero usable platform admin accounts.` : ""}
        confirmLabel={lockTarget?.isLocked ? "Unlock" : "Lock"}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete admin?"
        description={deleteTarget ? `This permanently removes ${deleteTarget.email}'s platform admin account. Blocked if it's the last active one.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
