import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { createPlatformUser, updatePlatformUser } from "../../lib/api/platform.js";

const EMPTY_FORM = { email: "", password: "", firstName: "", lastName: "" };
const PASSWORD_HINT = "8+ characters, with an uppercase letter, lowercase letter, number, and symbol (@#$%^&+=).";

function toFormState(user) {
  if (!user) return EMPTY_FORM;
  return { email: user.email ?? "", password: "", firstName: user.firstName ?? "", lastName: user.lastName ?? "" };
}

export default function PlatformUserFormModal({ open, onClose, user, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!user;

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
    if (!isEdit) {
      if (!form.password) next.password = "Password is required.";
      else if (!/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=])\S{8,}$/.test(form.password)) next.password = PASSWORD_HINT;
    }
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
      const saved = isEdit
        ? await updatePlatformUser(user.id, { email: form.email, firstName: form.firstName, lastName: form.lastName })
        : await createPlatformUser(form);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this platform admin. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit platform admin" : "Add platform admin"}
      description={isEdit ? user.email : "Creates a new platform-operator account, separate from any hospital."}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" required error={errors.email}>
          <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </Field>

        {!isEdit ? (
          <Field label="Password" required error={errors.password || undefined}>
            <TextInput type="password" value={form.password} onChange={(e) => set("password", e.target.value)} />
            {!errors.password ? <span className="mt-1 block text-xs text-ink-800/40">{PASSWORD_HINT}</span> : null}
          </Field>
        ) : null}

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
          <button type="submit" disabled={submitting} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-60">
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create admin"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
