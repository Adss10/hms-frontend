import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import { collectPayment } from "../../lib/api/billing.js";

// Matches ghm.hms.enums.PaymentMethod.
const PAYMENT_METHODS = ["Cash", "Card", "BankTransfer", "Online", "Insurance"];

export default function PaymentFormModal({ open, onClose, invoice, onSaved }) {
  const [form, setForm] = useState({ amount: "", method: "Cash", referenceNumber: "", notes: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const balance = invoice ? Number(invoice.balanceAmount) : 0;

  useEffect(() => {
    if (open) {
      setForm({ amount: balance > 0 ? balance.toFixed(2) : "", method: "Cash", referenceNumber: "", notes: "" });
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invoice?.id]);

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
    if (amount > balance) {
      setError(`Amount cannot exceed the outstanding balance of ${balance.toFixed(2)}.`);
      return;
    }

    setSubmitting(true);
    try {
      const saved = await collectPayment(invoice.id, {
        amount,
        method: form.method,
        referenceNumber: form.referenceNumber.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't record this payment. Check the amount and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record payment"
      description={invoice ? `${invoice.invoiceNumber} · outstanding balance ${balance.toFixed(2)}` : ""}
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
        <Field label="Method" required>
          <Select value={form.method} onChange={(e) => set("method", e.target.value)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Reference number">
          <TextInput
            value={form.referenceNumber}
            onChange={(e) => set("referenceNumber", e.target.value)}
            placeholder="Receipt / transaction ref"
          />
        </Field>
        <Field label="Notes">
          <TextArea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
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
            {submitting ? "Recording…" : "Record payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
