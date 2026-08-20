import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { approveInsuranceClaim } from "../../lib/api/insuranceClaims.js";

export default function InsuranceClaimApproveModal({ open, onClose, claim, onSaved }) {
  const [form, setForm] = useState({ approvedAmount: "", notes: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && claim) {
      setForm({ approvedAmount: String(claim.claimedAmount ?? ""), notes: "" });
      setError(null);
    }
  }, [open, claim]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    const approvedAmount = Number(form.approvedAmount);
    if (form.approvedAmount === "" || approvedAmount < 0) {
      setError("Enter a valid approved amount.");
      return;
    }

    setSubmitting(true);
    try {
      const saved = await approveInsuranceClaim(claim.id, { approvedAmount, notes: form.notes.trim() || undefined });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't approve this claim.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Approve claim"
      description={claim ? `Claimed amount: ${Number(claim.claimedAmount).toFixed(2)}` : ""}
      width="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Approved amount" required>
          <TextInput type="number" min="0" step="0.01" value={form.approvedAmount} onChange={(e) => set("approvedAmount", e.target.value)} />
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
            {submitting ? "Approving…" : "Approve claim"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
