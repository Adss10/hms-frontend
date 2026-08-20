import api, { unwrap } from "../apiClient";

// Backend ground truth: RadiologyOrderController (Spring Boot). Every
// payload here is wrapped as { status, statusCode, statusMessage, data } -
// use `unwrap` for all of them, same as the rest of the backend.
//
// One order = one study = one result (unlike LabOrder's many-items-per-
// order shape) - the order's own `status` field carries the lifecycle:
// Pending -> InProgress -> Completed, or -> Cancelled from either of the
// first two.

// POST /radiology-order/consultation/{consultationId}
// payload: { modality, priority: "ROUTINE"|"URGENT"|"STAT", notes }
export function createRadiologyOrder(consultationId, payload) {
  return unwrap(api.post(`/radiology-order/consultation/${consultationId}`, payload));
}

// GET /radiology-order/{id}
export function getRadiologyOrder(id) {
  return unwrap(api.get(`/radiology-order/${id}`));
}

// GET /radiology-order/consultation/{consultationId} - List<RadiologyOrderResponseDTO>.
export function getRadiologyOrdersByConsultation(consultationId) {
  return unwrap(api.get(`/radiology-order/consultation/${consultationId}`));
}

// GET /radiology-order/patient/{patientId}/history - List<RadiologyOrderSummaryDTO>
// (lighter shape, no nested result - gated on RADIOLOGY_ORDER_VIEW_HISTORY
// not RADIOLOGY_ORDER_READ).
export function getPatientRadiologyHistory(patientId) {
  return unwrap(api.get(`/radiology-order/patient/${patientId}/history`));
}

// PATCH /radiology-order/{id}/start - Pending -> InProgress.
export function startRadiologyStudy(id) {
  return unwrap(api.patch(`/radiology-order/${id}/start`));
}

// PATCH /radiology-order/{id}/result - InProgress -> Completed.
// payload: { findings (required), reportUrl }
export function enterRadiologyResult(id, payload) {
  return unwrap(api.patch(`/radiology-order/${id}/result`, payload));
}

// PATCH /radiology-order/{id}/cancel - Pending/InProgress -> Cancelled.
export function cancelRadiologyOrder(id) {
  return unwrap(api.patch(`/radiology-order/${id}/cancel`));
}

// GET /radiology-order/queue - hospital-wide, orders still in status
// Pending or InProgress, STAT/URGENT first then oldest first. The
// radiologist dashboard's work queue - RadiologyQueueItemDTO: { orderId,
// patientId, patientName, modality, status, priority, orderedAt }.
export function getRadiologyQueue() {
  return unwrap(api.get("/radiology-order/queue"));
}
