import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { recordVitals } from "../../lib/api/nursing.js";

const EMPTY_FORM = {
  temperatureCelsius: "",
  pulseRate: "",
  respiratoryRate: "",
  bloodPressureSystolic: "",
  bloodPressureDiastolic: "",
  oxygenSaturation: "",
  notes: "",
};

// Every field on VitalSignsRequestDTO is optional — only range-checked by
// @Min/@Max on the backend when present — so a nurse can chart a partial
// reading (e.g. just temperature + pulse) without the rest.
function validate(form) {
  const errors = {};
  if (form.temperatureCelsius !== "" && (Number(form.temperatureCelsius) < 20 || Number(form.temperatureCelsius) > 45)) {
    errors.temperatureCelsius = "Enter a realistic temperature (20–45 °C).";
  }
  if (form.pulseRate !== "" && Number(form.pulseRate) < 0) errors.pulseRate = "Cannot be negative.";
  if (form.respiratoryRate !== "" && Number(form.respiratoryRate) < 0) errors.respiratoryRate = "Cannot be negative.";
  if (form.bloodPressureSystolic !== "" && Number(form.bloodPressureSystolic) < 0)
    errors.bloodPressureSystolic = "Cannot be negative.";
  if (form.bloodPressureDiastolic !== "" && Number(form.bloodPressureDiastolic) < 0)
    errors.bloodPressureDiastolic = "Cannot be negative.";
  if (form.oxygenSaturation !== "" && (Number(form.oxygenSaturation) < 0 || Number(form.oxygenSaturation) > 100)) {
    errors.oxygenSaturation = "Enter a value between 0 and 100.";
  }
  return errors;
}

function toPayload(form) {
  const payload = {};
  for (const key of [
    "temperatureCelsius",
    "pulseRate",
    "respiratoryRate",
    "bloodPressureSystolic",
    "bloodPressureDiastolic",
    "oxygenSaturation",
  ]) {
    if (form[key] !== "") payload[key] = Number(form[key]);
  }
  if (form.notes.trim()) payload.notes = form.notes.trim();
  return payload;
}

export default function VitalsFormModal({ open, onClose, admissionId, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setErrors({});
      setSubmitError(null);
    }
  }, [open]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const saved = await recordVitals(admissionId, toPayload(form));
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't record vitals. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Record vitals" description="Chart a new vital signs reading." width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Temperature (°C)" error={errors.temperatureCelsius}>
            <TextInput
              type="number"
              step="0.1"
              value={form.temperatureCelsius}
              onChange={(e) => set("temperatureCelsius", e.target.value)}
            />
          </Field>
          <Field label="Pulse rate (bpm)" error={errors.pulseRate}>
            <TextInput type="number" value={form.pulseRate} onChange={(e) => set("pulseRate", e.target.value)} />
          </Field>
          <Field label="Respiratory rate (/min)" error={errors.respiratoryRate}>
            <TextInput
              type="number"
              value={form.respiratoryRate}
              onChange={(e) => set("respiratoryRate", e.target.value)}
            />
          </Field>
          <Field label="Oxygen saturation (%)" error={errors.oxygenSaturation}>
            <TextInput
              type="number"
              step="0.1"
              value={form.oxygenSaturation}
              onChange={(e) => set("oxygenSaturation", e.target.value)}
            />
          </Field>
          <Field label="BP systolic (mmHg)" error={errors.bloodPressureSystolic}>
            <TextInput
              type="number"
              value={form.bloodPressureSystolic}
              onChange={(e) => set("bloodPressureSystolic", e.target.value)}
            />
          </Field>
          <Field label="BP diastolic (mmHg)" error={errors.bloodPressureDiastolic}>
            <TextInput
              type="number"
              value={form.bloodPressureDiastolic}
              onChange={(e) => set("bloodPressureDiastolic", e.target.value)}
            />
          </Field>
        </div>

        <Field label="Notes">
          <TextArea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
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
            {submitting ? "Saving…" : "Record vitals"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
