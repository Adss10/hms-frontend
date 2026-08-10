import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea } from "../../components/ui/Field.jsx";
import { recordNursingNote } from "../../lib/api/nursing.js";

export default function NursingNoteFormModal({ open, onClose, admissionId, onSaved }) {
  const [noteText, setNoteText] = useState("");
  const [error, setError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setNoteText("");
      setError(null);
      setSubmitError(null);
    }
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!noteText.trim()) {
      setError("Note text is required.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const saved = await recordNursingNote(admissionId, noteText.trim());
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't record this note. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add nursing note" description="Free-text note, timestamped and attributed automatically." width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Note" required error={error}>
          <TextArea rows={5} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Observations, care given, patient response…" />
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
            {submitting ? "Saving…" : "Add note"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
