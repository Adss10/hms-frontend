import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Card from "../../components/ui/Card.jsx";

function mergeSeries(patientTrend, appointmentTrend) {
  return patientTrend.map((p, i) => ({
    label: p.label,
    patients: p.count,
    appointments: appointmentTrend[i]?.count ?? 0,
  }));
}

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-ink-950 px-3 py-2 text-xs text-white shadow-pop">
      <p className="mb-1 font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: p.stroke }}
          />
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
}

export default function PatientTrendChart({ patientTrend, appointmentTrend, loading }) {
  const data = mergeSeries(patientTrend, appointmentTrend);

  return (
    <Card className="lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Registrations &amp; appointments</h3>
          <p className="text-xs text-ink-800/50">New patients vs. appointments booked, last 6 months</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-ink-800/60">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink-950" /> Patients
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-400" /> Appointments
          </span>
        </div>
      </div>

      {loading ? (
        <div className="grid h-64 place-items-center text-sm text-ink-800/40">Loading chart…</div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ left: -20, right: 10, top: 10 }}>
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
              <Tooltip content={<TooltipCard />} />
              <Line
                type="monotone"
                dataKey="patients"
                name="Patients"
                stroke="#0A2E29"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="appointments"
                name="Appointments"
                stroke="#2FAE83"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
