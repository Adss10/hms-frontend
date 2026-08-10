import api, { unwrap } from "../apiClient";

// GET /user — search by name/email/type/status. Also used by the "register
// staff" flow to pick the User account being promoted to a Staff record
// (Staff creation requires an existing userId — see StaffCreateRequestDTO).
export function searchUsers(params = {}) {
  return unwrap(api.get("/user", { params }));
}

// GET /user/eligible-for-staff — the mirror image of searchUsers: users who
// do NOT yet have a Staff row in the current hospital (whether they have
// none at all, or only at a different hospital). This is what the "register
// staff member" picker must call, not searchUsers - searchUsers is scoped
// the opposite way (only users who already have a Staff row here), so a
// freshly created user is invisible to it until a Staff record already
// exists for them, which is exactly the chicken-and-egg this endpoint
// avoids. Requires STAFF_CREATE, not USER_READ.
export function searchUsersEligibleForStaff(params = {}) {
  return unwrap(api.get("/user/eligible-for-staff", { params }));
}

export function getUser(id) {
  return unwrap(api.get(`/user/${id}`));
}

export function createUser(payload) {
  return unwrap(api.post("/user", payload));
}

export function updateUser(id, payload) {
  return unwrap(api.put(`/user/${id}`, payload));
}

export function activateUser(id) {
  return unwrap(api.patch(`/user/${id}/activate`));
}

export function deactivateUser(id) {
  return unwrap(api.patch(`/user/${id}/deactivate`));
}

export function lockUser(id) {
  return unwrap(api.patch(`/user/${id}/lock`));
}

export function unlockUser(id) {
  return unwrap(api.patch(`/user/${id}/unlock`));
}

// Returns { message, temporaryPassword } — the temp password is shown once,
// the backend doesn't store or re-display it.
export function resetUserPassword(id) {
  return unwrap(api.post(`/user/${id}/reset-password`));
}

export function deleteUser(id) {
  return unwrap(api.delete(`/user/${id}`));
}
