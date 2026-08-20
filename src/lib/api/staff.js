import api, { downloadDocument, unwrap } from "../apiClient";

// GET /staff — Page<StaffResponseDTO>, scoped to the active hospital.
export function listStaff(params = {}) {
  return unwrap(api.get("/staff", { params }));
}

export async function getStaffCount(isActive) {
  const page = await listStaff({ page: 0, size: 1, isActive });
  return page.totalElements ?? 0;
}

// Pulls enough rows to build a client-side "staff per department" breakdown.
export async function listAllStaffForBreakdown() {
  const page = await listStaff({ page: 0, size: 500 });
  return page.content ?? [];
}

export function getStaff(id) {
  return unwrap(api.get(`/staff/${id}`));
}

export function createStaff(payload) {
  return unwrap(api.post("/staff", payload));
}

export function updateStaff(id, payload) {
  return unwrap(api.put(`/staff/${id}`, payload));
}

export function activateStaff(id) {
  return unwrap(api.patch(`/staff/${id}/activate`));
}

export function deactivateStaff(id) {
  return unwrap(api.patch(`/staff/${id}/deactivate`));
}

export function deleteStaff(id) {
  return unwrap(api.delete(`/staff/${id}`));
}

// Self-service - the current user's own pending "join this hospital as
// staff" invites, across every hospital, not just the active one.
export function listMyStaffInvites() {
  return unwrap(api.get("/staff/invites/me"));
}

export function acceptStaffInvite(id) {
  return unwrap(api.patch(`/staff/invites/${id}/accept`));
}

export function declineStaffInvite(id) {
  return unwrap(api.patch(`/staff/invites/${id}/decline`));
}

// Full profile (staff + qualifications + specializations + experience +
// availability + documents in one call) - unwrapped, same as patient profile.
export async function getStaffProfile(staffId) {
  const res = await api.get(`/staff/${staffId}/profile`);
  return res.data;
}

// Generic CRUD factory, same shape as the patient sub-resources: every staff
// sub-resource is GET list, POST create, PUT update, DELETE remove under
// /staff/{staffId}/<segment>, all unwrapped.
function subResource(segment) {
  const base = (staffId) => `/staff/${staffId}/${segment}`;
  return {
    list: async (staffId) => (await api.get(base(staffId))).data,
    create: async (staffId, payload) => (await api.post(base(staffId), payload)).data,
    update: async (staffId, id, payload) => (await api.put(`${base(staffId)}/${id}`, payload)).data,
    remove: (staffId, id) => api.delete(`${base(staffId)}/${id}`),
  };
}

export const staffQualifications = subResource("qualification");
export const staffSpecializations = subResource("specialization");
export const staffExperience = subResource("experience");
export const staffAvailability = subResource("availability");

// Dated shifts (StaffScheduleController) - distinct from staffAvailability's
// recurring weekly template. This is what actually gates appointment
// booking: AppointmentServiceImpl.assertWithinDoctorSchedule() checks these
// exact rows, not staffAvailability, so a doctor with none configured here
// can never be booked.
export const staffSchedule = subResource("schedule");

export const staffDocuments = {
  list: async (staffId) => (await api.get(`/staff/${staffId}/documents`)).data,

  upload: async (staffId, file, documentName, documentType) => {
    const form = new FormData();
    form.append("file", file);
    if (documentName) form.append("documentName", documentName);
    if (documentType) form.append("documentType", documentType);
    const res = await api.post(`/staff/${staffId}/documents`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  download: (staffId, id, filename) => downloadDocument(`/staff/${staffId}/documents/${id}/download`, filename),

  remove: (staffId, id) => api.delete(`/staff/${staffId}/documents/${id}`),
};
