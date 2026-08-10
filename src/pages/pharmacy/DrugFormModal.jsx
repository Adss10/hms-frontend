import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextInput } from "../../components/ui/Field.jsx";
import { createDrug, updateDrug } from "../../lib/api/pharmacy.js";

// Must match ghm.hms.enums.DrugForm exactly - the backend rejects anything
// else at JSON-deserialization time (400, before validation even runs).
const DRUG_FORMS = ["Tablet", "Syrup", "Injection", "Capsule", "Ointment", "Drops", "Inhaler"];

const EMPTY_FORM = {
  name: "",
  genericName: "",
  form: "",
  manufacturer: "",
  unit: "",
  unitPrice: "",
  reorderLevel: "",
  isActive: true,
};

function toFormState(drug) {
  if (!drug) return EMPTY_FORM;
  return {
    name: drug.name ?? "",
    genericName: drug.genericName ?? "",
    form: drug.form ?? "",
    manufacturer: drug.manufacturer ?? "",
    unit: drug.unit ?? "",
    unitPrice: drug.unitPrice ?? "",
    reorderLevel: drug.reorderLevel ?? "",
    isActive: drug.isActive ?? true,
  };
}

function toPayload(form) {
  return {
    name: form.name.trim(),
    genericName: form.genericName.trim() || undefined,
    form: form.form || undefined,
    manufacturer: form.manufacturer.trim() || undefined,
    unit: form.unit.trim() || undefined,
    unitPrice: form.unitPrice === "" ? undefined : Number(form.unitPrice),
    reorderLevel: form.reorderLevel === "" ? undefined : Number(form.reorderLevel),
    isActive: form.isActive,
  };
}

export default function DrugFormModal({ open, onClose, drug, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!drug;

  useEffect(() => {
    if (open) {
      setForm(toFormState(drug));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, drug]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Drug name is required.";
    if (form.unitPrice === "" || form.unitPrice === null) next.unitPrice = "Unit price is required.";
    else if (Number(form.unitPrice) < 0) next.unitPrice = "Unit price cannot be negative.";
    if (form.reorderLevel !== "" && Number(form.reorderLevel) < 0) next.reorderLevel = "Reorder level cannot be negative.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = toPayload(form);
      const saved = isEdit ? await updateDrug(drug.id, payload) : await createDrug(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this drug. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit drug" : "Add drug"}
      description={isEdit ? `Updating ${drug.name}` : "Add a new medicine to the catalog."}
      width="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Name" required error={errors.name}>
            <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Paracetamol 500mg" />
          </Field>
          <Field label="Generic name">
            <TextInput value={form.genericName} onChange={(e) => set("genericName", e.target.value)} />
          </Field>
          <Field label="Form">
            <Select value={form.form} onChange={(e) => set("form", e.target.value)}>
              <option value="">Select…</option>
              {DRUG_FORMS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Manufacturer">
            <TextInput value={form.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} />
          </Field>
          <Field label="Unit">
            <TextInput value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="strip, bottle, vial…" />
          </Field>
          <Field label="Unit price" required error={errors.unitPrice}>
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={form.unitPrice}
              onChange={(e) => set("unitPrice", e.target.value)}
            />
          </Field>
          <Field label="Reorder level" error={errors.reorderLevel}>
            <TextInput
              type="number"
              min="0"
              step="1"
              value={form.reorderLevel}
              onChange={(e) => set("reorderLevel", e.target.value)}
              placeholder="Trigger low-stock alerts below this"
            />
          </Field>
          <Field label="Status">
            <Select value={form.isActive ? "active" : "inactive"} onChange={(e) => set("isActive", e.target.value === "active")}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
        </div>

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
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Add drug"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
