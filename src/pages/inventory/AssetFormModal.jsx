import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextInput } from "../../components/ui/Field.jsx";
import { createAsset, updateAsset } from "../../lib/api/inventory.js";

// Matches ghm.hms.enums.AssetCategory exactly.
export const ASSET_CATEGORIES = ["Equipment", "Furniture", "IT", "Vehicle", "Other"];

const EMPTY_FORM = { assetName: "", category: "", departmentId: "", serialNumber: "", purchaseDate: "" };

function toFormState(asset) {
  if (!asset) return EMPTY_FORM;
  return {
    assetName: asset.assetName ?? "",
    category: asset.category ?? "",
    departmentId: asset.departmentId != null ? String(asset.departmentId) : "",
    serialNumber: asset.serialNumber ?? "",
    purchaseDate: asset.purchaseDate ?? "",
  };
}

export default function AssetFormModal({ open, onClose, asset, departments, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!asset;

  useEffect(() => {
    if (open) {
      setForm(toFormState(asset));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, asset]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.assetName.trim()) next.assetName = "Asset name is required.";
    if (!form.category) next.category = "Category is required.";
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
        assetName: form.assetName.trim(),
        category: form.category,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        serialNumber: form.serialNumber.trim() || null,
        purchaseDate: form.purchaseDate || null,
      };
      const saved = isEdit ? await updateAsset(asset.id, payload) : await createAsset(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this asset. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit asset" : "New asset"}
      description={isEdit ? `Updating ${asset.assetName}` : "Register a new fixed asset."}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Asset name" required error={errors.assetName}>
          <TextInput value={form.assetName} onChange={(e) => set("assetName", e.target.value)} placeholder="e.g. Ventilator Unit A1" />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Category" required error={errors.category}>
            <Select value={form.category} onChange={(e) => set("category", e.target.value)}>
              <option value="">Select…</option>
              {ASSET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Department">
            <Select value={form.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
              <option value="">Unassigned</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.departmentName}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Serial number">
            <TextInput value={form.serialNumber} onChange={(e) => set("serialNumber", e.target.value)} placeholder="Unique per hospital, optional" />
          </Field>
          <Field label="Purchase date">
            <TextInput type="date" value={form.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} />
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
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create asset"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
