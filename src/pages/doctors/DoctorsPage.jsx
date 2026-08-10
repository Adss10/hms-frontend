import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { deleteDoctor, getDoctor, listDoctors, updateDoctorAvailability } from "../../lib/api/doctors.js";
import { listDepartments } from "../../lib/api/departments.js";
import { listActiveSpecializations } from "../../lib/api/specializations.js";
import DoctorFormModal from "./DoctorFormModal.jsx";

const PAGE_SIZE = 10;
const AVAILABILITY_TONE = { AVAILABLE: "brand", BUSY: "amber", ON_LEAVE: "muted", OFF_DUTY: "rose" };
const AVAILABILITY_OPTIONS = ["AVAILABLE", "BUSY", "ON_LEAVE", "OFF_DUTY"];

export default function DoctorsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [filters, setFilters] = useState({ name: "", departmentId: "", specializationId: "" });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [specializations, setSpecializations] = useState([]);

  const [formTarget, setFormTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  async function openEdit(doctorRow) {
    setFormLoading(true);
    try {
      const full = await getDoctor(doctorRow.id);
      setFormTarget(full);
    } catch {
      setFormTarget(doctorRow); // fall back to the summary row rather than block editing entirely
    } finally {
      setFormLoading(false);
    }
  }

  useEffect(() => {
    listDepartments().then(setDepartments).catch(() => setDepartments([]));
    listActiveSpecializations().then(setSpecializations).catch(() => setSpecializations([]));
  }, []);

  const params = useMemo(() => {
    const p = { page, size: PAGE_SIZE };
    if (filters.name.trim()) p.name = filters.name.trim();
    if (filters.departmentId) p.departmentId = filters.departmentId;
    if (filters.specializationId) p.specializationId = filters.specializationId;
    return p;
  }, [filters, page]);

  function load() {
    setLoading(true);
    setError(null);
    listDoctors(params)
      .then(setData)
      .catch(() => setError("Couldn't load doctors. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [params]);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function handleAvailabilityChange(doctor, availabilityStatus) {
    await updateDoctorAvailability(doctor.id, availabilityStatus);
    load();
  }

  async function handleDelete() {
    await deleteDoctor(deleteTarget.id);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Doctors</h1>
          <p className="text-sm text-ink-800/60">Manage doctor profiles, specializations and availability.</p>
        </div>
        {can("DOCTOR_CREATE") ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Add doctor
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search by name…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={filters.name}
              onChange={(e) => updateFilter("name", e.target.value)}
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
          <Select value={filters.specializationId} onChange={(e) => updateFilter("specializationId", e.target.value)}>
            <option value="">All specializations</option>
            {specializations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading doctors…</p>
        ) : data.content.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No doctors match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Doctor</th>
                  <th className="py-2 pr-4 font-medium">Department</th>
                  <th className="py-2 pr-4 font-medium">Specialization</th>
                  <th className="py-2 pr-4 font-medium">Reg. No.</th>
                  <th className="py-2 pr-4 font-medium">Fee</th>
                  <th className="py-2 pr-4 font-medium">Availability</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((d) => (
                  <tr key={d.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <button onClick={() => navigate(`/doctors/${d.id}`)} className="font-medium text-ink-950 hover:underline">
                        Dr. {d.fullName}
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{d.departmentName || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{d.specializationName || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{d.medicalRegistrationNumber}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{d.consultationFee}</td>
                    <td className="py-3 pr-4">
                      {can("DOCTOR_AVAILABILITY_UPDATE") ? (
                        <select
                          value={d.availabilityStatus}
                          onChange={(e) => handleAvailabilityChange(d, e.target.value)}
                          className={`rounded-full border-0 px-2.5 py-1 text-xs font-medium outline-none ${
                            AVAILABILITY_TONE[d.availabilityStatus] === "brand"
                              ? "bg-brand-50 text-brand-700"
                              : AVAILABILITY_TONE[d.availabilityStatus] === "amber"
                              ? "bg-accent-amber/15 text-accent-amber"
                              : AVAILABILITY_TONE[d.availabilityStatus] === "rose"
                              ? "bg-accent-rose/10 text-accent-rose"
                              : "bg-surface-muted text-ink-800/60"
                          }`}
                        >
                          {AVAILABILITY_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge tone={AVAILABILITY_TONE[d.availabilityStatus] ?? "muted"}>
                          {d.availabilityStatus?.replace("_", " ")}
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can("DOCTOR_UPDATE") ? (
                          <button
                            onClick={() => openEdit(d)}
                            disabled={formLoading}
                            aria-label="Edit doctor"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800 disabled:opacity-40"
                          >
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can("DOCTOR_DELETE") ? (
                          <button
                            onClick={() => setDeleteTarget(d)}
                            aria-label="Delete doctor"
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
              Page {page + 1} of {data.totalPages} · {data.totalElements} doctors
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

      <DoctorFormModal
        open={!!formTarget}
        doctor={formTarget && formTarget.id ? formTarget : null}
        onClose={() => setFormTarget(null)}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete doctor profile?"
        description={deleteTarget ? `This removes Dr. ${deleteTarget.fullName}'s doctor profile. Their staff record is unaffected.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
