import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextInput } from "../../components/ui/Field.jsx";
import { createInventoryItem, updateInventoryItem } from "../../lib/api/inventory.js";

// Matches ghm.hms.enums.InventoryItemCategory exactly.
export const ITEM_CATEGORIES = ["Consumable", "Surgical", "ProtectiveEquipment", "Stationery", "Other"];

const EMPTY_FORM = { name: "", category: "", unit: "", reorderLevel: "0", isActive: true };

function toFormState(item) {
  if (!item) return EMPTY_FORM;
  return {
    name: item.name ?? "",
    category: item.category ?? "",
    unit: item.unit ?? "",
    reorderLevel: item.reorderLevel != null ? String(item.reorderLevel) : "0",
    isActive: item.isActive ?? true,
  };
}

export default function InventoryItemFormModal({ open, onClose, item, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!item;

  useEffect(() => {
    if (open) {
      setForm(toFormState(item));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, item]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Item name is required.";
    if (!form.category) next.category = "Category is required.";
    if (!form.unit.trim()) next.unit = "Unit is required.";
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
      const payload = {
        name: form.name.trim(),
        category: form.category,
        unit: form.unit.trim(),
        reorderLevel: form.reorderLevel === "" ? 0 : Number(form.reorderLevel),
        isActive: form.isActive,
      };
      const saved = isEdit ? await updateInventoryItem(item.id, payload) : await createInventoryItem(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this item. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit inventory item" : "New inventory item"}
      description={isEdit ? `Updating ${item.name}` : "Add a new supply to the catalog."}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name" required error={errors.name}>
          <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Surgical Gloves (Box of 100)" />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Category" required error={errors.category}>
            <Select value={form.category} onChange={(e) => set("category", e.target.value)}>
              <option value="">Select…</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Unit" required error={errors.unit}>
            <TextInput value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="e.g. Box, Piece" />
          </Field>
        </div>
        <Field label="Reorder level" error={errors.reorderLevel}>
          <TextInput
            type="number"
            min="0"
            value={form.reorderLevel}
            onChange={(e) => set("reorderLevel", e.target.value)}
          />
        </Field>
        {isEdit ? (
          <label className="flex items-center gap-2 text-sm font-medium text-ink-800">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
              className="h-4 w-4 rounded border-ink-950/20 text-brand-500 focus:ring-brand-500"
            />
            Active
          </label>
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
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create item"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
