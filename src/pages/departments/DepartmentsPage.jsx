import { useCallback, useEffect, useState } from "react";
import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { deleteDepartment, listDepartments } from "../../lib/api/departments.js";
import DepartmentFormModal from "./DepartmentFormModal.jsx";

export default function DepartmentsPage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [formTarget, setFormTarget] = useState(null); // null closed, {} create, department edit
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listDepartments()
      .then(setDepartments)
      .catch(() => setError("Couldn't load departments."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete() {
    setActionError(null);
    try {
      await deleteDepartment(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't delete this department.");
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Departments</h1>
          <p className="text-sm text-ink-800/60">Departments configured for this hospital.</p>
        </div>
        {can("DEPARTMENT_CREATE") ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Add department
          </button>
        ) : null}
      </div>

      {actionError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{actionError}</p> : null}

      <Card>
        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading departments…</p>
        ) : departments.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No departments configured yet.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-lg border border-ink-950/5 px-4 py-3">
                <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <Building2 size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink-950">{d.departmentName}</p>
                  {d.specialty ? <p className="truncate text-xs text-ink-800/50">{d.specialty}</p> : null}
                </div>
                <div className="flex flex-shrink-0 items-center gap-1">
                  {can("DEPARTMENT_UPDATE") ? (
                    <button
                      onClick={() => setFormTarget(d)}
                      aria-label={`Edit ${d.departmentName}`}
                      className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-surface-muted hover:text-ink-800"
                    >
                      <Pencil size={13} />
                    </button>
                  ) : null}
                  {can("DEPARTMENT_DELETE") ? (
                    <button
                      onClick={() => setDeleteTarget(d)}
                      aria-label={`Delete ${d.departmentName}`}
                      className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose"
                    >
                      <Trash2 size={13} />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <DepartmentFormModal
        open={!!formTarget}
        department={formTarget && formTarget.id ? formTarget : null}
        onClose={() => setFormTarget(null)}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete department?"
        description={deleteTarget ? `This permanently removes ${deleteTarget.departmentName}. Departments with staff assigned can't be deleted.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
