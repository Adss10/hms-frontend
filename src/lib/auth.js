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

// GET /user/me — publicly permitted route, scoped by the bearer token.
export function getCurrentUser() {
  return unwrap(api.get("/user/me"));
}

export function getCurrentUserPermissions() {
  return unwrap(api.get("/user/me/permissions"));
}
