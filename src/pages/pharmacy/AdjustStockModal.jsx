import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { adjustStock } from "../../lib/api/pharmacy.js";

export default function AdjustStockModal({ open, onClose, drugId, batch, onSaved }) {
  const [quantityAvailable, setQuantityAvailable] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setQuantityAvailable(batch ? String(batch.quantityAvailable) : "");
      setReason("");
      setErrors({});
      setSubmitError(null);
    }
  }, [open, batch]);

  function validate() {
    const next = {};
    if (quantityAvailable === "" || Number(quantityAvailable) < 0) next.quantityAvailable = "Enter a quantity of 0 or more.";
    if (!reason.trim()) next.reason = "A reason is required for a stock adjustment.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const saved = await adjustStock(drugId, batch.id, {
        quantityAvailable: Number(quantityAvailable),
        reason: reason.trim(),
      });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't adjust this batch. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Adjust stock"
      description={batch ? `Batch ${batch.batchNumber} - currently ${batch.quantityAvailable} available.` : ""}
      width="max-w-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="New available quantity" required error={errors.quantityAvailable}>
          <TextInput
            type="number"
            min="0"
            step="1"
            value={quantityAvailable}
            onChange={(e) => setQuantityAvailable(e.target.value)}
          />
        </Field>
        <Field label="Reason" required error={errors.reason}>
          <TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. physical count, damaged units removed…" />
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
            {submitting ? "Saving…" : "Save adjustment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
