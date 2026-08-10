import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { ArrowLeft, Beaker, Ban, CheckCircle2, FlaskConical, TestTube } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { cancelLabOrderItem, collectSample, getLabOrder, verifyLabResult } from "../../lib/api/laboratory.js";
import LabResultEntryModal from "./LabResultEntryModal.jsx";

const STATUS_TONE = {
  Ordered: "muted",
  SampleCollected: "amber",
  ResultEntered: "coral",
  Verified: "brand",
  Cancelled: "rose",
};

const PRIORITY_TONE = { ROUTINE: "muted", URGENT: "amber", STAT: "rose" };

export default function LabOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyItemId, setBusyItemId] = useState(null);

  const [resultTarget, setResultTarget] = useState(null); // item pending result entry
  const [cancelTarget, setCancelTarget] = useState(null); // item pending cancel confirm

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getLabOrder(id)
      .then(setOrder)
      .catch(() => setError("Couldn't load this lab order. It may not exist or you may lack access."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(item, fn) {
    setActionError(null);
    setBusyItemId(item.id);
    try {
      const updated = await fn();
      setOrder(updated);
    } catch (err) {
      setActionError(err.response?.data?.message || "That action couldn't be completed.");
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleCollect(item) {
    await runAction(item, () => collectSample(order.id, item.id));
  }

  async function handleVerify(item) {
    await runAction(item, () => verifyLabResult(order.id, item.id));
  }

  async function handleCancel() {
    const item = cancelTarget;
    setActionError(null);
    try {
      const updated = await cancelLabOrderItem(order.id, item.id);
      setOrder(updated);
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't cancel this test.");
    }
  }

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading lab order…</p>;

  if (error || !order) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Lab order not found."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">Lab Order #{order.id}</h1>
              {order.priority ? <Badge tone={PRIORITY_TONE[order.priority] ?? "muted"}>{order.priority}</Badge> : null}
            </div>
            <p className="mt-0.5 text-sm text-ink-800/60">
              Consultation #{order.consultationId} · Ordered {order.orderedAt ? dayjs(order.orderedAt).format("D MMM YYYY, h:mm A") : "—"}
            </p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink-950/5 pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Patient</dt>
            <dd className="mt-0.5 text-sm font-medium">
              <button onClick={() => navigate(`/patients/${order.patientId}`)} className="text-brand-600 hover:underline">
                {order.patientName || `#${order.patientId}`}
              </button>
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Ordering doctor</dt>
            <dd className="mt-0.5 text-sm font-medium">{order.doctorName ? `Dr. ${order.doctorName}` : `#${order.doctorId}`}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Notes</dt>
            <dd className="mt-0.5 text-sm font-medium">{order.notes || "—"}</dd>
          </div>
        </dl>
      </Card>

      {actionError ? (
        <p className="rounded-lg bg-accent-rose/10 px-4 py-3 text-sm text-accent-rose">{actionError}</p>
      ) : null}

      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-ink-950/5 px-5 py-4">
          <h2 className="font-semibold">Test items ({order.items?.length ?? 0})</h2>
        </div>
        {!order.items || order.items.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No test items on this order.</p>
        ) : (
          <div className="divide-y divide-ink-950/5">
            {order.items.map((item) => {
              const busy = busyItemId === item.id;
              const canCancel = can("LAB_ORDER_CANCEL") && ["Ordered", "SampleCollected", "ResultEntered"].includes(item.status);
              return (
                <div key={item.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-ink-800/60">
                        <TestTube size={16} />
                      </span>
                      <div>
                        <p className="font-medium text-ink-950">{item.testName}</p>
                        <p className="text-xs text-ink-800/50">
                          {item.category || "—"} · {item.sampleType || "—"} sample
                        </p>
                        {item.notes ? <p className="mt-1 text-xs text-ink-800/60">Note: {item.notes}</p> : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={STATUS_TONE[item.status] ?? "muted"}>{item.status}</Badge>
                    </div>
                  </div>

                  {(item.resultValue || item.status === "ResultEntered" || item.status === "Verified") ? (
                    <div className="mt-3 ml-12 rounded-lg bg-surface-muted px-3 py-2 text-sm">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>
                          <span className="text-ink-800/50">Result: </span>
                          <span className="font-medium">
                            {item.resultValue ?? "—"} {item.resultUnit || ""}
                          </span>
                        </span>
                        {item.referenceRangeSnapshot ? (
                          <span className="text-ink-800/50">Range: {item.referenceRangeSnapshot}</span>
                        ) : null}
                        {item.abnormalFlag ? <Badge tone="rose">Abnormal</Badge> : null}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-3 ml-12 flex flex-wrap gap-2 text-xs text-ink-800/40">
                    {item.sampleCollectedAt ? <span>Sample collected {dayjs(item.sampleCollectedAt).format("D MMM, h:mm A")}</span> : null}
                    {item.resultEnteredAt ? <span>· Result entered {dayjs(item.resultEnteredAt).format("D MMM, h:mm A")}</span> : null}
                    {item.verifiedAt ? <span>· Verified {dayjs(item.verifiedAt).format("D MMM, h:mm A")}</span> : null}
                  </div>

                  <div className="mt-3 ml-12 flex flex-wrap gap-2">
                    {can("LAB_ORDER_SAMPLE_COLLECT") && item.status === "Ordered" ? (
                      <button
                        onClick={() => handleCollect(item)}
                        disabled={busy}
                        className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-1.5 text-xs font-medium text-ink-800 hover:bg-surface-muted disabled:opacity-50"
                      >
                        <Beaker size={13} /> Collect sample
                      </button>
                    ) : null}
                    {can("LAB_ORDER_RESULT_ENTRY") && item.status === "SampleCollected" ? (
                      <button
                        onClick={() => setResultTarget(item)}
                        disabled={busy}
                        className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-1.5 text-xs font-medium text-ink-800 hover:bg-surface-muted disabled:opacity-50"
                      >
                        <FlaskConical size={13} /> Enter result
                      </button>
                    ) : null}
                    {can("LAB_ORDER_VERIFY") && item.status === "ResultEntered" ? (
                      <button
                        onClick={() => handleVerify(item)}
                        disabled={busy}
                        className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50"
                      >
                        <CheckCircle2 size={13} /> Verify
                      </button>
                    ) : null}
                    {canCancel ? (
                      <button
                        onClick={() => setCancelTarget(item)}
                        disabled={busy}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-accent-rose hover:bg-accent-rose/10 disabled:opacity-50"
                      >
                        <Ban size={13} /> Cancel
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <LabResultEntryModal
        open={!!resultTarget}
        orderId={order.id}
        item={resultTarget}
        onClose={() => setResultTarget(null)}
        onSaved={(updated) => setOrder(updated)}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel this test?"
        description={cancelTarget ? `"${cancelTarget.testName}" will be marked cancelled. This can't be undone.` : ""}
        confirmLabel="Cancel test"
      />
    </div>
  );
}
