import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, CreditCard, Receipt, Wallet } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { getFinancialReport } from "../../lib/api/reports.js";

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-ink-950 px-3 py-2 text-xs text-white shadow-pop">
      <p className="mb-1 font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.fill ?? p.stroke }} />
          {p.name}: {Number(p.value).toFixed(2)}
        </p>
      ))}
    </div>
  );
}

const money = (v) => Number(v ?? 0).toFixed(2);

export default function FinancialReportPage() {
  const navigate = useNavigate();
  const [from, setFrom] = useState(dayjs().subtract(29, "day").format("YYYY-MM-DD"));
  const [to, setTo] = useState(dayjs().format("YYYY-MM-DD"));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getFinancialReport(from, to)
      .then(setReport)
      .catch(() => setError("Couldn't load the financial report for this date range."))
      .finally(() => setLoading(false));
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const revenueData = (report?.revenueByDay ?? []).map((d) => ({
    label: dayjs(d.date).format("D MMM"),
    amount: Number(d.amount),
  }));

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/reports")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to reports
      </button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Financial Report</h1>
          <p className="text-sm text-ink-800/60">Revenue, payment methods, and outstanding balance.</p>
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Receipt} label="Billed (this range)" value={money(report?.billedTotal)} loading={loading} />
        <StatCard icon={Wallet} label="Collected (this range)" value={money(report?.collectedTotal)} tone="brand" loading={loading} />
        <StatCard icon={CreditCard} label="Outstanding balance (now)" value={money(report?.outstandingBalance)} loading={loading} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-1 font-semibold">Revenue over time</h3>
          <p className="mb-4 text-xs text-ink-800/50">Payments collected per day.</p>
          {loading ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/40">Loading…</div>
          ) : revenueData.length === 0 ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/50">No payments in this range.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData} margin={{ left: -20, right: 10, top: 10 }}>
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
                  <Tooltip content={<TooltipCard />} />
                  <Line type="monotone" dataKey="amount" name="Revenue" stroke="#0A2E29" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="mb-1 font-semibold">Payment method breakdown</h3>
          <p className="mb-4 text-xs text-ink-800/50">Total collected per method in this date range.</p>
          {loading ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/40">Loading…</div>
          ) : !report?.paymentMethodBreakdown?.length ? (
            <div className="grid h-64 place-items-center text-sm text-ink-800/50">No payments in this range.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.paymentMethodBreakdown} margin={{ left: -20, right: 10, top: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#0F4C4211" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#0F4C4266" }} />
                  <Tooltip content={<TooltipCard />} />
                  <Bar dataKey="amount" name="Collected" fill="#2FAE83" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
