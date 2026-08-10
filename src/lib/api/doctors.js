import api, { unwrap } from "../apiClient";

// GET /doctor — Page<DoctorSummaryDTO>, scoped to the active hospital.
export function listDoctors(params = {}) {
  return unwrap(api.get("/doctor", { params }));
}

export async function getDoctorCount() {
  const page = await listDoctors({ page: 0, size: 1 });
  return page.totalElements ?? 0;
}

// Pulls enough rows to build a client-side "doctors per department" breakdown.
// There's no dedicated aggregation endpoint, so this fetches a large page and
// reduces it locally — fine at hospital-department scale, not meant for huge datasets.
export async function listAllDoctorsForBreakdown() {
  const page = await listDoctors({ page: 0, size: 500 });
  return page.content ?? [];
}

export function getDoctor(id) {
  return unwrap(api.get(`/doctor/${id}`));
}

export function createDoctor(payload) {
  return unwrap(api.post("/doctor", payload));
}

export function updateDoctor(id, payload) {
  return unwrap(api.put(`/doctor/${id}`, payload));
}

export function deleteDoctor(id) {
  return unwrap(api.delete(`/doctor/${id}`));
}

export function updateDoctorAvailability(id, availabilityStatus) {
  return unwrap(api.patch(`/doctor/${id}/availability`, { availabilityStatus }));
}

// id omitted -> the logged-in user's own doctor profile.
export function getDoctorProfile(id) {
  return unwrap(api.get("/doctor/profile", { params: id ? { id } : {} }));
}

export function getDoctorStatistics(id) {
  return unwrap(api.get("/doctor/statistics", { params: id ? { id } : {} }));
}

export const doctorNotes = {
  list: async (doctorId) => (await api.get(`/doctor/${doctorId}/notes`)).data,
  create: async (doctorId, noteText) => (await api.post(`/doctor/${doctorId}/notes`, { noteText })).data,
  remove: (doctorId, id) => api.delete(`/doctor/${doctorId}/notes/${id}`),
};

export const doctorDocuments = {
  list: async (doctorId) => (await api.get(`/doctor/${doctorId}/documents`)).data,

  upload: async (doctorId, file, documentName, documentType) => {
    const form = new FormData();
    form.append("file", file);
    if (documentName) form.append("documentName", documentName);
    if (documentType) form.append("documentType", documentType);
    const res = await api.post(`/doctor/${doctorId}/documents`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  download: async (doctorId, id, filename) => {
    const res = await api.get(`/doctor/${doctorId}/documents/${id}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "document";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  remove: (doctorId, id) => api.delete(`/doctor/${doctorId}/documents/${id}`),
};
