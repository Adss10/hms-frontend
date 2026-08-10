import { useState } from "react";
import dayjs from "dayjs";
import { ArrowLeft, BedDouble, Search } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { TextInput } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { listPatients } from "../../lib/api/patients.js";
import { getAdmission, getAdmissionHistoryForPatient } from "../../lib/api/nursing.js";
import AdmissionNursingSection from "./AdmissionNursingSection.jsx";

const ADMISSION_STATUS_TONE = { Admitted: "brand", Discharged: "muted", Transferred: "amber" };

// There is no global "list every admitted patient" endpoint owned by
// Nursing — AdmissionController only exposes getById and a per-patient
// history. So this landing page offers two ways to reach a specific
// admission's chart: jump straight to a known admission ID, or search for a
// patient (reusing listPatients from the Patients module) and pick from
// their admission history.
export default function NursingPage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const canLookupById = can(PERMISSIONS.ADMISSION_READ);
  const canSearchPatients = can(PERMISSIONS.PATIENT_READ);
  const canViewAdmissionHistory = can(PERMISSIONS.ADMISSION_VIEW_HISTORY);

  const [selectedAdmissionId, setSelectedAdmissionId] = useState(null);

  // ---- Jump to admission by ID ----
  const [idInput, setIdInput] = useState("");
  const [idLookupLoading, setIdLookupLoading] = useState(false);
  const [idLookupError, setIdLookupError] = useState(null);

  async function handleIdLookup(e) {
    e.preventDefault();
    const trimmed = idInput.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      setIdLookupError("Enter a numeric admission ID.");
      return;
    }
    setIdLookupLoading(true);
    setIdLookupError(null);
    try {
      const admission = await getAdmission(trimmed);
      setSelectedAdmissionId(admission.id);
    } catch (err) {
      setIdLookupError(err.response?.data?.message || "Couldn't find that admission.");
    } finally {
      setIdLookupLoading(false);
    }
  }

  // ---- Search patient -> pick admission ----
  const [patientSearch, setPatientSearch] = useState("");
  const [patientResults, setPatientResults] = useState([]);
  const [patientSearchLoading, setPatientSearchLoading] = useState(false);
  const [patientSearchError, setPatientSearchError] = useState(null);
  const [searched, setSearched] = useState(false);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [admissionHistory, setAdmissionHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  async function handlePatientSearch(e) {
    e.preventDefault();
    const term = patientSearch.trim();
    if (!term) return;
    setPatientSearchLoading(true);
    setPatientSearchError(null);
    setSelectedPatient(null);
    setSearched(true);
    try {
      const isMrnLike = /^[A-Za-z0-9-]+$/.test(term) && /\d/.test(term);
      const params = isMrnLike ? { mrn: term, page: 0, size: 10 } : { firstName: term, page: 0, size: 10 };
      const page = await listPatients(params);
      setPatientResults(page.content ?? []);
    } catch {
      setPatientSearchError("Couldn't search patients. Confirm the backend is reachable.");
      setPatientResults([]);
    } finally {
      setPatientSearchLoading(false);
    }
  }

  function selectPatient(patient) {
    setSelectedPatient(patient);
    setHistoryLoading(true);
    setHistoryError(null);
    setAdmissionHistory([]);
    getAdmissionHistoryForPatient(patient.id)
      .then(setAdmissionHistory)
      .catch((err) => setHistoryError(err.response?.data?.message || "Couldn't load this patient's admission history."))
      .finally(() => setHistoryLoading(false));
  }

  if (selectedAdmissionId) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => setSelectedAdmissionId(null)}
          className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800"
        >
          <ArrowLeft size={15} /> Back to admission lookup
        </button>
        <div>
          <h1 className="text-2xl font-bold">Nursing chart</h1>
          <p className="text-sm text-ink-800/60">Vitals, nursing notes, and medication administration for this admission.</p>
        </div>
        <AdmissionNursingSection admissionId={selectedAdmissionId} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Nursing</h1>
        <p className="text-sm text-ink-800/60">Find an admission to chart vitals, nursing notes, or medication administration.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {canLookupById ? (
          <Card>
            <h3 className="mb-1 font-semibold">Open by admission ID</h3>
            <p className="mb-4 text-sm text-ink-800/60">If you already know the admission number.</p>
            <form onSubmit={handleIdLookup} className="flex items-start gap-2">
              <div className="flex-1">
                <TextInput
                  placeholder="Admission ID, e.g. 3"
                  value={idInput}
                  onChange={(e) => setIdInput(e.target.value)}
                />
                {idLookupError ? <p className="mt-1 text-xs text-accent-rose">{idLookupError}</p> : null}
              </div>
              <button
                type="submit"
                disabled={idLookupLoading}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {idLookupLoading ? "Opening…" : "Open"}
              </button>
            </form>
          </Card>
        ) : null}

        {canSearchPatients ? (
          <Card>
            <h3 className="mb-1 font-semibold">Find by patient</h3>
            <p className="mb-4 text-sm text-ink-800/60">Search by name or MRN, then pick one of their admissions.</p>
            <form onSubmit={handlePatientSearch} className="mb-4 flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2">
              <Search size={16} className="text-ink-800/40" />
              <input
                placeholder="Patient name or MRN…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
              />
              <button type="submit" className="text-sm font-medium text-brand-700 hover:underline">
                Search
              </button>
            </form>

            {patientSearchLoading ? (
              <p className="py-3 text-sm text-ink-800/40">Searching…</p>
            ) : patientSearchError ? (
              <p className="py-3 text-sm text-accent-rose">{patientSearchError}</p>
            ) : searched && patientResults.length === 0 ? (
              <p className="py-3 text-sm text-ink-800/50">No patients match that search.</p>
            ) : patientResults.length > 0 ? (
              <ul className="max-h-48 space-y-1 overflow-y-auto">
                {patientResults.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => selectPatient(p)}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-muted ${
                        selectedPatient?.id === p.id ? "bg-surface-muted font-medium" : ""
                      }`}
                    >
                      {p.firstName} {p.lastName} <span className="text-ink-800/40">· MRN {p.mrn}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {selectedPatient ? (
              <div className="mt-4 border-t border-ink-950/5 pt-4">
                <p className="mb-2 text-sm font-medium text-ink-950">
                  Admissions for {selectedPatient.firstName} {selectedPatient.lastName}
                </p>
                {!canViewAdmissionHistory ? (
                  <p className="text-sm text-ink-800/50">You don't have permission to view admission history.</p>
                ) : historyLoading ? (
                  <p className="py-2 text-sm text-ink-800/40">Loading admissions…</p>
                ) : historyError ? (
                  <p className="py-2 text-sm text-accent-rose">{historyError}</p>
                ) : admissionHistory.length === 0 ? (
                  <p className="py-2 text-sm text-ink-800/50">This patient has no admissions on record.</p>
                ) : (
                  <ul className="space-y-2">
                    {admissionHistory.map((a) => (
                      <li key={a.id}>
                        <button
                          onClick={() => setSelectedAdmissionId(a.id)}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-ink-950/10 px-3 py-2 text-left text-sm hover:bg-surface-muted"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <BedDouble size={14} className="flex-shrink-0 text-ink-800/40" />
                            <span className="truncate">
                              #{a.id} · {a.wardName} · Bed {a.bedNumber}
                              <span className="block text-xs text-ink-800/40">{dayjs(a.admittedAt).format("D MMM YYYY, h:mm A")}</span>
                            </span>
                          </span>
                          <Badge tone={ADMISSION_STATUS_TONE[a.status] ?? "muted"}>{a.status}</Badge>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </Card>
        ) : null}
      </div>

      {!canLookupById && !canSearchPatients ? (
        <Card>
          <p className="py-6 text-center text-sm text-ink-800/50">
            You don't have permission to look up admissions. Contact an administrator if you believe this is incorrect.
          </p>
        </Card>
      ) : null}
    </div>
  );
}
