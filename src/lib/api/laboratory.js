import api, { unwrap } from "../apiClient";

// Backend ground truth: LabTestController + LabOrderController (Spring Boot).
// Every payload here is wrapped as { status, statusCode, statusMessage, data } -
// use `unwrap` for all of them, same as the rest of the backend.
//
// IMPORTANT: there is NO bare "list all lab orders" endpoint. Orders are only
// reachable by consultation id (getByConsultation) or by patient history
// (getPatientHistory) - confirmed by reading LabOrderController.java in full.
// Do not add a listLabOrders() here; it doesn't exist on the backend.
//
// Also note: GET /lab-test only accepts `page`/`size` - there is no server-side
// search/filter query param (LabTestController.getAll takes just page & size,
// LabTestRepository only has findAllByHospital_Id). Any "search" UI over the
// catalog has to filter client-side over fetched pages.

// ---- Lab Test catalog (hospital-owned) ----

// GET /lab-test - Page<LabTestResponseDTO>, sorted by testName asc server-side.
export function listLabTests(params = {}) {
  return unwrap(api.get("/lab-test", { params }));
}

export function getLabTest(id) {
  return unwrap(api.get(`/lab-test/${id}`));
}

export function createLabTest(payload) {
  return unwrap(api.post("/lab-test", payload));
}

export function updateLabTest(id, payload) {
  return unwrap(api.put(`/lab-test/${id}`, payload));
}

// Note: the backend refuses this (400, IdLinkedException) once a test has
// ever been used on a LabOrderItem - "Cannot delete this test - it has
// already been ordered at least once. Deactivate it instead." Surface
// err.response?.data?.message to the user rather than a generic failure.
export function deleteLabTest(id) {
  return unwrap(api.delete(`/lab-test/${id}`));
}

// ---- Lab Orders ----

// POST /lab-order/consultation/{consultationId}
// payload: { priority: "ROUTINE"|"URGENT"|"STAT", notes, items: [{ labTestId, notes }] }
export function createLabOrder(consultationId, payload) {
  return unwrap(api.post(`/lab-order/consultation/${consultationId}`, payload));
}

// GET /lab-order/{id} - full order + every item (LabOrderResponseDTO).
export function getLabOrder(id) {
  return unwrap(api.get(`/lab-order/${id}`));
}

// GET /lab-order/consultation/{consultationId} - List<LabOrderResponseDTO>.
export function getLabOrdersByConsultation(consultationId) {
  return unwrap(api.get(`/lab-order/consultation/${consultationId}`));
}

// GET /lab-order/patient/{patientId}/history - List<LabOrderSummaryDTO>
// (lighter shape: id, consultationId, doctorId/Name, priority, orderedAt,
// itemCount, pendingCount - no items[], gated on LAB_ORDER_VIEW_HISTORY not
// LAB_ORDER_READ).
export function getPatientLabHistory(patientId) {
  return unwrap(api.get(`/lab-order/patient/${patientId}/history`));
}

// ---- Per-item lifecycle actions (each its own backend permission) ----
// Every one of these returns the full, updated LabOrderResponseDTO (with all
// items), not just the one item that changed - use the response to refresh
// order state wholesale rather than refetching.

// PATCH /lab-order/{orderId}/items/{itemId}/collect-sample - Ordered -> SampleCollected.
export function collectSample(orderId, itemId) {
  return unwrap(api.patch(`/lab-order/${orderId}/items/${itemId}/collect-sample`));
}

// PATCH /lab-order/{orderId}/items/{itemId}/result - SampleCollected -> ResultEntered.
// payload: { resultValue (required), resultUnit, abnormalFlag, notes }
export function enterLabResult(orderId, itemId, payload) {
  return unwrap(api.patch(`/lab-order/${orderId}/items/${itemId}/result`, payload));
}

// PATCH /lab-order/{orderId}/items/{itemId}/verify - ResultEntered -> Verified.
export function verifyLabResult(orderId, itemId) {
  return unwrap(api.patch(`/lab-order/${orderId}/items/${itemId}/verify`));
}

// PATCH /lab-order/{orderId}/items/{itemId}/cancel - Ordered/SampleCollected/ResultEntered -> Cancelled.
export function cancelLabOrderItem(orderId, itemId) {
  return unwrap(api.patch(`/lab-order/${orderId}/items/${itemId}/cancel`));
}
