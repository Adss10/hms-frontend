import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { createHospital } from "../../lib/api/platform.js";

const EMPTY_FORM = { name: "", email: "", phone: "", address: "", licenseNo: "" };

export default function HospitalFormModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setErrors({});
      setSubmitError(null);
    }
  }, [open]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) next.name = "Name must be at least 2 characters.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
    if (form.phone && !/^[0-9+\- ]{7,15}$/.test(form.phone)) next.phone = "Enter a valid phone number.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await createHospital({
        name: form.name,
        email: form.email || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
        licenseNo: form.licenseNo || undefined,
      });
      onSaved?.();
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't create this hospital. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create hospital" description="Onboard a new tenant hospital onto the platform." width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Hospital name" required error={errors.name}>
          <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Contact email" error={errors.email}>
          <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <TextInput value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 555 123 4567" />
        </Field>
        <Field label="Address">
          <TextInput value={form.address} onChange={(e) => set("address", e.target.value)} />
        </Field>
        <Field label="License number">
          <TextInput value={form.licenseNo} onChange={(e) => set("licenseNo", e.target.value)} />
        </Field>

        {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-60">
            {submitting ? "Creating…" : "Create hospital"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
