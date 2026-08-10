import api, { unwrap } from "../apiClient";

// Vitals, Nursing Notes and Medication Administration are all nested under an
// Admission (/admission/{admissionId}/...), create+read only — nursing
// documentation is append-only/immutable once charted (no update/delete
// endpoints exist on the backend). All three are gated server-side to only
// work while the admission's status is "Admitted": once Discharged/
// Transferred, POST returns 400 with
// { message: "Nursing documentation can only be recorded while the patient
// is still admitted !" } — surface err.response.data.message to the user
// rather than re-deriving this rule client-side.

// ---- Vitals (VITALS_CREATE / VITALS_READ) ----

// VitalSignsResponseDTO: id, recordedAt, recordedBy, temperatureCelsius,
// pulseRate, respiratoryRate, bloodPressureSystolic, bloodPressureDiastolic,
// oxygenSaturation, notes.
export function listVitals(admissionId) {
  return unwrap(api.get(`/admission/${admissionId}/vitals`));
}

// VitalSignsRequestDTO — every field is optional at the DTO level (only
// range-checked via @Min/@Max when present), so partial charting (e.g. just
// temperature + pulse) is valid.
export function recordVitals(admissionId, payload) {
  return unwrap(api.post(`/admission/${admissionId}/vitals`, payload));
}

// ---- Nursing Notes (NURSING_NOTE_CREATE / NURSING_NOTE_READ) ----

// NursingNoteResponseDTO: id, noteText, recordedAt, recordedBy.
export function listNursingNotes(admissionId) {
  return unwrap(api.get(`/admission/${admissionId}/nursing-note`));
}

// NursingNoteRequestDTO: noteText (required, non-blank).
export function recordNursingNote(admissionId, noteText) {
  return unwrap(api.post(`/admission/${admissionId}/nursing-note`, { noteText }));
}

// ---- Medication Administration (MEDICATION_ADMIN_CREATE / MEDICATION_ADMIN_READ) ----

// MedicationAdministrationResponseDTO: id, prescriptionItemId, medicineName,
// dosage, status (Given/Missed/Refused), administeredAt, administeredBy,
// remarks. medicineName/dosage are denormalized onto the response so the
// list doesn't need a second lookup.
export function listMedicationAdministrations(admissionId) {
  return unwrap(api.get(`/admission/${admissionId}/medication-administration`));
}

// MedicationAdministrationRequestDTO: prescriptionItemId (required — must
// belong to the admitted patient), status (required, one of Given/Missed/
// Refused), remarks (optional).
export function recordMedicationAdministration(admissionId, payload) {
  return unwrap(api.post(`/admission/${admissionId}/medication-administration`, payload));
}

export const MEDICATION_ADMIN_STATUSES = ["Given", "Missed", "Refused"];

// ---- Lookup helpers ----
// These support the charting flow (resolving admission context + which
// prescription items are chartable) but aren't owned by any other module's
// api file, so they live here rather than under a shared admissions.js/
// prescriptions.js that another in-flight agent may be building.

// GET /admission/{id} — AdmissionResponseDTO. Used to show patient/ward/bed
// context and to know admission.status (only "Admitted" allows charting).
export function getAdmission(admissionId) {
  return unwrap(api.get(`/admission/${admissionId}`));
}

// GET /admission/patient/{patientId}/history — AdmissionSummaryDTO[], every
// admission for a patient regardless of status (lightest shape — no
// dischargeSummary detail, that's only on getAdmission/getById).
export function getAdmissionHistoryForPatient(patientId) {
  return unwrap(api.get(`/admission/patient/${patientId}/history`));
}

// GET /prescription/patient/{patientId}/history — PrescriptionSummaryDTO[]
// (id, status, itemCount — no items[] here, that's only on getById/
// getByConsultation).
export function getPrescriptionHistoryForPatient(patientId) {
  return unwrap(api.get(`/prescription/patient/${patientId}/history`));
}

// GET /prescription/{id} — full PrescriptionResponseDTO with items[]
// (id, medicineName, dosage, frequency, route, durationDays, quantity,
// instructions).
export function getPrescription(prescriptionId) {
  return unwrap(api.get(`/prescription/${prescriptionId}`));
}

// Convenience for the Medication Administration add-form: flattens every
// prescription item ever issued to a patient (across all their
// prescriptions) so a nurse can pick "Amoxicillin 500mg (Rx #2 · Active)"
// instead of knowing a raw prescriptionItemId. There is no single backend
// endpoint for "this patient's active prescription items", so this fans out:
// patient prescription history -> each prescription's full detail -> its
// items. Prescriptions that fail to load (e.g. a race with cancellation)
// are skipped rather than failing the whole lookup.
export async function listPrescriptionItemsForPatient(patientId) {
  const prescriptions = await getPrescriptionHistoryForPatient(patientId);
  const perPrescription = await Promise.all(
    prescriptions.map(async (rx) => {
      try {
        const full = await getPrescription(rx.id);
        return (full.items ?? []).map((item) => ({
          ...item,
          prescriptionId: rx.id,
          prescriptionStatus: rx.status,
          issuedAt: rx.issuedAt,
        }));
      } catch {
        return [];
      }
    })
  );
  return perPrescription.flat();
}
