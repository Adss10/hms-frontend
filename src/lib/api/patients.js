import api, { downloadDocument, unwrap } from "../apiClient";

// NOTE on response shapes: the main /patient endpoints (list/create/update/etc.)
// wrap their payload as { status, statusCode, statusMessage, data }, same as the
// rest of the backend — use `unwrap`. The /patient/{id}/profile and sub-resource
// endpoints (allergy, vaccination, medical-history, family-history,
// emergency-contact, documents) return the payload directly, unwrapped — so those
// helpers below read `res.data` instead.

// ---- Core patient CRUD ----

// GET /patient — Page<PatientResponseDTO>.
export function listPatients(params = {}) {
  return unwrap(api.get("/patient", { params }));
}

// Convenience: most recently registered patients, for a "recent activity" feed.
export function listRecentPatients(size = 5) {
  return listPatients({ page: 0, size, sortBy: "createdAt", sortDir: "desc" });
}

// Convenience: just the total count, via a 1-row page.
export async function getPatientCount() {
  const page = await listPatients({ page: 0, size: 1 });
  return page.totalElements ?? 0;
}

export function getPatient(id) {
  return unwrap(api.get(`/patient/${id}`));
}

export function getPatientByMrn(mrn) {
  return unwrap(api.get(`/patient/mrn/${mrn}`));
}

export function registerPatient(payload) {
  return unwrap(api.post("/patient", payload));
}

export function updatePatient(id, payload) {
  return unwrap(api.put(`/patient/${id}`, payload));
}

export function activatePatient(id) {
  return unwrap(api.patch(`/patient/${id}/activate`));
}

export function deactivatePatient(id) {
  return unwrap(api.patch(`/patient/${id}/deactivate`));
}

export function deletePatient(id) {
  return unwrap(api.delete(`/patient/${id}`));
}

// ---- Full clinical profile (patient + every sub-resource in one call) ----

export async function getPatientProfile(patientId) {
  const res = await api.get(`/patient/${patientId}/profile`);
  return res.data;
}

// ---- Generic CRUD factory for the patient sub-resources ----
// Every sub-resource (allergy, vaccination, medical-history, family-history,
// emergency-contact) exposes the same shape: GET list, POST create, PUT update,
// DELETE remove, all scoped under /patient/{patientId}/<segment>, all unwrapped.
function subResource(segment) {
  const base = (patientId) => `/patient/${patientId}/${segment}`;
  return {
    list: async (patientId) => (await api.get(base(patientId))).data,
    create: async (patientId, payload) => (await api.post(base(patientId), payload)).data,
    update: async (patientId, id, payload) => (await api.put(`${base(patientId)}/${id}`, payload)).data,
    remove: (patientId, id) => api.delete(`${base(patientId)}/${id}`),
  };
}

export const patientAllergies = subResource("allergy");
export const patientVaccinations = subResource("vaccination");
export const patientMedicalHistory = subResource("medical-history");
export const patientFamilyHistory = subResource("family-history");
export const patientEmergencyContacts = subResource("emergency-contact");

// Consent forms and feedback don't have a backend PUT/DELETE-or-PUT
// respectively (see PermissionConstants.CONSENT_FORM_*/FEEDBACK_* -
// deliberately create+delete only / create-only) - the generic factory
// still defines .update()/.remove() on these, but SubResourceSection is
// told canEditItem/canDeleteItem=false for them so those paths never
// actually get called.
export const patientConsentForms = subResource("consent-form");
export const patientEmergencyCases = subResource("emergency-case");
export const patientFeedback = subResource("feedback");

// ---- Documents (file upload/download, not a plain JSON CRUD shape) ----

export const patientDocuments = {
  list: async (patientId) => (await api.get(`/patient/${patientId}/documents`)).data,

  upload: async (patientId, file, documentName, documentType) => {
    const form = new FormData();
    form.append("file", file);
    if (documentName) form.append("documentName", documentName);
    if (documentType) form.append("documentType", documentType);
    const res = await api.post(`/patient/${patientId}/documents`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  // Downloads need the auth header, so this can't be a plain <a href>: fetch the
  // bytes as a blob and trigger a client-side save. See downloadDocument in
  // apiClient.js for why it also has to handle a JSON {downloadUrl} response.
  download: (patientId, id, filename) => downloadDocument(`/patient/${patientId}/documents/${id}/download`, filename),

  remove: (patientId, id) => api.delete(`/patient/${patientId}/documents/${id}`),
};
