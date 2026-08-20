import api, { unwrap } from "../apiClient";

// Mirrors ghm.hms.controller.InsuranceClaimController. Lifecycle is
// Draft -> Submitted -> UnderReview -> Approved -> Paid, with Rejected
// reachable from UnderReview; Rejected/Paid are terminal (see the
// backend's ALLOWED_TRANSITIONS map). Marking a claim Paid is a
// bookkeeping flag only - it does not touch the linked Invoice's payment
// state, a real payment still goes through billing.js's collectPayment.

// POST /insurance-claim — create a Draft claim. Body: { patientId, invoiceId?,
// insuranceProvider, policyNumber, claimedAmount, notes? }.
export function createInsuranceClaim(payload) {
  return unwrap(api.post("/insurance-claim", payload));
}

// PUT /insurance-claim/{id} — edit provider/policyNumber/claimedAmount/notes.
// Backend only allows this while the claim is still Draft.
export function updateInsuranceClaim(id, payload) {
  return unwrap(api.put(`/insurance-claim/${id}`, payload));
}

// PATCH /insurance-claim/{id}/submit — Draft -> Submitted. Body: { claimNumber? }.
export function submitInsuranceClaim(id, payload) {
  return unwrap(api.patch(`/insurance-claim/${id}/submit`, payload));
}

// PATCH /insurance-claim/{id}/review — Submitted -> UnderReview. No body.
export function reviewInsuranceClaim(id) {
  return unwrap(api.patch(`/insurance-claim/${id}/review`));
}

// PATCH /insurance-claim/{id}/approve — UnderReview -> Approved. Body:
// { approvedAmount, notes? }.
export function approveInsuranceClaim(id, payload) {
  return unwrap(api.patch(`/insurance-claim/${id}/approve`, payload));
}

// PATCH /insurance-claim/{id}/reject — UnderReview -> Rejected. Body: { notes? }.
export function rejectInsuranceClaim(id, payload) {
  return unwrap(api.patch(`/insurance-claim/${id}/reject`, payload));
}

// PATCH /insurance-claim/{id}/mark-paid — Approved -> Paid. No body.
export function markInsuranceClaimPaid(id) {
  return unwrap(api.patch(`/insurance-claim/${id}/mark-paid`));
}

// GET /insurance-claim/{id} — full InsuranceClaimResponseDTO.
export function getInsuranceClaim(id) {
  return unwrap(api.get(`/insurance-claim/${id}`));
}

// GET /insurance-claim/patient/{patientId}/history — lighter InsuranceClaimSummaryDTO
// list for a patient's claim history (fetch getInsuranceClaim for full detail).
export function getPatientInsuranceClaimHistory(patientId) {
  return unwrap(api.get(`/insurance-claim/patient/${patientId}/history`));
}
