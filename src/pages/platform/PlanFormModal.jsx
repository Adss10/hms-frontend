import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { createPlan, updatePlan } from "../../lib/api/platform.js";

const EMPTY_FORM = { name: "", description: "", maxStaff: "", maxDoctors: "", maxPatients: "", priceMonthly: "", isActive: true };

function toFormState(plan) {
  if (!plan) return EMPTY_FORM;
  return {
    name: plan.name ?? "",
    description: plan.description ?? "",
    maxStaff: plan.maxStaff ?? "",
    maxDoctors: plan.maxDoctors ?? "",
    maxPatients: plan.maxPatients ?? "",
    priceMonthly: plan.priceMonthly ?? "",
    isActive: plan.isActive ?? true,
  };
}

export default function PlanFormModal({ open, onClose, plan, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!plan;

  useEffect(() => {
    if (open) {
      setForm(toFormState(plan));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, plan]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) next.name = "Name must be at least 2 characters.";
    if (form.priceMonthly === "" || Number(form.priceMonthly) < 0) next.priceMonthly = "Enter a monthly price of 0 or more.";
    for (const key of ["maxStaff", "maxDoctors", "maxPatients"]) {
      if (form[key] !== "" && Number(form[key]) < 0) next[key] = "Must be zero or more.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    const payload = {
      name: form.name,
      description: form.description || undefined,
      maxStaff: form.maxStaff === "" ? null : Number(form.maxStaff),
      maxDoctors: form.maxDoctors === "" ? null : Number(form.maxDoctors),
      maxPatients: form.maxPatients === "" ? null : Number(form.maxPatients),
      priceMonthly: Number(form.priceMonthly),
      isActive: form.isActive,
    };

    setSubmitting(true);
    try {
      isEdit ? await updatePlan(plan.id, payload) : await createPlan(payload);
      onSaved?.();
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this plan. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit plan" : "Create plan"} description="Leave a limit blank for unlimited." width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Plan name" required error={errors.name}>
          <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Description">
          <TextArea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Max staff" error={errors.maxStaff}>
            <TextInput type="number" min="0" value={form.maxStaff} onChange={(e) => set("maxStaff", e.target.value)} placeholder="Unlimited" />
          </Field>
          <Field label="Max doctors" error={errors.maxDoctors}>
            <TextInput type="number" min="0" value={form.maxDoctors} onChange={(e) => set("maxDoctors", e.target.value)} placeholder="Unlimited" />
          </Field>
          <Field label="Max patients" error={errors.maxPatients}>
            <TextInput type="number" min="0" value={form.maxPatients} onChange={(e) => set("maxPatients", e.target.value)} placeholder="Unlimited" />
          </Field>
        </div>

        <Field label="Monthly price (INR)" required error={errors.priceMonthly}>
          <TextInput type="number" min="0" step="0.01" value={form.priceMonthly} onChange={(e) => set("priceMonthly", e.target.value)} />
        </Field>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
          Active (available to assign to hospitals)
        </label>

        {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-60">
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create plan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
