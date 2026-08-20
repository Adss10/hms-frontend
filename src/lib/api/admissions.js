import api, { unwrap, downloadDocument } from "../apiClient";

// Ward/Bed/Admission (IPD) API client.
//
// Ground truth: WardController.java, BedController.java, AdmissionController.java,
// their DTOs, and the WARD_*/BED_*/ADMISSION_* section of RestURIs.java — verified
// end-to-end against the live backend (not guessed from Java source alone).
//
// Important shapes/behaviors confirmed live:
// - BedStatus enum: Available | Occupied | Maintenance | Reserved. "Occupied" can
//   ONLY be set by admitting/transferring a patient into the bed — PATCH
//   /ward/{wardId}/bed/{bedId}/status rejects a request that tries to set
//   Occupied, and also rejects any status change on a bed that is already
//   Occupied (400 "Occupied is only set by admitting or transferring a patient
//   into this bed !"). The frontend must never try to set bed status as part of
//   admitting a patient — it's derived server-side.
// - AdmissionStatus enum: Admitted | Discharged | Transferred (Transferred =
//   transferred OUT to a different facility, a terminal state alternative to
//   Discharged; moving beds within the same admission does NOT change this).
// - AdmissionType enum: Elective | Emergency.
// - There is NO "list all current admissions" endpoint. The only way to reach an
//   admission (besides already knowing its id) is GET
//   /admission/patient/{patientId}/history — confirmed by reading
//   AdmissionController.java, which only exposes create/getById/patientHistory/
//   transferBed/transferOut/discharge.
// - Error responses (validation, not-found, etc.) come back as
//   { timestamp, message, errorCode } — read err.response?.data?.message, same
//   convention already used by PatientFormModal.jsx etc.

// ---- Wards ----
// GET /ward — unpaged, hospital-scoped list of every ward (WardResponseDTO[]).
export function listWards() {
  return unwrap(api.get("/ward"));
}

export function getWard(id) {
  return unwrap(api.get(`/ward/${id}`));
}

// WardRequestDTO: { name, wardType, floorNumber?, isActive? }
export function createWard(payload) {
  return unwrap(api.post("/ward", payload));
}

export function updateWard(id, payload) {
  return unwrap(api.put(`/ward/${id}`, payload));
}

export function deleteWard(id) {
  return unwrap(api.delete(`/ward/${id}`));
}

// ---- Beds (nested under a ward) ----
// GET /ward/{wardId}/bed — every bed in the ward, ordered by bed number.
export function listBeds(wardId) {
  return unwrap(api.get(`/ward/${wardId}/bed`));
}

// BedRequestDTO: { bedNumber }. New beds are always created Available.
export function createBed(wardId, payload) {
  return unwrap(api.post(`/ward/${wardId}/bed`, payload));
}

// status must be Available | Maintenance | Reserved — never Occupied (see note
// above), and only on a bed that isn't currently Occupied.
export function updateBedStatus(wardId, bedId, status) {
  return unwrap(api.patch(`/ward/${wardId}/bed/${bedId}/status`, { status }));
}

// 409/400s if the bed has admission history recorded against it.
export function deleteBed(wardId, bedId) {
  return unwrap(api.delete(`/ward/${wardId}/bed/${bedId}`));
}

// ---- Admissions ----
// AdmissionCreateRequestDTO: { patientId, bedId, doctorId, admissionType, reason?, notes? }
export function createAdmission(payload) {
  return unwrap(api.post("/admission", payload));
}

export function getAdmission(id) {
  return unwrap(api.get(`/admission/${id}`));
}

// AdmissionSummaryDTO[] — lighter shape than getAdmission (no discharge summary detail).
export function getPatientAdmissionHistory(patientId) {
  return unwrap(api.get(`/admission/patient/${patientId}/history`));
}

// Moves the patient to a different bed WITHIN this hospital. Does not end the
// admission or change its status. The old bed reverts to Available server-side.
export function transferBedAdmission(id, newBedId) {
  return unwrap(api.patch(`/admission/${id}/transfer-bed`, { newBedId }));
}

// Ends the admission by transferring the patient OUT to a different facility.
// Sets status = Transferred. transferNotes is required by the backend.
export function transferOutAdmission(id, transferNotes) {
  return unwrap(api.patch(`/admission/${id}/transfer-out`, { transferNotes }));
}

// AdmissionDischargeRequestDTO: { diagnosisSummary?, treatmentSummary?, followUpInstructions? }
// Ends the admission (status = Discharged) and produces a DischargeSummaryResponseDTO.
export function dischargeAdmission(id, payload) {
  return unwrap(api.patch(`/admission/${id}/discharge`, payload));
}

// GET /admission/{id}/discharge-summary/pdf — server-rendered discharge summary
// PDF. Backend rejects with a validation error if the admission hasn't been
// discharged yet (no discharge summary to render) - only call this once
// getAdmission(id).dischargeSummary is present.
export function downloadDischargeSummaryPdf(id) {
  return downloadDocument(`/admission/${id}/discharge-summary/pdf`, `discharge-summary-${id}.pdf`);
}
