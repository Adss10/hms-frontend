import api, { unwrap } from "../apiClient";

// Prescription belongs to exactly one Consultation and can only be
// created/edited while that consultation is still "Draft" (backend enforces
// this — see error 40005 "A prescription can only be created or edited while
// its consultation is still in progress !"). Status is "Active" or
// "Cancelled" — see ghm.hms.enums.PrescriptionStatus. Cancelling is allowed
// even after the consultation has been finalized.

// POST /prescription/consultation/{consultationId} — PrescriptionCreateRequestDTO:
// notes?, items: [{ medicineName, dosage, frequency, route?, durationDays,
// quantity?, instructions? }] (at least one item required).
export function createPrescription(consultationId, payload) {
  return unwrap(api.post(`/prescription/consultation/${consultationId}`, payload));
}

// PUT /prescription/{id} — same request shape as create; only while the
// owning consultation is still Draft.
export function updatePrescription(id, payload) {
  return unwrap(api.put(`/prescription/${id}`, payload));
}

// PATCH /prescription/{id}/cancel — marks the prescription Cancelled.
export function cancelPrescription(id) {
  return unwrap(api.patch(`/prescription/${id}/cancel`));
}

// GET /prescription/{id} — full PrescriptionResponseDTO (with items).
export function getPrescription(id) {
  return unwrap(api.get(`/prescription/${id}`));
}

// GET /prescription/consultation/{consultationId} — full PrescriptionResponseDTO
// for the one prescription tied to a consultation. 404s (plain
// { timestamp, message, errorCode } body, not the usual envelope) if the
// consultation has no prescription yet — callers should catch that as "none
// exists" rather than a hard failure.
export function getPrescriptionByConsultation(consultationId) {
  return unwrap(api.get(`/prescription/consultation/${consultationId}`));
}

// GET /prescription/patient/{patientId}/history — List<PrescriptionSummaryDTO>,
// newest first. Lighter shape (itemCount instead of the full items array).
export function getPrescriptionPatientHistory(patientId) {
  return unwrap(api.get(`/prescription/patient/${patientId}/history`));
}
