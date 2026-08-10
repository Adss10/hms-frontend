import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { enterLabResult } from "../../lib/api/laboratory.js";

const EMPTY_FORM = { resultValue: "", resultUnit: "", abnormalFlag: false, notes: "" };

export default function LabResultEntryModal({ open, onClose, orderId, item, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        resultValue: "",
        resultUnit: item?.testName ? "" : "",
        abnormalFlag: false,
        notes: "",
      });
      setError(null);
    }
  }, [open, item]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!form.resultValue.trim()) {
      setError("Result value is required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        resultValue: form.resultValue.trim(),
        resultUnit: form.resultUnit.trim() || undefined,
        abnormalFlag: form.abnormalFlag,
        notes: form.notes.trim() || undefined,
      };
      const saved = await enterLabResult(orderId, item.id, payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save this result. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!item) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enter result"
      description={`${item.testName}${item.sampleType ? ` · ${item.sampleType} sample` : ""}`}
      width="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {item.referenceRangeSnapshot ? (
          <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-ink-800/60">
            Reference range: {item.referenceRangeSnapshot}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Result value" required>
            <TextInput value={form.resultValue} onChange={(e) => set("resultValue", e.target.value)} autoFocus />
          </Field>
          <Field label="Unit">
            <TextInput value={form.resultUnit} onChange={(e) => set("resultUnit", e.target.value)} />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-sm text-ink-800">
          <input
            type="checkbox"
            checked={form.abnormalFlag}
            onChange={(e) => set("abnormalFlag", e.target.checked)}
            className="h-4 w-4 rounded border-ink-950/20"
          />
          Flag as abnormal
        </label>

        <Field label="Notes">
          <TextArea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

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
            {submitting ? "Saving…" : "Save result"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
