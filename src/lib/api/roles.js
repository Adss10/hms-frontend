import api, { unwrap } from "../apiClient";

export function listRoles(params = {}) {
  return unwrap(api.get("/role", { params: { page: 0, size: 100, ...params } }));
}

export function getRole(id) {
  return unwrap(api.get(`/role/${id}`));
}

export function createRole(payload) {
  return unwrap(api.post("/role", payload));
}

export function updateRole(id, payload) {
  return unwrap(api.put(`/role/${id}`, payload));
}

export function deleteRole(id) {
  return unwrap(api.delete(`/role/${id}`));
}

// { roleId, permissionIds } for every role — used to show an "N permissions"
// count on the roles list without a separate call per row.
export function listAllRolePermissions() {
  return unwrap(api.get("/assign-permission/matrix"));
}

// { permissionIds, messages } for one role.
export function getRolePermissions(roleId) {
  return unwrap(api.get(`/assign-permission/matrix/${roleId}`));
}

// entries: [{ permissionId, isAssigned }, ...] — full desired state for the role,
// not a diff; send every permission you want checked as isAssigned:true and
// (if the backend expects explicit unassign) the rest as isAssigned:false.
export function saveRolePermissions(roleId, entries) {
  return unwrap(api.post(`/assign-permission/matrix/${roleId}`, entries));
}
