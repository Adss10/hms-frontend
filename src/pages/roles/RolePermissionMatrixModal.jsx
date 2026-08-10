import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import { listPermissionsByModule } from "../../lib/api/permissions.js";
import { getRolePermissions, saveRolePermissions } from "../../lib/api/roles.js";

export default function RolePermissionMatrixModal({ role, onClose, onSaved }) {
  const [modules, setModules] = useState([]);
  const [checked, setChecked] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!role) return;
    setLoading(true);
    setError(null);
    Promise.all([listPermissionsByModule(), getRolePermissions(role.id)])
      .then(([allModules, current]) => {
        setModules(allModules);
        setChecked(new Set(current.permissionIds ?? []));
      })
      .catch(() => setError("Couldn't load permissions for this role."))
      .finally(() => setLoading(false));
  }, [role]);

  function toggle(permissionId) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(permissionId)) next.delete(permissionId);
      else next.add(permissionId);
      return next;
    });
  }

  function toggleModule(module, allChecked) {
    setChecked((prev) => {
      const next = new Set(prev);
      for (const p of module.permissions) {
        if (allChecked) next.delete(p.permissionId);
        else next.add(p.permissionId);
      }
      return next;
    });
  }

  async function handleSave() {
    setSubmitting(true);
    setError(null);
    try {
      const entries = modules.flatMap((m) => m.permissions.map((p) => ({ permissionId: p.permissionId, isAssigned: checked.has(p.permissionId) })));
      await saveRolePermissions(role.id, entries);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save these permissions.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={!!role} onClose={onClose} title={`Permissions · ${role?.name ?? ""}`} width="max-w-2xl">
      {loading ? (
        <p className="py-8 text-center text-sm text-ink-800/40">Loading permissions…</p>
      ) : (
        <div className="max-h-[60vh] space-y-5 overflow-y-auto pr-1">
          {modules.map((m) => {
            const allChecked = m.permissions.every((p) => checked.has(p.permissionId));
            return (
              <div key={m.module}>
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-950">
                  <input type="checkbox" checked={allChecked} onChange={() => toggleModule(m, allChecked)} className="h-4 w-4 rounded border-ink-950/20 text-brand-500 focus:ring-brand-500" />
                  {m.module}
                </label>
                <div className="ml-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {m.permissions.map((p) => (
                    <label key={p.permissionId} className="flex items-center gap-2 text-sm text-ink-800/80">
                      <input
                        type="checkbox"
                        checked={checked.has(p.permissionId)}
                        onChange={() => toggle(p.permissionId)}
                        className="h-4 w-4 rounded border-ink-950/20 text-brand-500 focus:ring-brand-500"
                      />
                      {p.action}
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error ? <p className="mt-3 text-sm text-accent-rose">{error}</p> : null}

      <div className="mt-5 flex justify-end gap-2 border-t border-ink-950/5 pt-4">
        <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
          Cancel
        </button>
        <button onClick={handleSave} disabled={submitting || loading} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
          {submitting ? "Saving…" : "Save permissions"}
        </button>
      </div>
    </Modal>
  );
}
