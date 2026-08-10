import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { refundPayment } from "../../lib/api/billing.js";

export default function RefundFormModal({ open, onClose, invoiceId, payment, onSaved }) {
  const [form, setForm] = useState({ amount: "", reason: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const refundable = payment ? Number(payment.netAmount) : 0;

  useEffect(() => {
    if (open) {
      setForm({ amount: "", reason: "" });
      setError(null);
    }
  }, [open, payment?.id]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (amount > refundable) {
      setError(`Amount cannot exceed the refundable amount of ${refundable.toFixed(2)} for this payment.`);
      return;
    }
    if (!form.reason.trim()) {
      setError("A reason is required for a refund.");
      return;
    }

    setSubmitting(true);
    try {
      const saved = await refundPayment(invoiceId, payment.id, { amount, reason: form.reason.trim() });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't process this refund. Check the amount and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Refund payment"
      description={payment ? `Payment of ${Number(payment.amount).toFixed(2)} (${payment.method}) · refundable ${refundable.toFixed(2)}` : ""}
      width="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Amount" required>
          <TextInput
            type="number"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={(e) => set("amount", e.target.value)}
          />
        </Field>
        <Field label="Reason" required>
          <TextArea rows={2} value={form.reason} onChange={(e) => set("reason", e.target.value)} />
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
            {submitting ? "Processing…" : "Process refund"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
