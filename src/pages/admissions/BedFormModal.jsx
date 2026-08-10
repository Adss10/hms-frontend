import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { createBed } from "../../lib/api/admissions.js";

// Beds only support create + status-update + delete on the backend (no PUT to
// rename a bed - see BedController.java), so this modal is create-only.
export default function BedFormModal({ open, onClose, wardId, wardName, onSaved }) {
  const [bedNumber, setBedNumber] = useState("");
  const [error, setError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setBedNumber("");
      setError(null);
      setSubmitError(null);
    }
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!bedNumber.trim()) {
      setError("Bed number is required.");
      return;
    }
    setError(null);

    setSubmitting(true);
    try {
      const saved = await createBed(wardId, { bedNumber: bedNumber.trim() });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't add this bed. Check the number and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add bed" description={wardName ? `Adding a bed to ${wardName}` : undefined} width="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Bed number" required error={error}>
          <TextInput value={bedNumber} onChange={(e) => setBedNumber(e.target.value)} placeholder="A-101" autoFocus />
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
            {submitting ? "Adding…" : "Add bed"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
