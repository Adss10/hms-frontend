import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { getOperationalReport } from "../../lib/api/reports.js";

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-ink-950 px-3 py-2 text-xs text-white shadow-pop">
      <p className="mb-1 font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.fill ?? p.stroke }} />
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
}

export default function OperationalReportPage() {
  const navigate = useNavigate();
  const [from, setFrom] = useState(dayjs().subtract(29, "day").format("YYYY-MM-DD"));
  const [to, setTo] = useState(dayjs().format("YYYY-MM-DD"));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getOperationalReport(from, to)
      .then(setReport)
      .catch(() => setError("Couldn't load the operational report for this date range."))
      .finally(() => setLoading(false));
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const appointmentData = (report?.appointmentVolumeByDay ?? []).map((d) => ({
    label: dayjs(d.date).format("D MMM"),
    count: d.count,
  }));
  const registrationData = (report?.patientRegistrationTrend ?? []).map((d) => ({
    label: dayjs(d.date).format("D MMM"),
    count: d.count,
  }));

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/reports")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to reports
      </button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Operational Report</h1>
          <p className="text-sm text-ink-800/60">Appointment volume, bed occupancy, staff utilization, and registrations.</p>
        </div>
        <div className="flex items-end gap-3">
          <Field label="From">
            <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
      </div>

      {error ? <p className="rounded-xl2 bg-surface-card p-4 text-sm text-accent-rose shadow-card">{error}</p> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-1 font-semibold">Appointment volume</h3>
          <p className="mb-4 text-xs text-ink-800/50">Appointments booked per day.</p>
          {loading ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/40">Loading…</div>
          ) : appointmentData.length === 0 ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/50">No appointments in this range.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={appointmentData} margin={{ left: -20, right: 10, top: 10 }}>
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} allowDecimals={false} />
                  <Tooltip content={<TooltipCard />} />
                  <Line type="monotone" dataKey="count" name="Appointments" stroke="#0A2E29" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="mb-1 font-semibold">Patient registrations</h3>
          <p className="mb-4 text-xs text-ink-800/50">New patients registered per day.</p>
          {loading ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/40">Loading…</div>
          ) : registrationData.length === 0 ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/50">No registrations in this range.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={registrationData} margin={{ left: -20, right: 10, top: 10 }}>
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} allowDecimals={false} />
                  <Tooltip content={<TooltipCard />} />
                  <Line type="monotone" dataKey="count" name="Registrations" stroke="#2FAE83" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="mb-1 font-semibold">Bed occupancy</h3>
          <p className="mb-4 text-xs text-ink-800/50">Current snapshot, by ward - not scoped to the date range above.</p>
          {loading ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/40">Loading…</div>
          ) : !report?.bedOccupancy?.length ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/50">No wards configured.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.bedOccupancy} margin={{ left: -20, right: 10, top: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#0F4C4211" />
                  <XAxis dataKey="wardName" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} allowDecimals={false} />
                  <Tooltip content={<TooltipCard />} />
                  <Bar dataKey="occupied" name="Occupied" fill="#0A2E29" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="total" name="Total beds" fill="#2FAE8355" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="mb-1 font-semibold">Staff utilization</h3>
          <p className="mb-4 text-xs text-ink-800/50">Appointments handled per doctor in this date range.</p>
          {loading ? (
            <p className="py-6 text-center text-sm text-ink-800/40">Loading…</p>
          ) : !report?.staffUtilization?.length ? (
            <p className="py-6 text-center text-sm text-ink-800/50">No appointments in this range.</p>
          ) : (
            <ul className="space-y-2">
              {report.staffUtilization.map((s) => (
                <li key={s.label} className="flex items-center justify-between gap-3 border-b border-ink-950/5 py-2 last:border-0">
                  <span className="text-sm font-medium text-ink-950">{s.label}</span>
                  <span className="text-sm text-ink-800/60">{s.count} appointments</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
