import api, { unwrap } from "../apiClient";

// Consultation is the clinical encounter record for one Appointment.
// Status is "Draft" while being written, "Finalized" once locked — see
// ghm.hms.enums.ConsultationStatus. Finalizing is irreversible (no
// un-finalize endpoint on the backend).

// POST /consultation/appointment/{appointmentId} — starts a new consultation
// for a Checked-in / In-progress appointment. ConsultationCreateRequestDTO:
// chiefComplaint?, symptoms?, examinationFindings?, diagnosisNotes?,
// treatmentPlan?, notes? (all free text, all optional).
export function createConsultation(appointmentId, payload) {
  return unwrap(api.post(`/consultation/appointment/${appointmentId}`, payload));
}

// PUT /consultation/{id} — only permitted while status is "Draft".
// ConsultationUpdateRequestDTO has the same shape as the create DTO.
export function updateConsultation(id, payload) {
  return unwrap(api.put(`/consultation/${id}`, payload));
}

// PATCH /consultation/{id}/finalize — locks the consultation. Irreversible.
export function finalizeConsultation(id) {
  return unwrap(api.patch(`/consultation/${id}/finalize`));
}

// GET /consultation/{id} — full ConsultationResponseDTO.
export function getConsultation(id) {
  return unwrap(api.get(`/consultation/${id}`));
}

// GET /consultation/appointment/{appointmentId} — full ConsultationResponseDTO
// for the consultation tied to one appointment (404 if none started yet).
export function getConsultationByAppointment(appointmentId) {
  return unwrap(api.get(`/consultation/appointment/${appointmentId}`));
}

// GET /consultation/patient/{patientId}/history — List<ConsultationSummaryDTO>,
// newest first. Lighter shape than the full response (no symptoms/
// examinationFindings/treatmentPlan) — fetch getConsultation(id) for the rest.
export function getConsultationPatientHistory(patientId) {
  return unwrap(api.get(`/consultation/patient/${patientId}/history`));
}

// ---- Diagnosis (structured, ICD-coded) ----
// Full CRUD under /consultation/{consultationId}/diagnosis, unwrapped
// (same shape as the patient sub-resources in patients.js). Only
// editable while the consultation is still Draft - the backend rejects
// create/update/delete once it's Finalized.
export const diagnoses = {
  list: async (consultationId) => (await api.get(`/consultation/${consultationId}/diagnosis`)).data,
  create: async (consultationId, payload) => (await api.post(`/consultation/${consultationId}/diagnosis`, payload)).data,
  update: async (consultationId, id, payload) => (await api.put(`/consultation/${consultationId}/diagnosis/${id}`, payload)).data,
  remove: (consultationId, id) => api.delete(`/consultation/${consultationId}/diagnosis/${id}`),
};
