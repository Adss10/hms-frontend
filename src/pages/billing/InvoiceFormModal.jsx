import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import { createInvoice } from "../../lib/api/billing.js";

// Matches ghm.hms.enums.InvoiceItemType.
const ITEM_TYPES = ["Consultation", "Lab", "Pharmacy", "Procedure", "BedCharge", "Other"];

const EMPTY_ITEM = { itemType: "Consultation", description: "", quantity: 1, unitPrice: "" };

function emptyForm() {
  return { dueDate: "", discountAmount: "", taxAmount: "", notes: "", items: [{ ...EMPTY_ITEM }] };
}

// Client-side preview only — the server recomputes and owns the authoritative
// totals/status; this just gives the person filling the form immediate feedback.
function previewTotal(form) {
  const subtotal = form.items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const discount = Number(form.discountAmount) || 0;
  const tax = Number(form.taxAmount) || 0;
  return { subtotal, total: subtotal - discount + tax };
}

export default function InvoiceFormModal({ open, onClose, patient, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(emptyForm());
      setErrors({});
      setSubmitError(null);
    }
  }, [open, patient]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setItem(idx, key, value) {
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) => (i === idx ? { ...it, [key]: value } : it)),
    }));
  }

  function addItem() {
    setForm((f) => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  }

  function removeItem(idx) {
    setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
  }

  function validate() {
    const next = {};
    if (form.items.length === 0) {
      next.items = "At least one line item is required.";
    } else {
      form.items.forEach((it, idx) => {
        if (!it.description.trim()) next[`item-${idx}-description`] = "Description is required.";
        if (it.unitPrice === "" || Number(it.unitPrice) < 0) next[`item-${idx}-unitPrice`] = "Enter a valid amount.";
        if (!it.quantity || Number(it.quantity) < 1) next[`item-${idx}-quantity`] = "Quantity must be at least 1.";
      });
    }
    if (form.discountAmount && Number(form.discountAmount) < 0) next.discountAmount = "Cannot be negative.";
    if (form.taxAmount && Number(form.taxAmount) < 0) next.taxAmount = "Cannot be negative.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!patient) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        patientId: patient.id,
        dueDate: form.dueDate || undefined,
        discountAmount: form.discountAmount ? Number(form.discountAmount) : 0,
        taxAmount: form.taxAmount ? Number(form.taxAmount) : 0,
        notes: form.notes.trim() || undefined,
        items: form.items.map((it) => ({
          itemType: it.itemType,
          description: it.description.trim(),
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice),
        })),
      };
      const saved = await createInvoice(payload);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't create this invoice. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const { subtotal, total } = previewTotal(form);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create invoice"
      description={patient ? `For ${patient.firstName} ${patient.lastName} (${patient.mrn})` : ""}
      width="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-ink-800">Line items</span>
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              <Plus size={14} /> Add item
            </button>
          </div>
          {errors.items ? <p className="mb-2 text-xs text-accent-rose">{errors.items}</p> : null}
          <div className="space-y-2">
            {form.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 rounded-lg border border-ink-950/10 p-2">
                <div className="col-span-3">
                  <Select value={item.itemType} onChange={(e) => setItem(idx, "itemType", e.target.value)}>
                    {ITEM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="col-span-4">
                  <TextInput
                    placeholder="Description"
                    value={item.description}
                    onChange={(e) => setItem(idx, "description", e.target.value)}
                  />
                  {errors[`item-${idx}-description`] ? (
                    <span className="mt-1 block text-xs text-accent-rose">{errors[`item-${idx}-description`]}</span>
                  ) : null}
                </div>
                <div className="col-span-2">
                  <TextInput
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => setItem(idx, "quantity", e.target.value)}
                  />
                  {errors[`item-${idx}-quantity`] ? (
                    <span className="mt-1 block text-xs text-accent-rose">{errors[`item-${idx}-quantity`]}</span>
                  ) : null}
                </div>
                <div className="col-span-2">
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Unit price"
                    value={item.unitPrice}
                    onChange={(e) => setItem(idx, "unitPrice", e.target.value)}
                  />
                  {errors[`item-${idx}-unitPrice`] ? (
                    <span className="mt-1 block text-xs text-accent-rose">{errors[`item-${idx}-unitPrice`]}</span>
                  ) : null}
                </div>
                <div className="col-span-1 flex items-start justify-end">
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    disabled={form.items.length === 1}
                    aria-label="Remove item"
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose disabled:opacity-30"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Due date">
            <TextInput type="date" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
          </Field>
          <Field label="Discount" error={errors.discountAmount}>
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={form.discountAmount}
              onChange={(e) => set("discountAmount", e.target.value)}
            />
          </Field>
          <Field label="Tax" error={errors.taxAmount}>
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={form.taxAmount}
              onChange={(e) => set("taxAmount", e.target.value)}
            />
          </Field>
        </div>

        <Field label="Notes">
          <TextArea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>

        <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2 text-sm">
          <span className="text-ink-800/60">Subtotal: {subtotal.toFixed(2)}</span>
          <span className="font-semibold">Estimated total: {total.toFixed(2)}</span>
        </div>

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
            {submitting ? "Creating…" : "Create invoice"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
