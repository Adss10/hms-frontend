import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import { createLabTest, updateLabTest } from "../../lib/api/laboratory.js";

const EMPTY_FORM = {
  testName: "",
  category: "",
  sampleType: "",
  unit: "",
  referenceRange: "",
  price: "",
  isActive: true,
};

function toFormState(test) {
  if (!test) return EMPTY_FORM;
  return {
    testName: test.testName ?? "",
    category: test.category ?? "",
    sampleType: test.sampleType ?? "",
    unit: test.unit ?? "",
    referenceRange: test.referenceRange ?? "",
    price: test.price ?? "",
    isActive: test.isActive ?? true,
  };
}

export default function LabTestFormModal({ open, onClose, labTest, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!labTest;

  useEffect(() => {
    if (open) {
      setForm(toFormState(labTest));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, labTest]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.testName.trim()) next.testName = "Test name is required.";
    if (form.price === "" || form.price === null) next.price = "Price is required.";
    else if (Number(form.price) < 0) next.price = "Price cannot be negative.";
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
        testName: form.testName.trim(),
        category: form.category.trim() || undefined,
        sampleType: form.sampleType.trim() || undefined,
        unit: form.unit.trim() || undefined,
        referenceRange: form.referenceRange.trim() || undefined,
        price: Number(form.price),
        isActive: form.isActive,
      };
      const saved = isEdit ? await updateLabTest(labTest.id, payload) : await createLabTest(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this test. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit lab test" : "Add lab test"}
      description={isEdit ? `Updating ${labTest.testName}` : "Add a new test to the hospital's catalog."}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Test name" required error={errors.testName}>
          <TextInput value={form.testName} onChange={(e) => set("testName", e.target.value)} placeholder="e.g. Complete Blood Count" />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Category">
            <TextInput value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="e.g. Hematology" />
          </Field>
          <Field label="Sample type">
            <TextInput value={form.sampleType} onChange={(e) => set("sampleType", e.target.value)} placeholder="e.g. Blood" />
          </Field>
          <Field label="Unit">
            <TextInput value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="e.g. cells/uL" />
          </Field>
          <Field label="Price" required error={errors.price}>
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </Field>
        </div>

        <Field label="Reference range">
          <TextArea rows={2} value={form.referenceRange} onChange={(e) => set("referenceRange", e.target.value)} placeholder="e.g. 4500-11000" />
        </Field>

        <Field label="Status">
          <Select value={form.isActive ? "active" : "inactive"} onChange={(e) => set("isActive", e.target.value === "active")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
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
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Add test"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
