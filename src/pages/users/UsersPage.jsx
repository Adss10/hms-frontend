import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { Key, Lock, Pencil, Power, PowerOff, Search, Trash2, Unlock, UserPlus } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  activateUser,
  deactivateUser,
  deleteUser,
  lockUser,
  searchUsers,
  unlockUser,
} from "../../lib/api/users.js";
import UserFormModal from "./UserFormModal.jsx";
import ResetPasswordDialog from "./ResetPasswordDialog.jsx";

const PAGE_SIZE = 10;

export default function UsersPage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [filters, setFilters] = useState({ search: "", userType: "", isActive: "" });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formTarget, setFormTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [lockTarget, setLockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);

  const params = useMemo(() => {
    const p = { page, size: PAGE_SIZE };
    const search = filters.search.trim();
    if (search) {
      if (search.includes("@")) p.email = search;
      else p.firstName = search;
    }
    if (filters.userType) p.userType = filters.userType;
    if (filters.isActive) p.isActive = filters.isActive === "active";
    return p;
  }, [filters, page]);

  function load() {
    setLoading(true);
    setError(null);
    searchUsers(params)
      .then(setData)
      .catch(() => setError("Couldn't load users. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [params]);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function handleToggleStatus() {
    if (statusTarget.isActive) await deactivateUser(statusTarget.id);
    else await activateUser(statusTarget.id);
    load();
  }

  async function handleToggleLock() {
    if (lockTarget.isLocked) await unlockUser(lockTarget.id);
    else await lockUser(lockTarget.id);
    load();
  }

  async function handleDelete() {
    await deleteUser(deleteTarget.id);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm text-ink-800/60">
            Manage user accounts, access and security. New accounts are created from the{" "}
            <Link to="/staff" className="font-medium text-brand-600 hover:underline">
              Staff
            </Link>{" "}
            page, alongside their staff profile.
          </p>
        </div>
        {can("STAFF_CREATE") ? (
          <Link
            to="/staff?add=1"
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <UserPlus size={16} /> Add staff
          </Link>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2 sm:col-span-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search by name or email…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>
          <Select value={filters.userType} onChange={(e) => updateFilter("userType", e.target.value)}>
            <option value="">All types</option>
            <option value="Staff">Staff</option>
            <option value="Admin">Admin</option>
            <option value="PlatformAdmin">Platform Admin</option>
          </Select>
          <Select value={filters.isActive} onChange={(e) => updateFilter("isActive", e.target.value)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading users…</p>
        ) : data.content.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No users match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">User</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Last login</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((u) => (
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
                          </span>
                          <span className="block text-xs text-ink-800/50">{u.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{u.userType}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{u.lastLoginAt ? dayjs(u.lastLoginAt).format("D MMM YYYY, h:mm A") : "Never"}</td>
                    <td className="py-3 pr-4">
                      <div className="flex gap-1.5">
                        <Badge tone={u.isActive ? "brand" : "muted"}>{u.isActive ? "Active" : "Inactive"}</Badge>
                        {u.isLocked ? <Badge tone="rose">Locked</Badge> : null}
                      </div>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can("USER_UPDATE") ? (
                          <button onClick={() => setFormTarget(u)} aria-label="Edit user" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can("USER_RESET_PASSWORD") ? (
                          <button onClick={() => setResetTarget(u)} aria-label="Reset password" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                            <Key size={15} />
                          </button>
                        ) : null}
                        {can("USER_LOCK_UPDATE") ? (
                          <button onClick={() => setLockTarget(u)} aria-label={u.isLocked ? "Unlock user" : "Lock user"} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                            {u.isLocked ? <Unlock size={15} /> : <Lock size={15} />}
                          </button>
                        ) : null}
                        {can("USER_STATUS_UPDATE") ? (
                          <button onClick={() => setStatusTarget(u)} aria-label={u.isActive ? "Deactivate user" : "Activate user"} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                            {u.isActive ? <PowerOff size={15} /> : <Power size={15} />}
                          </button>
                        ) : null}
                        {can("USER_DELETE") ? (
                          <button onClick={() => setDeleteTarget(u)} aria-label="Delete user" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose">
                            <Trash2 size={15} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && data.totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm text-ink-800/60">
            <span>
              Page {page + 1} of {data.totalPages} · {data.totalElements} users
            </span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Previous
              </button>
              <button onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))} disabled={page >= data.totalPages - 1} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <UserFormModal open={!!formTarget} user={formTarget && formTarget.id ? formTarget : null} onClose={() => setFormTarget(null)} onSaved={load} />

      <ConfirmDialog
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        tone="brand"
        title={statusTarget?.isActive ? "Deactivate user?" : "Activate user?"}
        description={statusTarget ? `${statusTarget.email} will be marked ${statusTarget.isActive ? "inactive" : "active"}.` : ""}
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
      />

      <ConfirmDialog
        open={!!lockTarget}
        onClose={() => setLockTarget(null)}
        onConfirm={handleToggleLock}
        tone="brand"
        title={lockTarget?.isLocked ? "Unlock user?" : "Lock user?"}
        description={lockTarget ? `${lockTarget.email} will be ${lockTarget.isLocked ? "unlocked and able to log in again" : "locked out of their account"}.` : ""}
        confirmLabel={lockTarget?.isLocked ? "Unlock" : "Lock"}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete user?"
        description={deleteTarget ? `This permanently removes ${deleteTarget.email}'s account. This can't be undone.` : ""}
        confirmLabel="Delete"
      />

      <ResetPasswordDialog user={resetTarget} onClose={() => setResetTarget(null)} />
    </div>
  );
}
