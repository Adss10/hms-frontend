import { useEffect, useState } from "react";
import { Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { deleteRole, listRoles } from "../../lib/api/roles.js";
import RoleFormModal from "./RoleFormModal.jsx";
import RolePermissionMatrixModal from "./RolePermissionMatrixModal.jsx";

const TYPE_TONE = { System: "muted", Clinical: "brand", Administrative: "amber" };

export default function RolesPage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formTarget, setFormTarget] = useState(null);
  const [permissionsTarget, setPermissionsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    listRoles()
      .then((page) => setRoles(page.content ?? []))
      .catch(() => setError("Couldn't load roles. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleDelete() {
    await deleteRole(deleteTarget.id);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Roles &amp; Permissions</h1>
          <p className="text-sm text-ink-800/60">Define roles and control what each one can access.</p>
        </div>
        {can("ROLE_CREATE") ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Create role
          </button>
        ) : null}
      </div>

      <Card>
        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading roles…</p>
        ) : roles.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No roles yet.</p>
        ) : (
          <ul className="divide-y divide-ink-950/5">
            {roles.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                    <ShieldCheck size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink-950">{r.name}</p>
                    <Badge tone={TYPE_TONE[r.type] ?? "muted"}>{r.type}</Badge>
                  </div>
                </div>
                <div className="flex gap-1">
                  {can("ROLE_PERMISSION_ASSIGN") ? (
                    <button onClick={() => setPermissionsTarget(r)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50">
                      Permissions
                    </button>
                  ) : null}
                  {can("ROLE_UPDATE") ? (
                    <button onClick={() => setFormTarget(r)} aria-label="Edit role" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                      <Pencil size={15} />
                    </button>
                  ) : null}
                  {can("ROLE_DELETE") ? (
                    <button onClick={() => setDeleteTarget(r)} aria-label="Delete role" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose">
                      <Trash2 size={15} />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <RoleFormModal open={!!formTarget} role={formTarget && formTarget.id ? formTarget : null} onClose={() => setFormTarget(null)} onSaved={load} />

      {permissionsTarget ? (
        <RolePermissionMatrixModal role={permissionsTarget} onClose={() => setPermissionsTarget(null)} onSaved={load} />
      ) : null}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete role?"
        description={deleteTarget ? `This removes the "${deleteTarget.name}" role from every staff member who has it.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
