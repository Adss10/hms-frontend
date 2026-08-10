import { useState } from "react";
import dayjs from "dayjs";
import { Plus, Wrench } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import { recordMaintenance } from "../../lib/api/inventory.js";

// The backend only exposes CREATE + READ for maintenance log entries (see
// AssetMaintenanceLogController) - it's an append-only history, so there's no
// edit/delete action here by design.

const EMPTY_FORM = { serviceDate: dayjs().format("YYYY-MM-DD"), description: "", cost: "", performedBy: "" };

function AddMaintenanceModal({ open, onClose, assetId, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!form.serviceDate) return setError("Service date is required.");
    if (dayjs(form.serviceDate).isAfter(dayjs(), "day")) return setError("Service date cannot be in the future.");
    if (!form.performedBy.trim()) return setError("Performed-by is required.");

    setSubmitting(true);
    try {
      const payload = {
        serviceDate: form.serviceDate,
        description: form.description.trim() || null,
        cost: form.cost === "" ? undefined : Number(form.cost),
        performedBy: form.performedBy.trim(),
      };
      const saved = await recordMaintenance(assetId, payload);
      onSaved?.(saved);
      setForm(EMPTY_FORM);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't log this maintenance entry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Log maintenance" description="Record a service event for this asset." width="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Service date" required>
            <TextInput type="date" value={form.serviceDate} onChange={(e) => set("serviceDate", e.target.value)} max={dayjs().format("YYYY-MM-DD")} />
          </Field>
          <Field label="Cost">
            <TextInput type="number" min="0" step="0.01" value={form.cost} onChange={(e) => set("cost", e.target.value)} />
          </Field>
        </div>
        <Field label="Performed by" required>
          <TextInput value={form.performedBy} onChange={(e) => set("performedBy", e.target.value)} placeholder="e.g. MedTech Services Ltd" />
        </Field>
        <Field label="Description">
          <TextArea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
        </Field>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {submitting ? "Saving…" : "Log entry"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AssetMaintenanceLogSection({ logs, assetId, canCreate, onChange }) {
  const [addOpen, setAddOpen] = useState(false);

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
            <Wrench size={16} />
          </span>
          <h3 className="font-semibold">Maintenance history</h3>
        </div>
        {canCreate ? (
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            <Plus size={15} /> Log entry
          </button>
        ) : null}
      </div>

      {logs.length === 0 ? (
        <p className="py-4 text-sm text-ink-800/50">No maintenance recorded for this asset yet.</p>
      ) : (
        <ul className="space-y-3">
          {logs.map((log) => (
            <li key={log.id} className="border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink-950">{dayjs(log.serviceDate).format("D MMM YYYY")}</p>
                {log.cost != null ? <p className="text-sm text-ink-800/60">{Number(log.cost).toFixed(2)}</p> : null}
              </div>
              {log.description ? <p className="mt-0.5 text-sm text-ink-800/70">{log.description}</p> : null}
              <p className="mt-0.5 text-xs text-ink-800/40">Performed by {log.performedBy}</p>
            </li>
          ))}
        </ul>
      )}

      <AddMaintenanceModal open={addOpen} onClose={() => setAddOpen(false)} assetId={assetId} onSaved={onChange} />
    </Card>
  );
}
