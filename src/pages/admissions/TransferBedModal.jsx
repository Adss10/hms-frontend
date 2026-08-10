import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import { transferBedAdmission } from "../../lib/api/admissions.js";
import WardBedSelect from "./WardBedSelect.jsx";

export default function TransferBedModal({ open, onClose, admission, onSaved }) {
  const [wardId, setWardId] = useState(null);
  const [bedId, setBedId] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setWardId(null);
      setBedId(null);
      setError(null);
    }
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!bedId) {
      setError("Pick a bed to transfer this patient to.");
      return;
    }
    if (bedId === admission.bedId) {
      setError("Pick a different bed - the patient is already in this one.");
      return;
    }

    setSubmitting(true);
    try {
      const saved = await transferBedAdmission(admission.id, bedId);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't transfer this patient. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transfer bed"
      description={admission ? `Move ${admission.patientName} to a different bed within this hospital.` : undefined}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <WardBedSelect
          wardId={wardId}
          bedId={bedId}
          onWardChange={(id) => {
            setWardId(id);
            setBedId(null);
          }}
          onBedChange={setBedId}
          wardLabel="New ward"
          bedLabel="New bed"
        />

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
            {submitting ? "Transferring…" : "Transfer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
