import { useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { ClipboardList, FlaskConical } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { listPatients } from "../../lib/api/patients.js";
import { getPatientLabHistory } from "../../lib/api/laboratory.js";
import LabTestsPage from "./LabTestsPage.jsx";

// There is no bare "list all lab orders" endpoint on the backend
// (LabOrderController only exposes getByConsultation and getPatientHistory -
// no global list). So this landing page offers the two ways orders actually
// ARE reachable: browse the test catalog, or look up one patient's history.
const PRIORITY_TONE = { ROUTINE: "muted", URGENT: "amber", STAT: "rose" };

export default function LaboratoryPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [patient, setPatient] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  async function searchPatients(query) {
    const page = await listPatients({ firstName: query, size: 8 });
    return page.content ?? [];
  }

  function selectPatient(p) {
    setPatient(p);
    setHistory([]);
    setHistoryError(null);
    setHistoryLoading(true);
    getPatientLabHistory(p.id)
      .then((res) => setHistory(res ?? []))
      .catch(() => setHistoryError("Couldn't load this patient's lab order history."))
      .finally(() => setHistoryLoading(false));
  }

  const canViewHistory = can("LAB_ORDER_VIEW_HISTORY");
  const canViewCatalog = can("LAB_TEST_READ");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Laboratory</h1>
        <p className="text-sm text-ink-800/60">
          Test catalog and lab order lookups. Orders themselves are reached via a consultation or a patient's history —
          there is no standalone order list.
        </p>
      </div>

      {canViewHistory ? (
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <ClipboardList size={18} className="text-ink-800/50" />
            <h2 className="font-semibold">Find a patient's lab order history</h2>
          </div>

          <EntityPicker
            selectedLabel={patient ? `${patient.firstName} ${patient.lastName} · ${patient.mrn}` : ""}
            onClear={() => {
              setPatient(null);
              setHistory([]);
              setHistoryError(null);
            }}
            onSearch={searchPatients}
            onSelect={selectPatient}
            renderOption={(p) => `${p.firstName} ${p.lastName} · ${p.mrn}`}
            placeholder="Search patients by first name…"
          />

          {patient ? (
            <div className="mt-4">
              {historyLoading ? (
                <p className="py-6 text-center text-sm text-ink-800/40">Loading lab order history…</p>
              ) : historyError ? (
                <p className="py-6 text-center text-sm text-accent-rose">{historyError}</p>
              ) : history.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-800/50">
                  {patient.firstName} {patient.lastName} has no lab orders on record.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                        <th className="py-2 pr-4 font-medium">Order</th>
                        <th className="py-2 pr-4 font-medium">Consultation</th>
                        <th className="py-2 pr-4 font-medium">Doctor</th>
                        <th className="py-2 pr-4 font-medium">Priority</th>
                        <th className="py-2 pr-4 font-medium">Ordered</th>
                        <th className="py-2 pr-4 font-medium">Items</th>
                        <th className="py-2 pr-4 font-medium">Pending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((h) => (
                        <tr
                          key={h.id}
                          onClick={() => navigate(`/lab-orders/${h.id}`)}
                          className="cursor-pointer border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50"
                        >
                          <td className="py-3 pr-4 font-medium text-brand-600">#{h.id}</td>
                          <td className="py-3 pr-4 text-ink-800/70">#{h.consultationId}</td>
                          <td className="py-3 pr-4 text-ink-800/70">{h.doctorName ? `Dr. ${h.doctorName}` : "—"}</td>
                          <td className="py-3 pr-4">
                            <Badge tone={PRIORITY_TONE[h.priority] ?? "muted"}>{h.priority}</Badge>
                          </td>
                          <td className="py-3 pr-4 text-ink-800/70">
                            {h.orderedAt ? dayjs(h.orderedAt).format("D MMM YYYY") : "—"}
                          </td>
                          <td className="py-3 pr-4 text-ink-800/70">{h.itemCount}</td>
                          <td className="py-3 pr-4">
                            {h.pendingCount > 0 ? (
                              <Badge tone="amber">{h.pendingCount} pending</Badge>
                            ) : (
                              <Badge tone="brand">All done</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </Card>
      ) : null}

      {canViewCatalog ? (
        <LabTestsPage />
      ) : !canViewHistory ? (
        <Card>
          <div className="flex items-center gap-2 text-ink-800/60">
            <FlaskConical size={18} />
            <p className="text-sm">
              Your role doesn't have permission to view the test catalog or search patient lab history. Ask an admin to
              grant LAB_TEST_READ or LAB_ORDER_VIEW_HISTORY.
            </p>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
