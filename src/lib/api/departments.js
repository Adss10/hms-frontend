import api, { unwrap } from "../apiClient";

// GET /department — unpaged, hospital-scoped, permission-free (any
// authenticated user; used as a picker across Staff/Doctor/Appointment/
// Inventory forms and filters). See DepartmentController.
export function listDepartments() {
  return unwrap(api.get("/department"));
}

export function getDepartment(id) {
  return unwrap(api.get(`/department/${id}`));
}

// Create/update/delete are DEPARTMENT_CREATE/UPDATE/DELETE-gated on the
// backend (Super Admin/Admin only) — see PermissionConstants.
export function createDepartment(payload) {
  return unwrap(api.post("/department", payload));
}

export function updateDepartment(id, payload) {
  return unwrap(api.put(`/department/${id}`, payload));
}

export function deleteDepartment(id) {
  return unwrap(api.delete(`/department/${id}`));
}
