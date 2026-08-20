import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Building2, PauseCircle, PlusCircle, Stethoscope, UserRound, Users2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getPlatformStats, listPlatformHospitals } from "../../lib/api/platform.js";

export default function PlatformDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();

  const [stats, setStats] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([getPlatformStats(), listPlatformHospitals()])
      .then(([s, h]) => {
        setStats(s);
        setHospitals(h);
      })
      .catch(() => setError("Couldn't load platform data. Confirm your session is a Platform Admin."))
      .finally(() => setLoading(false));
  }, []);

  if (error) {
    return <div className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error}</div>;
  }

  const recentHospitals = [...hospitals]
    .sort((a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {session?.firstName ?? "Platform Admin"}</h1>
          <p className="text-sm text-ink-800/60">Platform-wide tenant management, separate from any hospital's data.</p>
        </div>
        <button
          onClick={() => navigate("/platform/hospitals")}
          className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-black shadow-pop hover:bg-amber-400"
        >
          <PlusCircle size={16} /> Manage hospitals
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={Building2} label="Total hospitals" value={stats?.totalHospitals ?? 0} tone="brand" loading={loading} />
        <StatCard icon={Building2} label="Active hospitals" value={stats?.activeHospitals ?? 0} tone="white" loading={loading} />
        <StatCard icon={PauseCircle} label="Suspended hospitals" value={stats?.suspendedHospitals ?? 0} tone="white" loading={loading} />
        <StatCard icon={Users2} label="Staff across platform" value={stats?.totalStaff ?? 0} tone="white" loading={loading} />
        <StatCard icon={Stethoscope} label="Doctors across platform" value={stats?.totalDoctors ?? 0} tone="white" loading={loading} />
        <StatCard icon={UserRound} label="Patients across platform" value={stats?.totalPatients ?? 0} tone="white" loading={loading} />
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Recently added hospitals</h3>
            <p className="text-xs text-ink-800/50">Newest tenants first</p>
          </div>
          <button onClick={() => navigate("/platform/hospitals")} className="text-xs font-medium text-amber-600 hover:underline">
            View all
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
        ) : recentHospitals.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No hospitals created yet.</p>
        ) : (
          <ul className="divide-y divide-ink-950/5">
            {recentHospitals.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-ink-950">{h.name}</p>
                  <p className="text-xs text-ink-800/50">{h.email || "No contact email"} · Created {dayjs(h.createdAt).format("D MMM YYYY")}</p>
                </div>
                <Badge tone={h.isActive ? "brand" : "muted"}>{h.isActive ? "Active" : "Suspended"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
