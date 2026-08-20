import api, { tokenStore, unwrap } from "./apiClient";

// POST /auth/login
// Returns LoginResponseDTO. If the user belongs to >1 hospital,
// requiresHospitalSelection is true and roles/permissions are not yet scoped.
export function login(email, password) {
  return unwrap(api.post("/auth/login", { email, password }));
}

// POST /auth/select-hospital — call once a hospital is chosen, to get a
// hospital-scoped token pair (needed when requiresHospitalSelection was true).
export function selectHospital(hospitalId) {
  return unwrap(api.post("/auth/select-hospital", { hospitalId }));
}

export function logout() {
  return api.post("/auth/log-out").finally(() => tokenStore.clear());
}

// POST /auth/forget-password — always returns the same generic success
// message regardless of whether the email exists, except the backend
// currently 404s on an unknown email (EmailNotFoundException) rather than
// masking it - surfaced as-is via err.response?.data?.message by the caller.
export function forgotPassword(email) {
  return unwrap(api.post("/auth/forget-password", { email }));
}

// POST /auth/reset-password?token=... — token comes from the emailed link's
// query string, not the body (matches AuthController.resetPassword's
// unannotated String token parameter, bound from the query param by name).
export function resetPassword(token, newPassword) {
  return unwrap(api.post(`/auth/reset-password?token=${encodeURIComponent(token)}`, { newPassword }));
}

// POST /auth/change-password — authenticated self-service change, requires
// the current password. Backend also logs out the user's other active
// sessions/devices on success (current session stays valid).
export function changePassword(currentPassword, newPassword) {
  return unwrap(api.post("/auth/change-password", { currentPassword, newPassword }));
}

// GET /user/me — publicly permitted route, scoped by the bearer token.
export function getCurrentUser() {
  return unwrap(api.get("/user/me"));
}

export function getCurrentUserPermissions() {
  return unwrap(api.get("/user/me/permissions"));
}
