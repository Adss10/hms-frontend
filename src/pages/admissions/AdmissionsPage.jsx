import { useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { BedDouble, History, Plus, Search } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Field, { Select, TextArea } from "../../components/ui/Field.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { listPatients } from "../../lib/api/patients.js";
import { listDoctors } from "../../lib/api/doctors.js";
import { createAdmission, getPatientAdmissionHistory } from "../../lib/api/admissions.js";
import WardBedSelect from "./WardBedSelect.jsx";

const ADMISSION_TYPES = ["Elective", "Emergency"];
const STATUS_TONE = { Admitted: "brand", Discharged: "muted", Transferred: "amber" };

const EMPTY_FORM = {
  patientId: null,
  patientLabel: "",
  wardId: null,
  bedId: null,
  doctorId: null,
  doctorLabel: "",
  admissionType: "",
  reason: "",
  notes: "",
};

async function searchPatients(query) {
  const page = await listPatients({ firstName: query, size: 8 });
  return page.content ?? [];
}

async function searchDoctors(query) {
  const page = await listDoctors({ name: query, size: 8 });
  return page.content ?? [];
}

function NewAdmissionForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.patientId) return setError("Pick a patient.");
    if (!form.bedId) return setError("Pick a ward and an available bed.");
    if (!form.doctorId) return setError("Pick the attending doctor.");
    if (!form.admissionType) return setError("Pick an admission type.");

    setSubmitting(true);
    try {
      const saved = await createAdmission({
        patientId: form.patientId,
        bedId: form.bedId,
        doctorId: form.doctorId,
        admissionType: form.admissionType,
        reason: form.reason.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });
      navigate(`/admissions/${saved.id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't admit this patient. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <div className="mb-4 flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
          <Plus size={16} />
        </span>
        <div>
          <h3 className="font-semibold">New admission</h3>
          <p className="text-xs text-ink-800/50">Admit a patient into an available bed.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Patient" required>
          <EntityPicker
            selectedLabel={form.patientLabel}
            onClear={() => {
              set("patientId", null);
              set("patientLabel", "");
            }}
            onSearch={searchPatients}
            onSelect={(p) => {
              set("patientId", p.id);
              set("patientLabel", `${p.firstName} ${p.lastName} · ${p.mrn}`);
            }}
            renderOption={(p) => `${p.firstName} ${p.lastName} · ${p.mrn}`}
            placeholder="Search patients by first name…"
          />
        </Field>

        <WardBedSelect
          wardId={form.wardId}
          bedId={form.bedId}
          onWardChange={(id) => {
            set("wardId", id);
            set("bedId", null);
          }}
          onBedChange={(id) => set("bedId", id)}
        />

        <Field label="Attending doctor" required>
          <EntityPicker
            selectedLabel={form.doctorLabel}
            onClear={() => {
              set("doctorId", null);
              set("doctorLabel", "");
            }}
            onSearch={searchDoctors}
            onSelect={(d) => {
              set("doctorId", d.id);
              set("doctorLabel", `Dr. ${d.fullName} · ${d.departmentName ?? ""}`);
            }}
            renderOption={(d) => `Dr. ${d.fullName} · ${d.departmentName ?? ""}`}
            placeholder="Search doctors by name…"
          />
        </Field>

        <Field label="Admission type" required>
          <Select value={form.admissionType} onChange={(e) => set("admissionType", e.target.value)}>
            <option value="">Select…</option>
            {ADMISSION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Reason for admission">
          <TextArea rows={2} value={form.reason} onChange={(e) => set("reason", e.target.value)} />
        </Field>

        <Field label="Notes">
          <TextArea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {submitting ? "Admitting…" : "Admit patient"}
          </button>
        </div>
      </form>
    </Card>
  );
}

function AdmissionHistorySearch() {
  const navigate = useNavigate();
  const [patientLabel, setPatientLabel] = useState("");
  const [history, setHistory] = useState(null); // null = no patient selected yet
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSelectPatient(patient) {
    setPatientLabel(`${patient.firstName} ${patient.lastName} · ${patient.mrn}`);
    setLoading(true);
    setError(null);
    setHistory(null);
    try {
      const list = await getPatientAdmissionHistory(patient.id);
      setHistory(list);
    } catch {
      setError("Couldn't load admission history for this patient.");
    } finally {
      setLoading(false);
    }
  }

  function clearSelection() {
    setPatientLabel("");
    setHistory(null);
    setError(null);
  }

  return (
    <Card>
      <div className="mb-4 flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
          <History size={16} />
        </span>
        <div>
          <h3 className="font-semibold">Admission history</h3>
          <p className="text-xs text-ink-800/50">Search a patient to see their past and current admissions.</p>
        </div>
      </div>

      <EntityPicker
        selectedLabel={patientLabel}
        onClear={clearSelection}
        onSearch={searchPatients}
        onSelect={handleSelectPatient}
        renderOption={(p) => `${p.firstName} ${p.lastName} · ${p.mrn}`}
        placeholder="Search patients by first name…"
      />

      <div className="mt-4">
        {!patientLabel ? (
          <p className="flex items-center gap-2 py-6 text-center text-sm text-ink-800/40">
            <Search size={14} /> Pick a patient above to view their admissions.
          </p>
        ) : error ? (
          <p className="py-6 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-6 text-center text-sm text-ink-800/40">Loading admissions…</p>
        ) : history.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-800/50">No admissions recorded for this patient.</p>
        ) : (
          <div className="space-y-2">
            {history.map((a) => (
              <button
                key={a.id}
                onClick={() => navigate(`/admissions/${a.id}`)}
                className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-ink-950/10 px-3 py-2.5 text-left text-sm hover:bg-surface-muted"
              >
                <span>
                  <span className="block font-medium text-ink-950">
                    {a.wardName} · Bed {a.bedNumber}
                  </span>
                  <span className="block text-xs text-ink-800/50">
                    Dr. {a.doctorName} · {a.admissionType} · Admitted {dayjs(a.admittedAt).format("D MMM YYYY")}
                    {a.dischargedAt ? ` · Ended ${dayjs(a.dischargedAt).format("D MMM YYYY")}` : ""}
                  </span>
                </span>
                <Badge tone={STATUS_TONE[a.status] ?? "muted"}>{a.status}</Badge>
              </button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

export default function AdmissionsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const canCreate = can("ADMISSION_CREATE");
  const canViewHistory = can("ADMISSION_VIEW_HISTORY");
  const canManageWards = can("WARD_READ") || can("BED_READ");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Admissions</h1>
          <p className="text-sm text-ink-800/60">Admit patients, and look up admission history by patient.</p>
        </div>
        {canManageWards ? (
          <button
            onClick={() => navigate("/admissions/wards")}
            className="flex items-center gap-2 rounded-lg border border-ink-950/10 px-4 py-2.5 text-sm font-medium text-ink-800 hover:bg-surface-muted"
          >
            <BedDouble size={16} /> Manage wards &amp; beds
          </button>
        ) : null}
      </div>

      {!canCreate && !canViewHistory ? (
        <Card>
          <p className="py-8 text-center text-sm text-ink-800/50">
            You don't have permission to create admissions or view admission history.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {canCreate ? <NewAdmissionForm /> : null}
          {canViewHistory ? <AdmissionHistorySearch /> : null}
        </div>
      )}
    </div>
  );
}
