import { useEffect, useState } from "react";
import Modal from "./Modal.jsx";
import Field, { Select, TextArea, TextInput } from "./Field.jsx";

// A required select with no blank "—" option (see the render below) can't
// actually hold "" as a value - the browser silently displays its first
// <option> instead while React's bound value stays out of sync with what's
// on screen, so a user who doesn't re-touch the dropdown (because it
// already visually shows a value) submits "" and hits a false "required"
// error. Falling back to the first option keeps the bound state consistent
// with what's actually rendered.
function emptyValueFor(f) {
  if (f.type === "checkbox") return false;
  if (f.type === "select" && f.required && f.options?.length) return f.options[0];
  return "";
}

function initialStateFrom(fields, record) {
  const state = {};
  for (const f of fields) {
    if (record) {
      // Most fields map 1:1 onto a record property, but a few (e.g. a time
      // input backed by a full ISO datetime on the record) need to derive
      // their pre-fill value instead of reading it directly.
      state[f.name] = f.fromRecord ? f.fromRecord(record) : record[f.name] ?? emptyValueFor(f);
    } else {
      state[f.name] = f.defaultValue ?? emptyValueFor(f);
    }
  }
  return state;
}

export default function SubResourceFormModal({ open, onClose, title, fields, record, onSubmit }) {
  const [values, setValues] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(initialStateFrom(fields, record));
      setError(null);
    }
  }, [open, record, fields]);

  function set(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !values[f.name]) {
        setError(`${f.label} is required.`);
        return;
      }
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = { ...values };
      for (const key of Object.keys(payload)) {
        if (payload[key] === "") payload[key] = undefined;
      }
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {fields.map((f) => (
          <Field key={f.name} label={f.label} required={f.required}>
            {f.type === "select" ? (
              <Select value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                {!f.required ? <option value="">—</option> : null}
                {f.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {f.optionLabels?.[opt] ?? opt}
                  </option>
                ))}
              </Select>
            ) : f.type === "textarea" ? (
              <TextArea rows={3} value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
            ) : f.type === "checkbox" ? (
              <input
                type="checkbox"
                checked={!!values[f.name]}
                onChange={(e) => set(f.name, e.target.checked)}
                className="h-4 w-4 rounded border-ink-950/20 text-brand-500 focus:ring-brand-500"
              />
            ) : (
              <TextInput
                type={f.type ?? "text"}
                value={values[f.name] ?? ""}
                onChange={(e) => set(f.name, e.target.value)}
                placeholder={f.placeholder}
              />
            )}
          </Field>
        ))}

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

        <div className="flex justify-end gap-2 pt-1">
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
            {submitting ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
