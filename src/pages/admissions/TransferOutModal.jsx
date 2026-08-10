import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea } from "../../components/ui/Field.jsx";
import { transferOutAdmission } from "../../lib/api/admissions.js";

// Transferring OUT ends this admission (status -> Transferred) - it's for
// sending the patient to a different facility, not for moving beds within
// this hospital (see TransferBedModal for that).
export default function TransferOutModal({ open, onClose, admission, onSaved }) {
  const [transferNotes, setTransferNotes] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTransferNotes("");
      setError(null);
    }
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!transferNotes.trim()) {
      setError("Transfer notes are required.");
      return;
    }

    setSubmitting(true);
    try {
      const saved = await transferOutAdmission(admission.id, transferNotes.trim());
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't transfer this patient out. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transfer patient out"
      description={
        admission ? `Ends ${admission.patientName}'s admission and marks them transferred to another facility.` : undefined
      }
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Transfer notes" required error={error}>
          <TextArea
            rows={4}
            value={transferNotes}
            onChange={(e) => setTransferNotes(e.target.value)}
            placeholder="Destination facility, reason, and any handover details…"
          />
        </Field>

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
            className="rounded-lg bg-accent-rose px-4 py-2 text-sm font-medium text-white hover:bg-accent-rose/90 disabled:opacity-60"
          >
            {submitting ? "Transferring…" : "Transfer out"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
