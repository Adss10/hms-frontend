import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import {
  MEDICATION_ADMIN_STATUSES,
  listPrescriptionItemsForPatient,
  recordMedicationAdministration,
} from "../../lib/api/nursing.js";

// A nurse can only chart administration of something actually prescribed —
// prescriptionItemId is required and must belong to the admitted patient
// (the backend re-validates this; see MedicationAdministrationServiceImpl).
// There's no single "active prescription items for a patient" endpoint, so
// we fan out via listPrescriptionItemsForPatient (patient history -> each
// prescription -> its items) and offer a dropdown built from that. If the
// lookup comes back empty (or a nurse needs to chart against an item that
// lookup didn't surface for some reason) a manual numeric ID fallback is
// available too.
export default function MedicationAdministrationFormModal({ open, onClose, admissionId, patientId, onSaved }) {
  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState(null);
  const [manualEntry, setManualEntry] = useState(false);

  const [prescriptionItemId, setPrescriptionItemId] = useState("");
  const [status, setStatus] = useState("Given");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPrescriptionItemId("");
    setStatus("Given");
    setRemarks("");
    setError(null);
    setSubmitError(null);

    // Without a resolved patientId (e.g. the caller lacks ADMISSION_READ, so
    // AdmissionNursingSection never learned the patient) there's nothing to
    // look up items for — fall back straight to manual ID entry.
    if (!patientId) {
      setManualEntry(true);
      setItems([]);
      setItemsLoading(false);
      setItemsError(null);
      return;
    }

    setManualEntry(false);
    let cancelled = false;
    setItemsLoading(true);
    setItemsError(null);
    listPrescriptionItemsForPatient(patientId)
      .then((res) => {
        if (!cancelled) setItems(res);
      })
      .catch(() => {
        if (!cancelled) setItemsError("Couldn't load this patient's prescription items — you can still enter one by ID.");
      })
      .finally(() => {
        if (!cancelled) setItemsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, patientId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!prescriptionItemId) {
      setError("Select (or enter) a prescription item.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const saved = await recordMedicationAdministration(admissionId, {
        prescriptionItemId: Number(prescriptionItemId),
        status,
        remarks: remarks.trim() || undefined,
      });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't record this administration. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chart medication administration"
      description="Links to a specific prescribed item — status and outcome are recorded together."
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Prescription item" required error={error}>
          {manualEntry ? (
            <TextInput
              type="number"
              placeholder="Prescription item ID"
              value={prescriptionItemId}
              onChange={(e) => setPrescriptionItemId(e.target.value)}
            />
          ) : itemsLoading ? (
            <p className="text-sm text-ink-800/40">Loading prescribed items…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-ink-800/50">No prescription items found for this patient.</p>
          ) : (
            <Select value={prescriptionItemId} onChange={(e) => setPrescriptionItemId(e.target.value)}>
              <option value="">Select an item…</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.medicineName}
                  {item.dosage ? ` · ${item.dosage}` : ""}
                  {item.frequency ? ` · ${item.frequency}` : ""} (Rx #{item.prescriptionId} · {item.prescriptionStatus})
                </option>
              ))}
            </Select>
          )}
          {itemsError ? <p className="mt-1 text-xs text-accent-amber">{itemsError}</p> : null}
          {patientId ? (
            <button
              type="button"
              onClick={() => {
                setManualEntry((m) => !m);
                setPrescriptionItemId("");
              }}
              className="mt-1.5 text-xs font-medium text-brand-700 hover:underline"
            >
              {manualEntry ? "Choose from list instead" : "Enter prescription item ID manually"}
            </button>
          ) : (
            <p className="mt-1.5 text-xs text-ink-800/40">Patient context unavailable — enter the prescription item ID directly.</p>
          )}
        </Field>

        <Field label="Status" required>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            {MEDICATION_ADMIN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Remarks">
          <TextArea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. Refused due to nausea" />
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
            {submitting ? "Saving…" : "Chart administration"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
