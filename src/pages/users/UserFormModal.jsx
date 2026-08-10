import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { updateUser } from "../../lib/api/users.js";

// Edit-only: new accounts are created through the Staff module's combined
// "Add staff" flow (StaffFormModal, POST /staff with newUserEmail/newUserPassword),
// which creates the login and the Staff record together. A User created
// through a bare POST /user has no Staff row yet and stays invisible to this
// page's list/getById (both scoped to users with a Staff row in this
// hospital - see UserServiceImpl.getOwned), so this modal no longer offers
// a standalone "create" path.
const EMPTY_FORM = { email: "", firstName: "", lastName: "" };

function toFormState(user) {
  if (!user) return EMPTY_FORM;
  return { email: user.email ?? "", firstName: user.firstName ?? "", lastName: user.lastName ?? "" };
}

export default function UserFormModal({ open, onClose, user, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toFormState(user));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, user]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
    if (!form.firstName.trim()) next.firstName = "First name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.firstName)) next.firstName = "Letters and spaces only.";
    if (!form.lastName.trim()) next.lastName = "Last name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.lastName)) next.lastName = "Letters and spaces only.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const saved = await updateUser(user.id, { email: form.email, firstName: form.firstName, lastName: form.lastName });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this user. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit user" description={user?.email} width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" required error={errors.email}>
          <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="First name" required error={errors.firstName}>
            <TextInput value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
          </Field>
          <Field label="Last name" required error={errors.lastName}>
            <TextInput value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
          </Field>
        </div>

        {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
