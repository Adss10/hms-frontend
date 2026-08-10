import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea } from "../../components/ui/Field.jsx";
import { dischargeAdmission } from "../../lib/api/admissions.js";

const EMPTY_FORM = { diagnosisSummary: "", treatmentSummary: "", followUpInstructions: "" };

export default function DischargeModal({ open, onClose, admission, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setError(null);
    }
  }, [open]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    setSubmitting(true);
    try {
      const payload = {
        diagnosisSummary: form.diagnosisSummary.trim() || undefined,
        treatmentSummary: form.treatmentSummary.trim() || undefined,
        followUpInstructions: form.followUpInstructions.trim() || undefined,
      };
      const saved = await dischargeAdmission(admission.id, payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't discharge this patient. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Discharge patient"
      description={admission ? `Ends ${admission.patientName}'s admission and produces a discharge summary.` : undefined}
      width="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Diagnosis summary">
          <TextArea rows={3} value={form.diagnosisSummary} onChange={(e) => set("diagnosisSummary", e.target.value)} />
        </Field>
        <Field label="Treatment summary">
          <TextArea rows={3} value={form.treatmentSummary} onChange={(e) => set("treatmentSummary", e.target.value)} />
        </Field>
        <Field label="Follow-up instructions">
          <TextArea rows={3} value={form.followUpInstructions} onChange={(e) => set("followUpInstructions", e.target.value)} />
        </Field>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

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
            {submitting ? "Discharging…" : "Discharge"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
