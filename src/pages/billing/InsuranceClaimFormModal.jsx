import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { createInsuranceClaim, updateInsuranceClaim } from "../../lib/api/insuranceClaims.js";

function emptyForm(claim) {
  if (claim) {
    return {
      insuranceProvider: claim.insuranceProvider ?? "",
      policyNumber: claim.policyNumber ?? "",
      claimedAmount: claim.claimedAmount != null ? String(claim.claimedAmount) : "",
      notes: claim.notes ?? "",
    };
  }
  return { insuranceProvider: "", policyNumber: "", claimedAmount: "", notes: "" };
}

// claim = null -> create a new Draft claim for `patient`. claim = an
// existing (Draft-only) claim -> edit it in place instead - the backend
// rejects edits once it's left Draft, same guard as Invoice's "editable
// only while Unpaid".
export default function InsuranceClaimFormModal({ open, onClose, patient, claim, onSaved }) {
  const [form, setForm] = useState(() => emptyForm(claim));
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(emptyForm(claim));
      setError(null);
    }
  }, [open, patient, claim]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!claim && !patient) return;
    setError(null);

    if (!form.insuranceProvider.trim() || !form.policyNumber.trim()) {
      setError("Insurance provider and policy number are required.");
      return;
    }
    const claimedAmount = Number(form.claimedAmount);
    if (!claimedAmount || claimedAmount <= 0) {
      setError("Enter a claimed amount greater than zero.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        insuranceProvider: form.insuranceProvider.trim(),
        policyNumber: form.policyNumber.trim(),
        claimedAmount,
        notes: form.notes.trim() || undefined,
      };
      const saved = claim ? await updateInsuranceClaim(claim.id, payload) : await createInsuranceClaim({ patientId: patient.id, ...payload });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save this claim. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={claim ? "Edit insurance claim" : "File insurance claim"}
      description={patient ? `For ${patient.firstName} ${patient.lastName} (${patient.mrn})` : ""}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Insurance provider" required>
          <TextInput value={form.insuranceProvider} onChange={(e) => set("insuranceProvider", e.target.value)} />
        </Field>
        <Field label="Policy number" required>
          <TextInput value={form.policyNumber} onChange={(e) => set("policyNumber", e.target.value)} />
        </Field>
        <Field label="Claimed amount" required>
          <TextInput
            type="number"
            min="0.01"
            step="0.01"
            value={form.claimedAmount}
            onChange={(e) => set("claimedAmount", e.target.value)}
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
            {submitting ? "Saving…" : claim ? "Save changes" : "File claim"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
