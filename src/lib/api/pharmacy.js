import api, { unwrap } from "../apiClient";

// Backend ground truth: DrugController / DrugBatchController / DispensingController
// (ghm.hms.controller, hms-doctor-module). Every endpoint below wraps its payload
// as { status, statusCode, statusMessage, data }, same as the rest of the backend,
// so every call here goes through `unwrap`.

// ---- Drug catalog (hospital-owned medicine list) ----

// GET /drug?page=&size= — Page<DrugResponseDTO>, always sorted by name asc.
// NOTE: the backend does not expose a name/search query param on this endpoint
// (only page/size) — callers that need text search do it client-side.
export function listDrugs(params = {}) {
  return unwrap(api.get("/drug", { params }));
}

export function getDrug(id) {
  return unwrap(api.get(`/drug/${id}`));
}

export function createDrug(payload) {
  return unwrap(api.post("/drug", payload));
}

export function updateDrug(id, payload) {
  return unwrap(api.put(`/drug/${id}`, payload));
}

// Backend rejects this (400) if the drug already has stock batches recorded
// against it - it asks the caller to deactivate (PUT with isActive:false)
// instead of deleting.
export function deleteDrug(id) {
  return unwrap(api.delete(`/drug/${id}`));
}

// GET /drug/low-stock — drugs whose total available stock has fallen at/under
// their reorderLevel. Gated on PHARMACY_READ (not DRUG_READ) on the backend.
export function getLowStockDrugs() {
  return unwrap(api.get("/drug/low-stock"));
}

// ---- Drug batches (stock lots for a Drug) ----

// "Receiving stock" is just recording a new batch.
export function receiveStock(drugId, payload) {
  return unwrap(api.post(`/drug/${drugId}/batch`, payload));
}

export function listDrugBatches(drugId) {
  return unwrap(api.get(`/drug/${drugId}/batch`));
}

// Manual stock-adjust: sets quantityAvailable directly (e.g. after a physical
// count), with a mandatory reason. Not a delta - it's the new absolute value.
export function adjustStock(drugId, batchId, payload) {
  return unwrap(api.patch(`/drug/${drugId}/batch/${batchId}/adjust`, payload));
}

// GET /drug-batch/expiring?withinDays= — note this lives under /drug-batch,
// not nested under /drug/{drugId}, since it spans every drug at once.
export function getExpiringSoon(withinDays = 30) {
  return unwrap(api.get("/drug-batch/expiring", { params: { withinDays } }));
}

// ---- Dispensing (fulfilling a Prescription against specific batches) ----

export function createDispensing(prescriptionId, payload) {
  return unwrap(api.post(`/dispensing/prescription/${prescriptionId}`, payload));
}

export function getDispensing(id) {
  return unwrap(api.get(`/dispensing/${id}`));
}

export function listDispensingByPrescription(prescriptionId) {
  return unwrap(api.get(`/dispensing/prescription/${prescriptionId}`));
}

// GET /dispensing/patient/{patientId}/history — lighter DispensingSummaryDTO
// list (no item breakdown), gated on the separate PHARMACY_VIEW_HISTORY perm.
export function getPatientDispensingHistory(patientId) {
  return unwrap(api.get(`/dispensing/patient/${patientId}/history`));
}

// GET /prescription/queue — Active prescriptions with no Dispensing record
// against them yet, oldest first. Gated on PHARMACY_READ, not
// PRESCRIPTION_READ - see PrescriptionController's comment on that endpoint.
export function getPendingPrescriptions() {
  return unwrap(api.get("/prescription/queue"));
}

// GET /dispensing/today — hospital-wide, today only.
export function getTodayDispensing() {
  return unwrap(api.get("/dispensing/today"));
}

// ---- Minimal read of Prescription, for dispensing context only ----
// Prescription itself is owned by a different module/agent - this app doesn't
// build any Prescription UI. This one read-only call just pulls enough
// (patient, doctor, status, prescribed items) so the Dispensing screen can
// show a pharmacist what they're fulfilling. Gated by PRESCRIPTION_READ on
// the backend; callers should treat a failure here as "context unavailable",
// not a fatal error for the page.
export function getPrescription(id) {
  return unwrap(api.get(`/prescription/${id}`));
}
