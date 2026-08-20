import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { createDepartment, updateDepartment } from "../../lib/api/departments.js";

const EMPTY_FORM = { departmentName: "", specialty: "" };

function toFormState(department) {
  if (!department) return EMPTY_FORM;
  return {
    departmentName: department.departmentName ?? "",
    specialty: department.specialty ?? "",
  };
}

export default function DepartmentFormModal({ open, onClose, department, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!department;

  useEffect(() => {
    if (open) {
      setForm(toFormState(department));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, department]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.departmentName.trim()) next.departmentName = "Department name is required.";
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
        departmentName: form.departmentName.trim(),
        specialty: form.specialty.trim() || undefined,
      };
      const saved = isEdit ? await updateDepartment(department.id, payload) : await createDepartment(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this department. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit department" : "Add department"}
      description={isEdit ? `Updating ${department.departmentName}` : "Create a new department for this hospital."}
      width="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Department name" required error={errors.departmentName}>
          <TextInput
            value={form.departmentName}
            onChange={(e) => set("departmentName", e.target.value)}
            placeholder="Cardiology"
          />
        </Field>
        <Field label="Specialty">
          <TextInput value={form.specialty} onChange={(e) => set("specialty", e.target.value)} placeholder="Heart & vascular care" />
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
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Add department"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
