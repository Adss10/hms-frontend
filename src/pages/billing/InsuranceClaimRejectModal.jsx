import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea } from "../../components/ui/Field.jsx";
import { rejectInsuranceClaim } from "../../lib/api/insuranceClaims.js";

export default function InsuranceClaimRejectModal({ open, onClose, claim, onSaved }) {
  const [notes, setNotes] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setNotes("");
      setError(null);
    }
  }, [open, claim]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const saved = await rejectInsuranceClaim(claim.id, { notes: notes.trim() || undefined });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't reject this claim.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Reject claim" width="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Reason">
          <TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why the insurer rejected this claim (optional)" />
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
            className="rounded-lg bg-accent-rose px-4 py-2 text-sm font-medium text-white hover:bg-accent-rose/90 disabled:opacity-60"
          >
            {submitting ? "Rejecting…" : "Reject claim"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
