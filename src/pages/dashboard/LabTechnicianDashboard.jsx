import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Beaker, ClipboardList, FlaskConical, Siren } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { collectSample, getLabQueue } from "../../lib/api/laboratory.js";

const PRIORITY_TONE = { STAT: "rose", URGENT: "amber", ROUTINE: "muted" };
const STATUS_LABEL = { Ordered: "Awaiting collection", SampleCollected: "Awaiting result" };

export default function LabTechnicianDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actingOn, setActingOn] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    getLabQueue()
      .then(setQueue)
      .catch(() => setError("Couldn't load the lab queue."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const awaitingCollection = queue.filter((i) => i.status === "Ordered");
  const awaitingResult = queue.filter((i) => i.status === "SampleCollected");
  const urgent = queue.filter((i) => i.priority === "STAT" || i.priority === "URGENT");

  async function handleCollect(item) {
    setActingOn(item.itemId);
    try {
      await collectSample(item.labOrderId, item.itemId);
      load();
    } catch {
      setError("Couldn't mark that sample as collected.");
    } finally {
      setActingOn(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">Lab queue for {dayjs().format("dddd, D MMMM")}.</p>
      </div>

      {error ? (
        <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={ClipboardList} label="Total pending" value={queue.length} tone="brand" loading={loading} />
            <StatCard icon={Beaker} label="Awaiting collection" value={awaitingCollection.length} tone="white" loading={loading} />
            <StatCard icon={FlaskConical} label="Awaiting result" value={awaitingResult.length} tone="white" loading={loading} />
            <StatCard icon={Siren} label="Urgent / STAT" value={urgent.length} tone="white" loading={loading} />
          </div>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Work queue</h3>
                <p className="text-xs text-ink-800/50">Urgent and STAT first, then oldest first</p>
              </div>
              <button onClick={() => navigate("/laboratory")} className="text-xs font-medium text-brand-700 hover:underline">
                Open laboratory
              </button>
            </div>

            {loading ? (
              <LoadingState />
            ) : queue.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-800/50">Nothing pending - queue is clear.</p>
            ) : (
              <ul className="divide-y divide-ink-950/5">
                {queue.slice(0, 10).map((item) => (
                  <li key={item.itemId} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      {item.priority !== "ROUTINE" ? <Badge tone={PRIORITY_TONE[item.priority]}>{item.priority}</Badge> : null}
                      <div>
                        <p className="text-sm font-medium text-ink-950">
                          {item.patientName} · {item.testName}
                        </p>
                        <p className="text-xs text-ink-800/50">
                          {item.sampleType ?? "Sample type n/a"} · Ordered {dayjs(item.orderedAt).format("D MMM, h:mm A")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="muted">{STATUS_LABEL[item.status] ?? item.status}</Badge>
                      {item.status === "Ordered" ? (
                        <button
                          onClick={() => handleCollect(item)}
                          disabled={actingOn === item.itemId}
                          className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                        >
                          {actingOn === item.itemId ? "Collecting…" : "Collect sample"}
                        </button>
                      ) : (
                        <button
                          onClick={() => navigate(`/lab-orders/${item.labOrderId}`)}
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
    </div>
  );
}
