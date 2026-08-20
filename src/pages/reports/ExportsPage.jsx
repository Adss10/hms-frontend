import { useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { ArrowLeft, Download, FileText, Pill, Receipt, TestTube, Users } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Field, { TextInput } from "../../components/ui/Field.jsx";
import { exportReportCsv } from "../../lib/api/reports.js";

const ENTITIES = [
  { key: "patients", label: "Patients", description: "Registered within the date range.", icon: Users },
  { key: "appointments", label: "Appointments", description: "Scheduled within the date range.", icon: FileText },
  { key: "prescriptions", label: "Prescriptions", description: "Issued within the date range.", icon: Pill },
  { key: "lab-orders", label: "Lab Orders", description: "Ordered within the date range.", icon: TestTube },
  { key: "invoices", label: "Invoices", description: "Issued within the date range.", icon: Receipt },
];

export default function ExportsPage() {
  const navigate = useNavigate();
  const [from, setFrom] = useState(dayjs().subtract(29, "day").format("YYYY-MM-DD"));
  const [to, setTo] = useState(dayjs().format("YYYY-MM-DD"));
  const [downloading, setDownloading] = useState(null);
  const [error, setError] = useState(null);

  async function handleDownload(entityKey) {
    setError(null);
    setDownloading(entityKey);
    try {
      await exportReportCsv(entityKey, from, to);
    } catch {
      setError("Couldn't generate that export. Try a narrower date range.");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/reports")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to reports
      </button>

      <div>
        <h1 className="text-2xl font-bold">Exports</h1>
        <p className="text-sm text-ink-800/60">Download raw records as CSV for the selected date range.</p>
      </div>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From">
            <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
      </Card>

      {error ? <p className="rounded-xl2 bg-surface-card p-4 text-sm text-accent-rose shadow-card">{error}</p> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ENTITIES.map((e) => (
          <Card key={e.key} className="flex flex-col items-start gap-3">
            <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
              <e.icon size={20} />
            </span>
            <div>
              <p className="font-semibold text-ink-950">{e.label}</p>
              <p className="mt-0.5 text-sm text-ink-800/60">{e.description}</p>
            </div>
            <button
              onClick={() => handleDownload(e.key)}
              disabled={downloading === e.key}
              className="mt-2 flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted disabled:opacity-60"
            >
              <Download size={14} /> {downloading === e.key ? "Preparing…" : "Download CSV"}
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
