import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Pencil, Plus, Power, PowerOff, Search, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select, TextInput } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  activatePatient,
  deactivatePatient,
  deletePatient,
  listPatients,
} from "../../lib/api/patients.js";
import PatientFormModal from "./PatientFormModal.jsx";

const PAGE_SIZE = 10;

export default function PatientsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [filters, setFilters] = useState({ search: "", gender: "", bloodGroup: "", isActive: "" });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formTarget, setFormTarget] = useState(null); // null = closed, {} = create, patient = edit
  const [statusTarget, setStatusTarget] = useState(null); // patient pending activate/deactivate
  const [deleteTarget, setDeleteTarget] = useState(null); // patient pending delete

  const params = useMemo(() => {
    const p = { page, size: PAGE_SIZE, sortBy: "createdAt", sortDir: "desc" };
    // A single search box covers first/last name — the backend doesn't offer a
    // combined "name" filter, so match it against firstName; most people search
    // by given name or MRN, and MRN gets its own quick check below.
    const search = filters.search.trim();
    if (search) {
      if (/^[A-Za-z0-9-]+$/.test(search) && /\d/.test(search)) {
        p.mrn = search;
      } else {
        p.firstName = search;
      }
    }
    if (filters.gender) p.gender = filters.gender;
    if (filters.bloodGroup) p.bloodGroup = filters.bloodGroup;
    if (filters.isActive) p.isActive = filters.isActive === "active";
    return p;
  }, [filters, page]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listPatients(params)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load patients. Confirm the backend is reachable.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params]);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  function refresh() {
    // Re-trigger the effect by touching params via a no-op filter change.
    setFilters((f) => ({ ...f }));
  }

  async function handleToggleStatus() {
    const patient = statusTarget;
    if (patient.isActive) {
      await deactivatePatient(patient.id);
    } else {
      await activatePatient(patient.id);
    }
    refresh();
  }

  async function handleDelete() {
    await deletePatient(deleteTarget.id);
    refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Patients</h1>
          <p className="text-sm text-ink-800/60">Register, search and manage patient records.</p>
        </div>
        {can("PATIENT_CREATE") ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Register patient
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2 sm:col-span-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search by name or MRN…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>
          <Select value={filters.gender} onChange={(e) => updateFilter("gender", e.target.value)}>
            <option value="">All genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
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
          <LoadingState label="Loading patients…" />
        ) : data.content.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No patients match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Patient</th>
                  <th className="py-2 pr-4 font-medium">MRN</th>
                  <th className="py-2 pr-4 font-medium">Gender</th>
                  <th className="py-2 pr-4 font-medium">Phone</th>
                  <th className="py-2 pr-4 font-medium">Registered</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((p) => (
                  <tr key={p.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <button
                        onClick={() => navigate(`/patients/${p.id}`)}
                        className="flex items-center gap-3 text-left"
                      >
                        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-semibold text-ink-800/70">
                          {p.firstName?.[0]}
                          {p.lastName?.[0]}
                        </span>
                        <span>
                          <span className="block font-medium text-ink-950">
                            {p.firstName} {p.lastName}
                          </span>
                          <span className="block text-xs text-ink-800/50">
                            {p.dob ? dayjs(p.dob).format("D MMM YYYY") : "—"}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{p.mrn}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{p.gender}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{p.phone || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{dayjs(p.createdAt).format("D MMM YYYY")}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={p.isActive ? "brand" : "muted"}>{p.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can("PATIENT_UPDATE") ? (
                          <button
                            onClick={() => setFormTarget(p)}
                            aria-label="Edit patient"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can("PATIENT_STATUS_UPDATE") ? (
                          <button
                            onClick={() => setStatusTarget(p)}
                            aria-label={p.isActive ? "Deactivate patient" : "Activate patient"}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            {p.isActive ? <PowerOff size={15} /> : <Power size={15} />}
                          </button>
                        ) : null}
                        {can("PATIENT_DELETE") ? (
                          <button
                            onClick={() => setDeleteTarget(p)}
                            aria-label="Delete patient"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose"
                          >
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
              Page {page + 1} of {data.totalPages} · {data.totalElements} patients
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))}
                disabled={page >= data.totalPages - 1}
                className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <PatientFormModal
        open={!!formTarget}
        patient={formTarget && formTarget.id ? formTarget : null}
        onClose={() => setFormTarget(null)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        tone="brand"
        title={statusTarget?.isActive ? "Deactivate patient?" : "Activate patient?"}
        description={
          statusTarget
            ? `${statusTarget.firstName} ${statusTarget.lastName} will be marked ${
                statusTarget.isActive ? "inactive" : "active"
              }.`
            : ""
        }
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete patient?"
        description={
          deleteTarget
            ? `This permanently removes ${deleteTarget.firstName} ${deleteTarget.lastName}'s record. This can't be undone.`
            : ""
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
