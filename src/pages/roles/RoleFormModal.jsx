import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextInput } from "../../components/ui/Field.jsx";
import { createRole, updateRole } from "../../lib/api/roles.js";

const EMPTY_FORM = { name: "", type: "Administrative" };

export default function RoleFormModal({ open, onClose, role, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!role;

  useEffect(() => {
    if (open) {
      setForm(role ? { name: role.name, type: role.type } : EMPTY_FORM);
      setError(null);
    }
  }, [open, role]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError("Role name is required.");
    if (!/^[A-Za-z]+([_ @][A-Za-z]+)*$/.test(form.name)) return setError("Letters only, with spaces/underscores between words.");

    setSubmitting(true);
    setError(null);
    try {
      const saved = isEdit ? await updateRole(role.id, form) : await createRole(form);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save this role.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit role" : "Create role"} width="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name" required>
          <TextInput value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Ward Nurse" />
        </Field>
        <Field label="Type">
          <Select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
            <option value="System">System</option>
            <option value="Clinical">Clinical</option>
            <option value="Administrative">Administrative</option>
          </Select>
        </Field>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create role"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
