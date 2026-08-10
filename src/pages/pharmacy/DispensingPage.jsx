import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { AlertTriangle, ArrowLeft, Plus, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Field, { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import {
  createDispensing,
  getPrescription,
  listDispensingByPrescription,
  listDrugBatches,
  listDrugs,
} from "../../lib/api/pharmacy.js";

let nextRowId = 1;
function emptyRow() {
  return { rowId: nextRowId++, drugId: "", drugBatchId: "", quantity: "", prescriptionItemId: "" };
}

function isExpired(batch) {
  return dayjs(batch.expiryDate).startOf("day").isBefore(dayjs().startOf("day"));
}

export default function DispensingPage() {
  const { prescriptionId } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [prescription, setPrescription] = useState(null);
  const [prescriptionError, setPrescriptionError] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(null);

  const [drugs, setDrugs] = useState([]);
  const [drugsError, setDrugsError] = useState(null);
  const [batchesByDrug, setBatchesByDrug] = useState({});

  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState([emptyRow()]);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadHistory = useCallback(() => {
    setHistoryLoading(true);
    setHistoryError(null);
    listDispensingByPrescription(prescriptionId)
      .then(setHistory)
      .catch(() => setHistoryError("Couldn't load dispensing history for this prescription."))
      .finally(() => setHistoryLoading(false));
  }, [prescriptionId]);

  useEffect(() => {
    loadHistory();
    // Prescription detail is only shown as read-only context - if it 404s or
    // the caller lacks PRESCRIPTION_READ, the dispensing screen still works.
    getPrescription(prescriptionId)
      .then(setPrescription)
      .catch(() => setPrescriptionError("Prescription details unavailable."));
  }, [prescriptionId, loadHistory]);

  useEffect(() => {
    if (!can(PERMISSIONS.PHARMACY_DISPENSE)) return;
    listDrugs({ page: 0, size: 500 })
      .then((res) => setDrugs((res.content ?? []).filter((d) => d.isActive)))
      .catch(() => setDrugsError("Couldn't load the drug catalog for the batch picker."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function ensureBatches(drugId) {
    if (!drugId || batchesByDrug[drugId]) return;
    listDrugBatches(drugId)
      .then((rows2) => setBatchesByDrug((m) => ({ ...m, [drugId]: rows2 })))
      .catch(() => setBatchesByDrug((m) => ({ ...m, [drugId]: [] })));
  }

  function updateRow(rowId, patch) {
    setRows((rs) => rs.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((rs) => [...rs, emptyRow()]);
  }

  function removeRow(rowId) {
    setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.rowId !== rowId) : rs));
  }

  // Per-row client-side validation, as a UX nicety - the backend is the real
  // enforcement (rejects expired batches / insufficient quantity itself).
  const rowErrors = useMemo(() => {
    const errs = {};
    for (const r of rows) {
      const rowErr = {};
      if (!r.drugId) rowErr.drugId = "Select a drug.";
      if (r.drugId && !r.drugBatchId) rowErr.drugBatchId = "Select a batch.";
      const batch = r.drugId && r.drugBatchId ? (batchesByDrug[r.drugId] ?? []).find((b) => String(b.id) === String(r.drugBatchId)) : null;
      if (batch) {
        if (isExpired(batch)) rowErr.drugBatchId = "This batch has expired.";
        else if (r.quantity !== "" && Number(r.quantity) > batch.quantityAvailable)
          rowErr.quantity = `Only ${batch.quantityAvailable} available in this batch.`;
      }
      if (r.quantity === "" || Number(r.quantity) < 1) rowErr.quantity = rowErr.quantity || "Quantity must be at least 1.";
      errs[r.rowId] = rowErr;
    }
    return errs;
  }, [rows, batchesByDrug]);

  const formValid = rows.length > 0 && rows.every((r) => Object.keys(rowErrors[r.rowId] || {}).length === 0);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!formValid) return;

    setSubmitting(true);
    try {
      const payload = {
        notes: notes.trim() || undefined,
        items: rows.map((r) => ({
          drugBatchId: Number(r.drugBatchId),
          quantity: Number(r.quantity),
          prescriptionItemId: r.prescriptionItemId ? Number(r.prescriptionItemId) : undefined,
        })),
      };
      await createDispensing(prescriptionId, payload);
      setNotes("");
      setRows([emptyRow()]);
      loadHistory();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't dispense this prescription. Check the batches and quantities.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back
      </button>

      <div>
        <h1 className="text-2xl font-bold">Dispense prescription #{prescriptionId}</h1>
        <p className="text-sm text-ink-800/60">Fulfill this prescription against specific stock batches.</p>
      </div>

      <Card>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-800/50">Prescription</h2>
        {prescriptionError && !prescription ? (
          <p className="text-sm text-ink-800/50">{prescriptionError}</p>
        ) : !prescription ? (
          <p className="text-sm text-ink-800/40">Loading…</p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{prescription.patientName}</span>
              <span className="text-ink-800/40">·</span>
              <span className="text-ink-800/70">Dr. {prescription.doctorName}</span>
              <Badge tone={prescription.status === "Active" ? "brand" : "muted"}>{prescription.status}</Badge>
              <span className="text-ink-800/50">{dayjs(prescription.issuedAt).format("D MMM YYYY")}</span>
            </div>
            {prescription.items?.length ? (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {prescription.items.map((it) => (
                  <li key={it.id} className="rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm">
                    <span className="font-medium">{it.medicineName}</span>
                    <span className="text-ink-800/60">
                      {" "}
                      {[it.dosage, it.frequency, it.quantity ? `qty ${it.quantity}` : null].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-800/50">Dispensing history</h2>
        {historyError ? (
          <p className="text-sm text-accent-rose">{historyError}</p>
        ) : historyLoading ? (
          <p className="text-sm text-ink-800/40">Loading history…</p>
        ) : history.length === 0 ? (
          <p className="text-sm text-ink-800/50">Nothing has been dispensed against this prescription yet.</p>
        ) : (
          <div className="space-y-3">
            {history.map((d) => (
              <div key={d.id} className="rounded-lg border border-ink-950/10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{dayjs(d.dispensedAt).format("D MMM YYYY, h:mm A")}</span>
                  <span className="text-ink-800/70">Total: {Number(d.totalAmount ?? 0).toFixed(2)}</span>
                </div>
                {d.notes ? <p className="mt-1 text-xs text-ink-800/50">{d.notes}</p> : null}
                <ul className="mt-2 space-y-1 text-xs text-ink-800/70">
                  {d.items.map((it) => (
                    <li key={it.id}>
                      {it.quantity} × {it.drugName} (batch {it.batchNumber}) — {Number(it.lineTotal ?? 0).toFixed(2)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>

      {can(PERMISSIONS.PHARMACY_DISPENSE) ? (
        <Card>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-800/50">Dispense</h2>
          {drugsError ? <p className="mb-3 text-sm text-accent-rose">{drugsError}</p> : null}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-4">
              {rows.map((r) => {
                const batches = batchesByDrug[r.drugId] ?? [];
                const errs = rowErrors[r.rowId] || {};
                const selectedBatch = batches.find((b) => String(b.id) === String(r.drugBatchId));
                return (
                  <div key={r.rowId} className="rounded-lg border border-ink-950/10 p-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <Field label="Drug" required error={errs.drugId}>
                        <Select
                          value={r.drugId}
                          onChange={(e) => {
                            const drugId = e.target.value;
                            updateRow(r.rowId, { drugId, drugBatchId: "" });
                            ensureBatches(drugId);
                          }}
                        >
                          <option value="">Select…</option>
                          {drugs.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Batch" required error={errs.drugBatchId}>
                        <Select
                          value={r.drugBatchId}
                          disabled={!r.drugId}
                          onChange={(e) => updateRow(r.rowId, { drugBatchId: e.target.value })}
                        >
                          <option value="">Select…</option>
                          {batches.map((b) => (
                            <option key={b.id} value={b.id} disabled={isExpired(b) || b.quantityAvailable <= 0}>
                              {b.batchNumber} · exp {dayjs(b.expiryDate).format("D MMM YYYY")} · {b.quantityAvailable} avail
                              {isExpired(b) ? " (expired)" : b.quantityAvailable <= 0 ? " (empty)" : ""}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Quantity" required error={errs.quantity}>
                        <TextInput
                          type="number"
                          min="1"
                          step="1"
                          value={r.quantity}
                          onChange={(e) => updateRow(r.rowId, { quantity: e.target.value })}
                        />
                      </Field>
                      <Field label="Fulfills prescription item">
                        <Select
                          value={r.prescriptionItemId}
                          onChange={(e) => updateRow(r.rowId, { prescriptionItemId: e.target.value })}
                        >
                          <option value="">(none / optional)</option>
                          {prescription?.items?.map((it) => (
                            <option key={it.id} value={it.id}>
                              {it.medicineName}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                    {selectedBatch && isExpired(selectedBatch) ? (
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-accent-rose">
                        <AlertTriangle size={13} /> This batch expired on {dayjs(selectedBatch.expiryDate).format("D MMM YYYY")}.
                      </p>
                    ) : null}
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeRow(r.rowId)}
                        disabled={rows.length === 1}
                        className="flex items-center gap-1 text-xs font-medium text-ink-800/50 hover:text-accent-rose disabled:opacity-30"
                      >
                        <Trash2 size={13} /> Remove line
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addRow}
              className="flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              <Plus size={15} /> Add another item
            </button>

            <Field label="Notes">
              <TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Dispensed at counter…" />
            </Field>

            {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !formValid}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {submitting ? "Dispensing…" : "Dispense"}
              </button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
