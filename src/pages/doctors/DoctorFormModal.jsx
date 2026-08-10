import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { createDoctor, updateDoctor } from "../../lib/api/doctors.js";
import { listActiveSpecializations } from "../../lib/api/specializations.js";
import { searchUsers } from "../../lib/api/users.js";
import { listStaff } from "../../lib/api/staff.js";

const EMPTY_FORM = {
  staffId: null,
  staffLabel: "",
  medicalRegistrationNumber: "",
  specializationId: "",
  qualification: "",
  experienceYears: "",
  consultationFee: "",
  consultationDuration: "",
  biography: "",
  languages: "",
  licenseExpiryDate: "",
};

function toFormState(doctor) {
  if (!doctor) return EMPTY_FORM;
  return {
    staffId: doctor.staffId,
    staffLabel: doctor.staffName,
    medicalRegistrationNumber: doctor.medicalRegistrationNumber ?? "",
    specializationId: doctor.specializationId ?? "",
    qualification: doctor.qualification ?? "",
    experienceYears: doctor.experienceYears ?? "",
    consultationFee: doctor.consultationFee ?? "",
    consultationDuration: doctor.consultationDuration ?? "",
    biography: doctor.biography ?? "",
    languages: doctor.languages ?? "",
    licenseExpiryDate: doctor.licenseExpiryDate ?? "",
  };
}

export default function DoctorFormModal({ open, onClose, doctor, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [specializations, setSpecializations] = useState([]);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!doctor;

  useEffect(() => {
    if (open) {
      setForm(toFormState(doctor));
      setError(null);
      listActiveSpecializations().then(setSpecializations).catch(() => setSpecializations([]));
    }
  }, [open, doctor]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function searchAvailableStaff(query) {
    const page = await listStaff({ firstName: query, isActive: true, size: 8 });
    return page.content ?? [];
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!isEdit && !form.staffId) {
      setError("Pick the staff member this doctor profile belongs to.");
      return;
    }
    if (!form.medicalRegistrationNumber.trim()) {
      setError("Medical registration number is required.");
      return;
    }
    if (form.consultationFee === "" || Number(form.consultationFee) < 0) {
      setError("Enter a valid consultation fee.");
      return;
    }
    if (!form.consultationDuration || Number(form.consultationDuration) < 1) {
      setError("Enter a valid consultation duration (minutes).");
      return;
    }

    const shared = {
      medicalRegistrationNumber: form.medicalRegistrationNumber,
      qualification: form.qualification || undefined,
      experienceYears: form.experienceYears === "" ? undefined : Number(form.experienceYears),
      consultationFee: Number(form.consultationFee),
      consultationDuration: Number(form.consultationDuration),
      biography: form.biography || undefined,
      languages: form.languages || undefined,
      licenseExpiryDate: form.licenseExpiryDate || undefined,
    };

    setSubmitting(true);
    try {
      const saved = isEdit
        ? await updateDoctor(doctor.id, shared)
        : await createDoctor({ ...shared, staffId: form.staffId, specializationId: form.specializationId || undefined });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save this doctor profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit doctor profile" : "Add doctor profile"}
      description={isEdit ? doctor.staffName : "Turn an existing staff member into a doctor."}
      width="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isEdit ? (
          <Field label="Staff member" required>
            <EntityPicker
              selectedLabel={form.staffLabel}
              onClear={() => {
                set("staffId", null);
                set("staffLabel", "");
              }}
              onSearch={searchAvailableStaff}
              onSelect={(s) => {
                set("staffId", s.id);
                set("staffLabel", `${s.firstName} ${s.lastName} · ${s.departmentName ?? "—"}`);
              }}
              renderOption={(s) => `${s.firstName} ${s.lastName} · ${s.departmentName ?? "—"}`}
              placeholder="Search staff by first name…"
            />
          </Field>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Medical registration number" required>
            <TextInput
              value={form.medicalRegistrationNumber}
              onChange={(e) => set("medicalRegistrationNumber", e.target.value)}
            />
          </Field>
          <Field label="Specialization">
            <Select value={form.specializationId} onChange={(e) => set("specializationId", e.target.value)} disabled={isEdit}>
              <option value="">Select…</option>
              {specializations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Qualification">
            <TextInput value={form.qualification} onChange={(e) => set("qualification", e.target.value)} />
          </Field>
          <Field label="Experience (years)">
            <TextInput type="number" min="0" value={form.experienceYears} onChange={(e) => set("experienceYears", e.target.value)} />
          </Field>
          <Field label="Consultation fee" required>
            <TextInput type="number" min="0" step="0.01" value={form.consultationFee} onChange={(e) => set("consultationFee", e.target.value)} />
          </Field>
          <Field label="Consultation duration (min)" required>
            <TextInput type="number" min="1" value={form.consultationDuration} onChange={(e) => set("consultationDuration", e.target.value)} />
          </Field>
          <Field label="Languages">
            <TextInput placeholder="English, Tamil…" value={form.languages} onChange={(e) => set("languages", e.target.value)} />
          </Field>
          <Field label="License expiry date">
            <TextInput type="date" value={form.licenseExpiryDate} onChange={(e) => set("licenseExpiryDate", e.target.value)} />
          </Field>
        </div>

        <Field label="Biography">
          <TextArea rows={3} value={form.biography} onChange={(e) => set("biography", e.target.value)} />
        </Field>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Add doctor profile"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
