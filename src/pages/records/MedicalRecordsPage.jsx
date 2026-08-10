import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { FileText, Pill, Search, X } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { listPatients } from "../../lib/api/patients.js";
import { getConsultationPatientHistory } from "../../lib/api/consultations.js";
import { getPrescriptionPatientHistory } from "../../lib/api/prescriptions.js";

const CONSULTATION_STATUS_TONE = { Draft: "amber", Finalized: "brand" };
const PRESCRIPTION_STATUS_TONE = { Active: "brand", Cancelled: "rose" };

export default function MedicalRecordsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [patient, setPatient] = useState(null);

  const [consultations, setConsultations] = useState([]);
  const [consultationsLoading, setConsultationsLoading] = useState(false);
  const [consultationsError, setConsultationsError] = useState(null);

  const [prescriptions, setPrescriptions] = useState([]);
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false);
  const [prescriptionsError, setPrescriptionsError] = useState(null);

  async function searchPatients(query) {
    const page = await listPatients({ firstName: query, size: 8 });
    return page.content ?? [];
  }

  const loadConsultations = useCallback(() => {
    if (!patient || !can(PERMISSIONS.CONSULTATION_VIEW_HISTORY)) return;
    setConsultationsLoading(true);
    setConsultationsError(null);
    getConsultationPatientHistory(patient.id)
      .then(setConsultations)
      .catch(() => setConsultationsError("Couldn't load this patient's consultation history."))
      .finally(() => setConsultationsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient]);

  const loadPrescriptions = useCallback(() => {
    if (!patient || !can(PERMISSIONS.PRESCRIPTION_VIEW_HISTORY)) return;
    setPrescriptionsLoading(true);
    setPrescriptionsError(null);
    getPrescriptionPatientHistory(patient.id)
      .then(setPrescriptions)
      .catch(() => setPrescriptionsError("Couldn't load this patient's prescription history."))
      .finally(() => setPrescriptionsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient]);

  useEffect(() => {
    setConsultations([]);
    setPrescriptions([]);
    loadConsultations();
    loadPrescriptions();
  }, [loadConsultations, loadPrescriptions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Medical Records</h1>
        <p className="text-sm text-ink-800/60">Search a patient to review their consultation and prescription history.</p>
      </div>

      <Card>
        <div className="max-w-md">
          {patient ? (
            <div className="flex items-center justify-between rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm">
              <span>
                <span className="font-medium text-ink-950">
                  {patient.firstName} {patient.lastName}
                </span>{" "}
                <span className="text-ink-800/50">· {patient.mrn}</span>
              </span>
              <button type="button" onClick={() => setPatient(null)} className="text-ink-800/40 hover:text-accent-rose">
                <X size={15} />
              </button>
            </div>
          ) : (
            <EntityPicker
              onSearch={searchPatients}
              onSelect={(p) => setPatient(p)}
              renderOption={(p) => `${p.firstName} ${p.lastName} · ${p.mrn}`}
              placeholder="Search patients by first name…"
            />
          )}
        </div>
      </Card>

      {!patient ? (
        <Card>
          <p className="flex items-center justify-center gap-2 py-8 text-center text-sm text-ink-800/50">
            <Search size={15} /> Search for a patient above to view their medical records.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <FileText size={16} />
              </span>
              <h3 className="font-semibold">Consultation history</h3>
            </div>
            {!can(PERMISSIONS.CONSULTATION_VIEW_HISTORY) ? (
              <p className="py-4 text-sm text-ink-800/50">You don't have permission to view consultation history.</p>
            ) : consultationsError ? (
              <p className="py-4 text-sm text-accent-rose">{consultationsError}</p>
            ) : consultationsLoading ? (
              <p className="py-4 text-sm text-ink-800/40">Loading…</p>
            ) : consultations.length === 0 ? (
              <p className="py-4 text-sm text-ink-800/50">No consultations recorded for this patient.</p>
            ) : (
              <ul className="space-y-3">
                {consultations.map((c) => (
                  <li key={c.id} className="border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
                    <button onClick={() => navigate(`/consultations/${c.id}`)} className="block w-full text-left hover:bg-surface-muted/50 rounded-lg -mx-1 px-1 py-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink-950">{c.chiefComplaint || "Untitled consultation"}</span>
                        <Badge tone={CONSULTATION_STATUS_TONE[c.status] ?? "muted"}>{c.status}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-800/50">
                        Dr. {c.doctorName} · {dayjs(c.startedAt).format("D MMM YYYY")}
                      </p>
                      {c.diagnosisNotes ? <p className="mt-1 text-xs text-ink-800/60">Diagnosis: {c.diagnosisNotes}</p> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="mb-4 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <Pill size={16} />
              </span>
              <h3 className="font-semibold">Prescription history</h3>
            </div>
            {!can(PERMISSIONS.PRESCRIPTION_VIEW_HISTORY) ? (
              <p className="py-4 text-sm text-ink-800/50">You don't have permission to view prescription history.</p>
            ) : prescriptionsError ? (
              <p className="py-4 text-sm text-accent-rose">{prescriptionsError}</p>
            ) : prescriptionsLoading ? (
              <p className="py-4 text-sm text-ink-800/40">Loading…</p>
            ) : prescriptions.length === 0 ? (
              <p className="py-4 text-sm text-ink-800/50">No prescriptions recorded for this patient.</p>
            ) : (
              <ul className="space-y-3">
                {prescriptions.map((p) => (
                  <li key={p.id} className="border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
                    <button
                      onClick={() => navigate(`/consultations/${p.consultationId}`)}
                      className="block w-full text-left hover:bg-surface-muted/50 rounded-lg -mx-1 px-1 py-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink-950">
                          {p.itemCount} item{p.itemCount === 1 ? "" : "s"}
                        </span>
                        <Badge tone={PRESCRIPTION_STATUS_TONE[p.status] ?? "muted"}>{p.status}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-800/50">
                        Dr. {p.doctorName} · {dayjs(p.issuedAt).format("D MMM YYYY")} · Consultation #{p.consultationId}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
