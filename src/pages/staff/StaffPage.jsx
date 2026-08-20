import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Pencil, Plus, Power, PowerOff, Search, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { activateStaff, deactivateStaff, deleteStaff, listStaff } from "../../lib/api/staff.js";
import { listDepartments } from "../../lib/api/departments.js";
import { listAllDesignations } from "../../lib/api/designations.js";
import StaffFormModal from "./StaffFormModal.jsx";

const PAGE_SIZE = 10;

export default function StaffPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [filters, setFilters] = useState({ search: "", departmentId: "", designationId: "", isActive: "" });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);

  const [formTarget, setFormTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [inviteBanner, setInviteBanner] = useState(null);

  useEffect(() => {
    listDepartments().then(setDepartments).catch(() => setDepartments([]));
    listAllDesignations().then(setDesignations).catch(() => setDesignations([]));
  }, []);

  // Lets links elsewhere (e.g. the Users page's "Add staff" button, since
  // creating a user only makes sense alongside a staff profile) land
  // straight in the creation form instead of just the bare list - open once,
  // then strip the param so it doesn't reopen on back-navigation or refresh.
  useEffect(() => {
    if (searchParams.get("add") === "1" && can("STAFF_CREATE")) {
      setFormTarget({});
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const params = useMemo(() => {
    const p = { page, size: PAGE_SIZE };
    if (filters.search.trim()) p.firstName = filters.search.trim();
    if (filters.departmentId) p.departmentId = filters.departmentId;
    if (filters.designationId) p.designationId = filters.designationId;
    if (filters.isActive) p.isActive = filters.isActive === "active";
    return p;
  }, [filters, page]);

  function load() {
    setLoading(true);
    setError(null);
    listStaff(params)
      .then(setData)
      .catch(() => setError("Couldn't load staff. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [params]);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function handleToggleStatus() {
    if (statusTarget.isActive) await deactivateStaff(statusTarget.id);
    else await activateStaff(statusTarget.id);
    load();
  }

  async function handleDelete() {
    await deleteStaff(deleteTarget.id);
    load();
  }

  function handleStaffSaved(saved) {
    setInviteBanner(
      saved?.inviteStatus === "PENDING"
        ? `Invite sent to ${saved.userEmail} — pending their acceptance.`
        : null
    );
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Staff</h1>
          <p className="text-sm text-ink-800/60">Manage staff members, departments and designations.</p>
        </div>
        {can("STAFF_CREATE") ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Add staff
          </button>
        ) : null}
      </div>

      {inviteBanner ? (
        <p className="rounded-lg bg-accent-amber/15 px-4 py-2.5 text-sm text-accent-amber">{inviteBanner}</p>
      ) : null}

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search by first name…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>
          <Select value={filters.departmentId} onChange={(e) => updateFilter("departmentId", e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.departmentName}
              </option>
            ))}
          </Select>
          <Select value={filters.designationId} onChange={(e) => updateFilter("designationId", e.target.value)}>
            <option value="">All designations</option>
            {designations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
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
          <p className="py-8 text-center text-sm text-ink-800/40">Loading staff…</p>
        ) : data.content.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No staff match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Staff</th>
                  <th className="py-2 pr-4 font-medium">Department</th>
                  <th className="py-2 pr-4 font-medium">Designation</th>
                  <th className="py-2 pr-4 font-medium">Contact</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((s) => (
                  <tr key={s.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <button onClick={() => navigate(`/staff/${s.id}`)} className="flex items-center gap-3 text-left">
                        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-semibold text-ink-800/70">
                          {s.firstName?.[0]}
                          {s.lastName?.[0]}
                        </span>
                        <span>
                          <span className="block font-medium text-ink-950">
                            {s.firstName} {s.lastName}
                          </span>
                          <span className="block text-xs text-ink-800/50">{s.userEmail}</span>
                        </span>
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{s.departmentName}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{s.designationName}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{s.contactNo || "—"}</td>
                    <td className="py-3 pr-4">
                      {s.inviteStatus === "PENDING" ? (
                        <Badge tone="amber">Pending invite</Badge>
                      ) : (
                        <Badge tone={s.isActive ? "brand" : "muted"}>{s.isActive ? "Active" : "Inactive"}</Badge>
                      )}
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can("STAFF_UPDATE") ? (
                          <button onClick={() => setFormTarget(s)} aria-label="Edit staff" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can("STAFF_STATUS_UPDATE") && s.inviteStatus !== "PENDING" ? (
                          <button
                            onClick={() => setStatusTarget(s)}
                            aria-label={s.isActive ? "Deactivate staff" : "Activate staff"}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            {s.isActive ? <PowerOff size={15} /> : <Power size={15} />}
                          </button>
                        ) : null}
                        {can("STAFF_DELETE") ? (
                          <button onClick={() => setDeleteTarget(s)} aria-label="Delete staff" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose">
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
              Page {page + 1} of {data.totalPages} · {data.totalElements} staff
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

      <StaffFormModal open={!!formTarget} staff={formTarget && formTarget.id ? formTarget : null} onClose={() => setFormTarget(null)} onSaved={handleStaffSaved} />

      <ConfirmDialog
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        tone="brand"
        title={statusTarget?.isActive ? "Deactivate staff member?" : "Activate staff member?"}
        description={statusTarget ? `${statusTarget.firstName} ${statusTarget.lastName} will be marked ${statusTarget.isActive ? "inactive" : "active"}.` : ""}
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete staff member?"
        description={deleteTarget ? `This permanently removes ${deleteTarget.firstName} ${deleteTarget.lastName}'s staff record. This can't be undone.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
