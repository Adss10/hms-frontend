import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { PackagePlus, SlidersHorizontal } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { adjustBatch, receiveStock } from "../../lib/api/inventory.js";

const EXPIRY_WARNING_DAYS = 30;

function expiryBadge(expiryDate) {
  if (!expiryDate) return null;
  const days = dayjs(expiryDate).startOf("day").diff(dayjs().startOf("day"), "day");
  if (days < 0) return <Badge tone="rose">Expired {dayjs(expiryDate).format("D MMM YYYY")}</Badge>;
  if (days <= EXPIRY_WARNING_DAYS) return <Badge tone="amber">Expires {dayjs(expiryDate).format("D MMM YYYY")}</Badge>;
  return <Badge tone="muted">Expires {dayjs(expiryDate).format("D MMM YYYY")}</Badge>;
}

function ReceiveStockModal({ open, onClose, itemId, onSaved }) {
  const EMPTY = { batchNumber: "", expiryDate: "", quantityReceived: "", unitCost: "" };
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!form.batchNumber.trim()) return setError("Batch number is required.");
    if (!form.quantityReceived || Number(form.quantityReceived) < 1) return setError("Quantity received must be at least 1.");

    setSubmitting(true);
    try {
      const payload = {
        batchNumber: form.batchNumber.trim(),
        expiryDate: form.expiryDate || null,
        quantityReceived: Number(form.quantityReceived),
        unitCost: form.unitCost === "" ? undefined : Number(form.unitCost),
      };
      const saved = await receiveStock(itemId, payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't receive this stock. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Receive stock" description="Record a new batch received into stock." width="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Batch number" required>
          <TextInput value={form.batchNumber} onChange={(e) => set("batchNumber", e.target.value)} placeholder="e.g. GLV-2026-003" />
        </Field>
        <Field label="Expiry date" error={null}>
          <TextInput type="date" value={form.expiryDate} onChange={(e) => set("expiryDate", e.target.value)} />
        </Field>
        <p className="-mt-3 text-xs text-ink-800/50">Leave blank for supplies that don't expire.</p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Quantity received" required>
            <TextInput type="number" min="1" value={form.quantityReceived} onChange={(e) => set("quantityReceived", e.target.value)} />
          </Field>
          <Field label="Unit cost">
            <TextInput type="number" min="0" step="0.01" value={form.unitCost} onChange={(e) => set("unitCost", e.target.value)} />
          </Field>
        </div>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {submitting ? "Saving…" : "Receive stock"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AdjustStockModal({ open, onClose, itemId, batch, onSaved }) {
  const [quantity, setQuantity] = useState("0");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && batch) {
      setQuantity(String(batch.quantityAvailable ?? 0));
      setError(null);
    }
  }, [open, batch]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (quantity === "" || Number(quantity) < 0) return setError("Quantity available cannot be negative.");

    setSubmitting(true);
    try {
      const saved = await adjustBatch(itemId, batch.id, Number(quantity));
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't adjust this batch.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Adjust stock"
      description={batch ? `Batch ${batch.batchNumber} · currently ${batch.quantityAvailable} available` : ""}
      width="max-w-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Quantity available" required>
          <TextInput type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </Field>
        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {submitting ? "Saving…" : "Save adjustment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function InventoryBatchesSection({ batches, itemId, canManage, onChange }) {
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
            <PackagePlus size={16} />
          </span>
          <h3 className="font-semibold">Stock batches</h3>
        </div>
        {canManage ? (
          <button
            onClick={() => setReceiveOpen(true)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            <PackagePlus size={15} /> Receive stock
          </button>
        ) : null}
      </div>

      {batches.length === 0 ? (
        <p className="py-4 text-sm text-ink-800/50">No stock has been received for this item yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                <th className="py-2 pr-4 font-medium">Batch</th>
                <th className="py-2 pr-4 font-medium">Received</th>
                <th className="py-2 pr-4 font-medium">Available</th>
                <th className="py-2 pr-4 font-medium">Unit cost</th>
                <th className="py-2 pr-4 font-medium">Expiry</th>
                <th className="py-2 pr-4 font-medium">Received at</th>
                {canManage ? <th className="py-2 pr-2 font-medium text-right">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id} className="border-b border-ink-950/5 last:border-0">
                  <td className="py-3 pr-4 font-medium text-ink-950">{b.batchNumber}</td>
                  <td className="py-3 pr-4 text-ink-800/70">{b.quantityReceived}</td>
                  <td className="py-3 pr-4 text-ink-800/70">{b.quantityAvailable}</td>
                  <td className="py-3 pr-4 text-ink-800/70">{b.unitCost != null ? Number(b.unitCost).toFixed(2) : "—"}</td>
                  <td className="py-3 pr-4">{expiryBadge(b.expiryDate) ?? <span className="text-ink-800/40">Never</span>}</td>
                  <td className="py-3 pr-4 text-ink-800/50">{b.receivedAt ? dayjs(b.receivedAt).format("D MMM YYYY") : "—"}</td>
                  {canManage ? (
                    <td className="py-3 pr-2 text-right">
                      <button
                        onClick={() => setAdjustTarget(b)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-800/60 hover:bg-surface-muted hover:text-ink-800"
                      >
                        <SlidersHorizontal size={13} /> Adjust
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ReceiveStockModal open={receiveOpen} onClose={() => setReceiveOpen(false)} itemId={itemId} onSaved={onChange} />
      <AdjustStockModal
        open={!!adjustTarget}
        onClose={() => setAdjustTarget(null)}
        itemId={itemId}
        batch={adjustTarget}
        onSaved={onChange}
      />
    </Card>
  );
}
