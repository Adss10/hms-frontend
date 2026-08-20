import { useEffect, useState } from "react";
import dayjs from "dayjs";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextInput } from "../../components/ui/Field.jsx";
import { assignSubscription } from "../../lib/api/platform.js";

const STATUSES = ["ACTIVE", "TRIAL", "EXPIRED", "CANCELLED"];

function toFormState(existing) {
  return {
    planId: existing?.planId ?? "",
    status: existing?.status ?? "ACTIVE",
    startDate: existing?.startDate ?? dayjs().format("YYYY-MM-DD"),
    endDate: existing?.endDate ?? "",
  };
}

export default function AssignSubscriptionModal({ hospital, plans, onClose, onSaved }) {
  const [form, setForm] = useState(toFormState(null));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const open = !!hospital;

  useEffect(() => {
    if (open) {
      setForm(toFormState(hospital.subscription));
      setErrors({});
      setSubmitError(null);
    }
  }, [open, hospital]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.planId) next.planId = "Pick a plan.";
    if (!form.startDate) next.startDate = "Start date is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await assignSubscription(hospital.id, {
        planId: Number(form.planId),
        status: form.status,
        startDate: form.startDate,
        endDate: form.endDate || undefined,
      });
      onSaved?.();
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't assign this plan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assign subscription"
      description={hospital ? `${hospital.name} - pick the plan this hospital is on.` : ""}
      width="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Plan" required error={errors.planId}>
          <Select value={form.planId} onChange={(e) => set("planId", e.target.value)}>
            <option value="">Select…</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id} disabled={!p.isActive}>
                {p.name} {!p.isActive ? "(inactive)" : ""} - ₹{p.priceMonthly}/mo
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Status" required>
          <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Start date" required error={errors.startDate}>
            <TextInput type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
          </Field>
          <Field label="End date">
            <TextInput type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} placeholder="No expiry" />
          </Field>
        </div>

        {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-60">
            {submitting ? "Saving…" : "Assign"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
