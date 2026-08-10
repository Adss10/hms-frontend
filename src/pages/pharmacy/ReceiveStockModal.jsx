import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { receiveStock } from "../../lib/api/pharmacy.js";

const EMPTY_FORM = { batchNumber: "", expiryDate: "", quantityReceived: "", unitCost: "" };

export default function ReceiveStockModal({ open, onClose, drug, onSaved }) {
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

  function validate() {
    const next = {};
    if (!form.batchNumber.trim()) next.batchNumber = "Batch number is required.";
    if (!form.expiryDate) next.expiryDate = "Expiry date is required.";
    else if (new Date(form.expiryDate) <= new Date()) next.expiryDate = "Expiry date must be in the future.";
    if (form.quantityReceived === "" || Number(form.quantityReceived) < 1)
      next.quantityReceived = "Quantity received must be at least 1.";
    if (form.unitCost !== "" && Number(form.unitCost) < 0) next.unitCost = "Unit cost cannot be negative.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        batchNumber: form.batchNumber.trim(),
        expiryDate: form.expiryDate,
        quantityReceived: Number(form.quantityReceived),
        unitCost: form.unitCost === "" ? undefined : Number(form.unitCost),
      };
      const saved = await receiveStock(drug.id, payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't record this stock batch. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Receive stock"
      description={drug ? `Record a new batch for ${drug.name}.` : ""}
      width="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Batch number" required error={errors.batchNumber}>
          <TextInput value={form.batchNumber} onChange={(e) => set("batchNumber", e.target.value)} placeholder="BATCH-A1" />
        </Field>
        <Field label="Expiry date" required error={errors.expiryDate}>
          <TextInput type="date" value={form.expiryDate} onChange={(e) => set("expiryDate", e.target.value)} />
        </Field>
        <Field label="Quantity received" required error={errors.quantityReceived}>
          <TextInput
            type="number"
            min="1"
            step="1"
            value={form.quantityReceived}
            onChange={(e) => set("quantityReceived", e.target.value)}
          />
        </Field>
        <Field label="Unit cost" error={errors.unitCost}>
          <TextInput type="number" min="0" step="0.01" value={form.unitCost} onChange={(e) => set("unitCost", e.target.value)} />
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
            {submitting ? "Recording…" : "Receive stock"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
