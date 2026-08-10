import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import { registerPatient, updatePatient } from "../../lib/api/patients.js";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  dob: "",
  gender: "",
  phone: "",
  email: "",
  address: "",
  bloodGroup: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
};

function toFormState(patient) {
  if (!patient) return EMPTY_FORM;
  return {
    firstName: patient.firstName ?? "",
    lastName: patient.lastName ?? "",
    dob: patient.dob ?? "",
    gender: patient.gender ?? "",
    phone: patient.phone ?? "",
    email: patient.email ?? "",
    address: patient.address ?? "",
    bloodGroup: patient.bloodGroup ?? "",
    emergencyContactName: patient.emergencyContactName ?? "",
    emergencyContactPhone: patient.emergencyContactPhone ?? "",
  };
}

// Strips fields the backend treats as optional-but-not-blank: an empty string
// fails @Email/@Pattern validation, while omitting the key (undefined) doesn't.
function toPayload(form) {
  const payload = { ...form };
  for (const key of ["phone", "email", "address", "bloodGroup", "emergencyContactName", "emergencyContactPhone"]) {
    if (!payload[key]) delete payload[key];
  }
  return payload;
}

export default function PatientFormModal({ open, onClose, patient, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!patient;

  useEffect(() => {
    if (open) {
      setForm(toFormState(patient));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, patient]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.firstName.trim()) next.firstName = "First name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.firstName)) next.firstName = "Letters and spaces only.";
    if (!form.lastName.trim()) next.lastName = "Last name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.lastName)) next.lastName = "Letters and spaces only.";
    if (!form.dob) next.dob = "Date of birth is required.";
    else if (new Date(form.dob) >= new Date()) next.dob = "Date of birth must be in the past.";
    if (!form.gender) next.gender = "Gender is required.";
    if (form.phone && !/^[0-9+\- ]{7,15}$/.test(form.phone)) next.phone = "Enter a valid phone number.";
    if (form.emergencyContactPhone && !/^[0-9+\- ]{7,15}$/.test(form.emergencyContactPhone))
      next.emergencyContactPhone = "Enter a valid phone number.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = toPayload(form);
      const saved = isEdit ? await updatePatient(patient.id, payload) : await registerPatient(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this patient. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit patient" : "Register patient"}
      description={isEdit ? `Updating ${patient.firstName} ${patient.lastName}` : "Add a new patient record."}
      width="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="First name" required error={errors.firstName}>
            <TextInput value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
          </Field>
          <Field label="Last name" required error={errors.lastName}>
            <TextInput value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
          </Field>
          <Field label="Date of birth" required error={errors.dob}>
            <TextInput type="date" value={form.dob} onChange={(e) => set("dob", e.target.value)} />
          </Field>
          <Field label="Gender" required error={errors.gender}>
            <Select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">Select…</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </Select>
          </Field>
          <Field label="Phone" error={errors.phone}>
            <TextInput value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+94 71 234 5678" />
          </Field>
          <Field label="Email" error={errors.email}>
            <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Blood group">
            <Select value={form.bloodGroup} onChange={(e) => set("bloodGroup", e.target.value)}>
              <option value="">Unknown</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Emergency contact name">
            <TextInput
              value={form.emergencyContactName}
              onChange={(e) => set("emergencyContactName", e.target.value)}
            />
          </Field>
          <Field label="Emergency contact phone" error={errors.emergencyContactPhone}>
            <TextInput
              value={form.emergencyContactPhone}
              onChange={(e) => set("emergencyContactPhone", e.target.value)}
            />
          </Field>
        </div>

        <Field label="Address">
          <TextArea rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} />
        </Field>

        {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Register patient"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
