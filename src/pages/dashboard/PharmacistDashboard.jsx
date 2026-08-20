import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { AlertTriangle, ClipboardList, PackageCheck, Timer } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getExpiringSoon, getLowStockDrugs, getPendingPrescriptions, getTodayDispensing } from "../../lib/api/pharmacy.js";

export default function PharmacistDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();

  const [pending, setPending] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [expiring, setExpiring] = useState([]);
  const [dispensedToday, setDispensedToday] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([getPendingPrescriptions(), getLowStockDrugs(), getExpiringSoon(30), getTodayDispensing()])
      .then(([q, low, exp, today]) => {
        setPending(q);
        setLowStock(low);
        setExpiring(exp);
        setDispensedToday(today);
      })
      .catch(() => setError("Couldn't load the pharmacy dashboard."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">Pharmacy overview for {dayjs().format("dddd, D MMMM")}.</p>
      </div>

      {error ? (
        <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={ClipboardList} label="Pending prescriptions" value={pending.length} tone="brand" loading={loading} />
            <StatCard icon={AlertTriangle} label="Low stock drugs" value={lowStock.length} tone="white" loading={loading} />
            <StatCard icon={Timer} label="Expiring within 30 days" value={expiring.length} tone="white" loading={loading} />
            <StatCard icon={PackageCheck} label="Dispensed today" value={dispensedToday.length} tone="white" loading={loading} />
          </div>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Pending prescriptions</h3>
                <p className="text-xs text-ink-800/50">Oldest first · not yet dispensed</p>
              </div>
              <button onClick={() => navigate("/pharmacy")} className="text-xs font-medium text-brand-700 hover:underline">
                Open pharmacy
              </button>
            </div>

            {loading ? (
              <LoadingState />
            ) : pending.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-800/50">Nothing waiting to be dispensed.</p>
            ) : (
              <ul className="divide-y divide-ink-950/5">
                {pending.slice(0, 8).map((p) => (
                  <li key={p.prescriptionId} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-medium text-ink-950">{p.patientName}</p>
                      <p className="text-xs text-ink-800/50">
                        Dr. {p.doctorName} · {p.itemCount} item{p.itemCount === 1 ? "" : "s"} · {dayjs(p.issuedAt).format("D MMM, h:mm A")}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/pharmacy/dispensing/${p.prescriptionId}`)}
                      className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600"
                    >
                      Dispense
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">Low stock</h3>
                <button onClick={() => navigate("/pharmacy/drugs")} className="text-xs font-medium text-brand-700 hover:underline">
                  View all drugs
                </button>
              </div>
              {loading ? (
                <LoadingState />
              ) : lowStock.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-800/50">Nothing below reorder level.</p>
              ) : (
                <ul className="divide-y divide-ink-950/5">
                  {lowStock.slice(0, 6).map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                      <button onClick={() => navigate(`/pharmacy/drugs/${d.id}`)} className="text-sm font-medium text-ink-950 hover:underline">
                        {d.name}
                      </button>
                      <Badge tone="amber">At or below reorder level ({d.reorderLevel})</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">Expiring soon</h3>
                <span className="text-xs text-ink-800/50">Within 30 days</span>
              </div>
              {loading ? (
                <LoadingState />
              ) : expiring.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-800/50">No batches expiring soon.</p>
              ) : (
                <ul className="divide-y divide-ink-950/5">
                  {expiring.slice(0, 6).map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div>
                        <p className="text-sm font-medium text-ink-950">{b.drugName ?? `Batch ${b.batchNumber}`}</p>
                        <p className="text-xs text-ink-800/50">Batch {b.batchNumber} · {b.quantityAvailable} units</p>
                      </div>
                      <Badge tone="rose">{dayjs(b.expiryDate).format("D MMM YYYY")}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
