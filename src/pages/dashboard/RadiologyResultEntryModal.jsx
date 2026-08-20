import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { enterRadiologyResult } from "../../lib/api/radiology.js";

const EMPTY_FORM = { findings: "", reportUrl: "" };

export default function RadiologyResultEntryModal({ open, onClose, order, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setError(null);
    }
  }, [open, order]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!form.findings.trim()) {
      setError("Findings are required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        findings: form.findings.trim(),
        reportUrl: form.reportUrl.trim() || undefined,
      };
      const saved = await enterRadiologyResult(order.orderId, payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save this result. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!order) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enter result"
      description={`${order.modality} · ${order.patientName || `Patient #${order.patientId}`}`}
      width="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Findings" required>
          <TextArea rows={4} value={form.findings} onChange={(e) => set("findings", e.target.value)} autoFocus />
        </Field>

        <Field label="Report URL">
          <TextInput
            value={form.reportUrl}
            onChange={(e) => set("reportUrl", e.target.value)}
            placeholder="Link to PACS image / full report"
          />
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
