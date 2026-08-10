import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { Activity, FileText, Plus, Syringe } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import {
  getAdmission,
  listMedicationAdministrations,
  listNursingNotes,
  listVitals,
} from "../../lib/api/nursing.js";
import VitalsFormModal from "./VitalsFormModal.jsx";
import NursingNoteFormModal from "./NursingNoteFormModal.jsx";
import MedicationAdministrationFormModal from "./MedicationAdministrationFormModal.jsx";

const ADMISSION_STATUS_TONE = { Admitted: "brand", Discharged: "muted", Transferred: "amber" };
const MED_STATUS_TONE = { Given: "brand", Missed: "amber", Refused: "rose" };

function fmt(dt) {
  return dt ? dayjs(dt).format("D MMM YYYY, h:mm A") : "—";
}

/**
 * Self-contained "nursing chart" for a single admission — renders Vitals,
 * Nursing Notes and Medication Administration (all create+read only) given
 * just an admissionId. Fetches its own data, so it can be dropped into the
 * Admission detail page (or anywhere else) with zero other wiring.
 *
 * Props:
 *  - admissionId (number|string, required)
 */
export default function AdmissionNursingSection({ admissionId }) {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [admission, setAdmission] = useState(null);
  const [admissionLoading, setAdmissionLoading] = useState(true);
  const [admissionError, setAdmissionError] = useState(null);

  const [vitals, setVitals] = useState([]);
  const [vitalsLoading, setVitalsLoading] = useState(true);
  const [vitalsError, setVitalsError] = useState(null);

  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [notesError, setNotesError] = useState(null);

  const [meds, setMeds] = useState([]);
  const [medsLoading, setMedsLoading] = useState(true);
  const [medsError, setMedsError] = useState(null);

  const [vitalsFormOpen, setVitalsFormOpen] = useState(false);
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [medFormOpen, setMedFormOpen] = useState(false);

  const canReadAdmission = can(PERMISSIONS.ADMISSION_READ);
  const canReadVitals = can(PERMISSIONS.VITALS_READ);
  const canCreateVitals = can(PERMISSIONS.VITALS_CREATE);
  const canReadNotes = can(PERMISSIONS.NURSING_NOTE_READ);
  const canCreateNotes = can(PERMISSIONS.NURSING_NOTE_CREATE);
  const canReadMeds = can(PERMISSIONS.MEDICATION_ADMIN_READ);
  const canCreateMeds = can(PERMISSIONS.MEDICATION_ADMIN_CREATE);

  const loadAdmission = useCallback(() => {
    if (!canReadAdmission) {
      setAdmissionLoading(false);
      return;
    }
    setAdmissionLoading(true);
    setAdmissionError(null);
    getAdmission(admissionId)
      .then(setAdmission)
      .catch((err) => setAdmissionError(err.response?.data?.message || "Couldn't load this admission."))
      .finally(() => setAdmissionLoading(false));
  }, [admissionId, canReadAdmission]);

  const loadVitals = useCallback(() => {
    if (!canReadVitals) {
      setVitalsLoading(false);
      return;
    }
    setVitalsLoading(true);
    setVitalsError(null);
    listVitals(admissionId)
      .then(setVitals)
      .catch(() => setVitalsError("Couldn't load vitals."))
      .finally(() => setVitalsLoading(false));
  }, [admissionId, canReadVitals]);

  const loadNotes = useCallback(() => {
    if (!canReadNotes) {
      setNotesLoading(false);
      return;
    }
    setNotesLoading(true);
    setNotesError(null);
    listNursingNotes(admissionId)
      .then(setNotes)
      .catch(() => setNotesError("Couldn't load nursing notes."))
      .finally(() => setNotesLoading(false));
  }, [admissionId, canReadNotes]);

  const loadMeds = useCallback(() => {
    if (!canReadMeds) {
      setMedsLoading(false);
      return;
    }
    setMedsLoading(true);
    setMedsError(null);
    listMedicationAdministrations(admissionId)
      .then(setMeds)
      .catch(() => setMedsError("Couldn't load medication administration records."))
      .finally(() => setMedsLoading(false));
  }, [admissionId, canReadMeds]);

  useEffect(() => {
    loadAdmission();
  }, [loadAdmission]);
  useEffect(() => {
    loadVitals();
  }, [loadVitals]);
  useEffect(() => {
    loadNotes();
  }, [loadNotes]);
  useEffect(() => {
    loadMeds();
  }, [loadMeds]);

  // Only known once ADMISSION_READ is granted and the fetch succeeded — if
  // either is false, we don't know the status, so writes aren't blocked
  // client-side; the backend still enforces it and its error is surfaced.
  const knownNotAdmitted = admission != null && admission.status !== "Admitted";

  return (
    <div className="space-y-6">
      {canReadAdmission ? (
        <Card>
          {admissionLoading ? (
            <p className="py-2 text-sm text-ink-800/40">Loading admission…</p>
          ) : admissionError ? (
            <p className="py-2 text-sm text-accent-rose">{admissionError}</p>
          ) : admission ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{admission.patientName}</h3>
                  <Badge tone={ADMISSION_STATUS_TONE[admission.status] ?? "muted"}>{admission.status}</Badge>
                </div>
                <p className="mt-0.5 text-sm text-ink-800/60">
                  Admission #{admission.id} · {admission.wardName} · Bed {admission.bedNumber} · {admission.admissionType}
                </p>
                <p className="mt-0.5 text-xs text-ink-800/40">
                  Admitted {fmt(admission.admittedAt)}
                  {admission.dischargedAt ? ` · Discharged ${fmt(admission.dischargedAt)}` : ""}
                </p>
              </div>
              {knownNotAdmitted ? (
                <p className="rounded-lg bg-accent-amber/10 px-3 py-2 text-xs font-medium text-accent-amber">
                  Charting is disabled — this admission is {admission.status.toLowerCase()}, not Admitted.
                </p>
              ) : null}
            </div>
          ) : null}
        </Card>
      ) : null}

      {canReadVitals ? (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <Activity size={16} />
              </span>
              <h3 className="font-semibold">Vitals</h3>
            </div>
            {canCreateVitals ? (
              <button
                onClick={() => setVitalsFormOpen(true)}
                disabled={knownNotAdmitted}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={15} /> Record
              </button>
            ) : null}
          </div>

          {vitalsLoading ? (
            <p className="py-4 text-sm text-ink-800/40">Loading vitals…</p>
          ) : vitalsError ? (
            <p className="py-4 text-sm text-accent-rose">{vitalsError}</p>
          ) : vitals.length === 0 ? (
            <p className="py-4 text-sm text-ink-800/50">No vitals recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                    <th className="py-2 pr-4 font-medium">Recorded</th>
                    <th className="py-2 pr-4 font-medium">Temp (°C)</th>
                    <th className="py-2 pr-4 font-medium">Pulse</th>
                    <th className="py-2 pr-4 font-medium">Resp.</th>
                    <th className="py-2 pr-4 font-medium">BP</th>
                    <th className="py-2 pr-4 font-medium">SpO₂</th>
                    <th className="py-2 pr-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {vitals.map((v) => (
                    <tr key={v.id} className="border-b border-ink-950/5 last:border-0">
                      <td className="py-2.5 pr-4 whitespace-nowrap text-ink-800/70">{fmt(v.recordedAt)}</td>
                      <td className="py-2.5 pr-4">{v.temperatureCelsius ?? "—"}</td>
                      <td className="py-2.5 pr-4">{v.pulseRate ?? "—"}</td>
                      <td className="py-2.5 pr-4">{v.respiratoryRate ?? "—"}</td>
                      <td className="py-2.5 pr-4">
                        {v.bloodPressureSystolic != null && v.bloodPressureDiastolic != null
                          ? `${v.bloodPressureSystolic}/${v.bloodPressureDiastolic}`
                          : "—"}
                      </td>
                      <td className="py-2.5 pr-4">{v.oxygenSaturation != null ? `${v.oxygenSaturation}%` : "—"}</td>
                      <td className="py-2.5 pr-2 text-ink-800/60">{v.notes || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}

      {canReadNotes ? (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <FileText size={16} />
              </span>
              <h3 className="font-semibold">Nursing Notes</h3>
            </div>
            {canCreateNotes ? (
              <button
                onClick={() => setNoteFormOpen(true)}
                disabled={knownNotAdmitted}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={15} /> Add note
              </button>
            ) : null}
          </div>

          {notesLoading ? (
            <p className="py-4 text-sm text-ink-800/40">Loading nursing notes…</p>
          ) : notesError ? (
            <p className="py-4 text-sm text-accent-rose">{notesError}</p>
          ) : notes.length === 0 ? (
            <p className="py-4 text-sm text-ink-800/50">No nursing notes recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
                  <p className="text-sm text-ink-950">{n.noteText}</p>
                  <p className="mt-1 text-xs text-ink-800/40">{fmt(n.recordedAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {canReadMeds ? (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <Syringe size={16} />
              </span>
              <h3 className="font-semibold">Medication Administration</h3>
            </div>
            {canCreateMeds ? (
              <button
                onClick={() => setMedFormOpen(true)}
                disabled={knownNotAdmitted}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus size={15} /> Chart
              </button>
            ) : null}
          </div>

          {medsLoading ? (
            <p className="py-4 text-sm text-ink-800/40">Loading medication administration records…</p>
          ) : medsError ? (
            <p className="py-4 text-sm text-accent-rose">{medsError}</p>
          ) : meds.length === 0 ? (
            <p className="py-4 text-sm text-ink-800/50">No medications charted yet.</p>
          ) : (
            <ul className="space-y-3">
              {meds.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-3 border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink-950">
                      {m.medicineName}
                      {m.dosage ? ` · ${m.dosage}` : ""}
                    </p>
                    <p className="text-xs text-ink-800/50">{fmt(m.administeredAt)}</p>
                    {m.remarks ? <p className="mt-1 text-xs text-ink-800/60">{m.remarks}</p> : null}
                  </div>
                  <Badge tone={MED_STATUS_TONE[m.status] ?? "muted"}>{m.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {!canReadVitals && !canReadNotes && !canReadMeds ? (
        <Card>
          <p className="py-4 text-center text-sm text-ink-800/50">
            You don't have permission to view any nursing documentation for this admission.
          </p>
        </Card>
      ) : null}

      <VitalsFormModal
        open={vitalsFormOpen}
        onClose={() => setVitalsFormOpen(false)}
        admissionId={admissionId}
        onSaved={loadVitals}
      />
      <NursingNoteFormModal
        open={noteFormOpen}
        onClose={() => setNoteFormOpen(false)}
        admissionId={admissionId}
        onSaved={loadNotes}
      />
      <MedicationAdministrationFormModal
        open={medFormOpen}
        onClose={() => setMedFormOpen(false)}
        admissionId={admissionId}
        patientId={admission?.patientId}
        onSaved={loadMeds}
      />
    </div>
  );
}
