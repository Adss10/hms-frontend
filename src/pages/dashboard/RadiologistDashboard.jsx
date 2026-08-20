import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { ClipboardList, FileText, Scan, Siren } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getRadiologyQueue, startRadiologyStudy } from "../../lib/api/radiology.js";
import RadiologyResultEntryModal from "./RadiologyResultEntryModal.jsx";

const PRIORITY_TONE = { STAT: "rose", URGENT: "amber", ROUTINE: "muted" };
const STATUS_LABEL = { Pending: "Awaiting study", InProgress: "Awaiting result" };

export default function RadiologistDashboard() {
  const { session } = useAuth();

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actingOn, setActingOn] = useState(null);
  const [resultTarget, setResultTarget] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    getRadiologyQueue()
      .then(setQueue)
      .catch(() => setError("Couldn't load the radiology queue."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const awaitingStudy = queue.filter((o) => o.status === "Pending");
  const awaitingResult = queue.filter((o) => o.status === "InProgress");
  const urgent = queue.filter((o) => o.priority === "STAT" || o.priority === "URGENT");

  async function handleStart(order) {
    setActingOn(order.orderId);
    try {
      await startRadiologyStudy(order.orderId);
      load();
    } catch {
      setError("Couldn't start that study.");
    } finally {
      setActingOn(null);
    }
  }

  function handleResultSaved() {
    setResultTarget(null);
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">Imaging queue for {dayjs().format("dddd, D MMMM")}.</p>
      </div>

      {error ? (
        <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={ClipboardList} label="Total pending" value={queue.length} tone="brand" loading={loading} />
            <StatCard icon={Scan} label="Awaiting study" value={awaitingStudy.length} tone="white" loading={loading} />
            <StatCard icon={FileText} label="Awaiting result" value={awaitingResult.length} tone="white" loading={loading} />
            <StatCard icon={Siren} label="Urgent / STAT" value={urgent.length} tone="white" loading={loading} />
          </div>

          <Card>
            <div className="mb-4">
              <h3 className="font-semibold">Work queue</h3>
              <p className="text-xs text-ink-800/50">Urgent and STAT first, then oldest first</p>
            </div>

            {loading ? (
              <LoadingState />
            ) : queue.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-800/50">Nothing pending - queue is clear.</p>
            ) : (
              <ul className="divide-y divide-ink-950/5">
                {queue.slice(0, 10).map((order) => (
                  <li key={order.orderId} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      {order.priority !== "ROUTINE" ? <Badge tone={PRIORITY_TONE[order.priority]}>{order.priority}</Badge> : null}
                      <div>
                        <p className="text-sm font-medium text-ink-950">
                          {order.patientName} · {order.modality}
                        </p>
                        <p className="text-xs text-ink-800/50">
                          Ordered {dayjs(order.orderedAt).format("D MMM, h:mm A")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="muted">{STATUS_LABEL[order.status] ?? order.status}</Badge>
                      {order.status === "Pending" ? (
                        <button
                          onClick={() => handleStart(order)}
                          disabled={actingOn === order.orderId}
                          className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                        >
                          {actingOn === order.orderId ? "Starting…" : "Start study"}
                        </button>
                      ) : (
                        <button
                          onClick={() => setResultTarget(order)}
                          className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600"
                        >
                          Enter result
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      <RadiologyResultEntryModal
        open={!!resultTarget}
        order={resultTarget}
        onClose={() => setResultTarget(null)}
        onSaved={handleResultSaved}
      />
    </div>
  );
}
