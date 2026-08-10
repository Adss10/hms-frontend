import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextInput } from "../../components/ui/Field.jsx";
import { createWard, updateWard } from "../../lib/api/admissions.js";

// Must match ghm.hms.enums.WardType exactly - the backend rejects anything
// else at JSON-deserialization time (400, before validation even runs).
const WARD_TYPES = ["General", "ICU", "Maternity", "Pediatric", "Isolation", "Surgical"];

const EMPTY_FORM = { name: "", wardType: "", floorNumber: "", isActive: true };

function toFormState(ward) {
  if (!ward) return EMPTY_FORM;
  return {
    name: ward.name ?? "",
    wardType: ward.wardType ?? "",
    floorNumber: ward.floorNumber ?? "",
    isActive: ward.isActive ?? true,
  };
}

export default function WardFormModal({ open, onClose, ward, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!ward;

  useEffect(() => {
    if (open) {
      setForm(toFormState(ward));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, ward]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Ward name is required.";
    if (!form.wardType) next.wardType = "Ward type is required.";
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
        name: form.name.trim(),
        wardType: form.wardType,
        floorNumber: form.floorNumber === "" ? undefined : Number(form.floorNumber),
        isActive: form.isActive,
      };
      const saved = isEdit ? await updateWard(ward.id, payload) : await createWard(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this ward. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit ward" : "Add ward"}
      description={isEdit ? `Updating ${ward.name}` : "Create a new ward for this hospital."}
      width="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Ward name" required error={errors.name}>
          <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ward A" />
        </Field>
        <Field label="Ward type" required error={errors.wardType}>
          <Select value={form.wardType} onChange={(e) => set("wardType", e.target.value)}>
            <option value="">Select…</option>
            {WARD_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Floor number">
          <TextInput
            type="number"
            value={form.floorNumber}
            onChange={(e) => set("floorNumber", e.target.value)}
            placeholder="1"
          />
        </Field>
        {isEdit ? (
          <Field label="Status">
            <Select value={form.isActive ? "active" : "inactive"} onChange={(e) => set("isActive", e.target.value === "active")}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
        ) : null}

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
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Add ward"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
