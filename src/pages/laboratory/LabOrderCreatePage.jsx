import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, ShieldAlert, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Field, { Select, TextArea } from "../../components/ui/Field.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { createLabOrder, listLabTests } from "../../lib/api/laboratory.js";
import { getConsultation } from "../../lib/api/consultations.js";

// Standalone "order tests for this consultation" form, reachable at
// /consultations/:consultationId/lab-orders/new. POST /lab-order/consultation/{id}
// expects { priority, notes, items: [{ labTestId, notes }] } — confirmed live
// against the backend. There's no server-side search on GET /lab-test, so the
// catalog is loaded once (first 100 active tests) and filtered client-side.
const PRIORITIES = ["ROUTINE", "URGENT", "STAT"];

export default function LabOrderCreatePage() {
  const { consultationId } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [consultation, setConsultation] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [catalogError, setCatalogError] = useState(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [priority, setPriority] = useState("ROUTINE");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([]); // [{ labTestId, testName, notes }]

  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Context only - if this fails (e.g. consultation not visible), the form
    // still works; the backend is the real authority on whether the order can
    // be created against this consultation id.
    getConsultation(consultationId)
      .then(setConsultation)
      .catch(() => setConsultation(null));

    setLoadingCatalog(true);
    listLabTests({ page: 0, size: 100 })
      .then((res) => setCatalog((res.content ?? []).filter((t) => t.isActive)))
      .catch(() => setCatalogError("Couldn't load the test catalog."))
      .finally(() => setLoadingCatalog(false));
  }, [consultationId]);

  async function searchTests(query) {
    const q = query.trim().toLowerCase();
    return catalog.filter(
      (t) => !items.some((i) => i.labTestId === t.id) && t.testName.toLowerCase().includes(q)
    );
  }

  function addItem(test) {
    setItems((prev) => [...prev, { labTestId: test.id, testName: test.testName, notes: "" }]);
  }

  function removeItem(labTestId) {
    setItems((prev) => prev.filter((i) => i.labTestId !== labTestId));
  }

  function updateItemNotes(labTestId, value) {
    setItems((prev) => prev.map((i) => (i.labTestId === labTestId ? { ...i, notes: value } : i)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError("Add at least one test.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        priority,
        notes: notes.trim() || undefined,
        items: items.map((i) => ({ labTestId: i.labTestId, notes: i.notes.trim() || undefined })),
      };
      const order = await createLabOrder(consultationId, payload);
      navigate(`/lab-orders/${order.id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't create this lab order. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!can("LAB_ORDER_CREATE")) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back
        </button>
        <Card>
          <div className="flex items-center gap-2 text-accent-rose">
            <ShieldAlert size={18} />
            <p className="text-sm">You don't have permission to create lab orders.</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back
      </button>

      <div>
        <h1 className="text-2xl font-bold">New lab order</h1>
        <p className="text-sm text-ink-800/60">
          {consultation
            ? `For ${consultation.patientName || `patient #${consultation.patientId}`}'s consultation on ${
                consultation.startedAt ? consultation.startedAt.slice(0, 10) : "—"
              } (Consultation #${consultationId})`
            : `Consultation #${consultationId}`}
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Priority">
              <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Order notes">
            <TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes for the whole order" />
          </Field>

          <Field label="Tests" required>
            {catalogError ? (
              <p className="text-sm text-accent-rose">{catalogError}</p>
            ) : loadingCatalog ? (
              <p className="text-sm text-ink-800/40">Loading test catalog…</p>
            ) : (
              <EntityPicker
                onSearch={searchTests}
                onSelect={addItem}
                renderOption={(t) => `${t.testName}${t.category ? ` · ${t.category}` : ""} · ${Number(t.price).toFixed(2)}`}
                placeholder="Search tests to add by name…"
              />
            )}
          </Field>

          {items.length > 0 ? (
            <div className="space-y-2 rounded-lg border border-ink-950/10 p-3">
              {items.map((i) => (
                <div key={i.labTestId} className="flex items-center gap-2">
                  <span className="min-w-0 flex-shrink-0 basis-1/3 truncate text-sm font-medium">{i.testName}</span>
                  <input
                    value={i.notes}
                    onChange={(e) => updateItemNotes(i.labTestId, e.target.value)}
                    placeholder="Item note (optional)"
                    className="w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-1.5 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(i.labTestId)}
                    aria-label="Remove test"
                    className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-800/40">No tests added yet.</p>
          )}

          {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
            >
              <Plus size={15} /> {submitting ? "Creating…" : "Create lab order"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
