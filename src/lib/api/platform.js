import api, { unwrap } from "../apiClient";

// Platform-admin-scoped endpoints - gated by @RequirePlatformAdmin on the
// backend (checked off userType directly), not the Staff/Role/Permission
// chain every hospital-scoped endpoint uses. A PlatformAdmin has no Staff
// row anywhere, so it never holds a permissions array - see AuthContext's
// session.permissions being empty for these sessions.

export function getPlatformStats() {
  return unwrap(api.get("/platform/stats"));
}

export function listPlatformHospitals() {
  return unwrap(api.get("/platform/hospitals"));
}

export function getPlatformHospital(id) {
  return unwrap(api.get(`/platform/hospitals/${id}`));
}

export function createHospital(payload) {
  return unwrap(api.post("/hospital", payload));
}

export function suspendHospital(id) {
  return unwrap(api.patch(`/hospital/${id}/suspend`));
}

export function activateHospital(id) {
  return unwrap(api.patch(`/hospital/${id}/activate`));
}

export function deleteHospital(id) {
  return unwrap(api.delete(`/hospital/${id}`));
}

// Approve/reject a self-registered hospital (status=PENDING_APPROVAL,
// see RegisterHospital.jsx) - both no-op with a 400 if the hospital isn't
// currently pending.
export function approveHospital(id) {
  return unwrap(api.post(`/platform/hospitals/${id}/approve`));
}

export function rejectHospital(id, reason) {
  return unwrap(api.post(`/platform/hospitals/${id}/reject`, reason ? { reason } : {}));
}

// Bootstraps a hospital's very first admin (User + Staff + 'Admin' role) -
// only works while the hospital has zero Staff rows (HospitalServiceImpl
// throws HOSPITAL_ADMIN_ALREADY_EXISTS otherwise). After that, the hospital's
// own admin adds everyone else through the normal Staff module.
export function createFirstHospitalAdmin(hospitalId, payload) {
  return unwrap(api.post(`/hospital/${hospitalId}/admin`, payload));
}

// Cross-hospital activity log - every filter is optional.
export function searchPlatformAudit(params = {}) {
  return unwrap(api.get("/platform/audit", { params }));
}

export function listAuditActions() {
  return unwrap(api.get("/platform/audit/actions"));
}

export function listAuditEntityTypes() {
  return unwrap(api.get("/platform/audit/entity-types"));
}

// Platform Admin account management - entirely separate account tier from
// hospital users/staff (lib/api/users.js, lib/api/staff.js). A PlatformAdmin
// has no Staff row anywhere, so these never take a hospitalId.

export function createPlatformUser(payload) {
  return unwrap(api.post("/platform/users", payload));
}

export function listPlatformUsers() {
  return unwrap(api.get("/platform/users"));
}

export function updatePlatformUser(id, payload) {
  return unwrap(api.put(`/platform/users/${id}`, payload));
}

export function activatePlatformUser(id) {
  return unwrap(api.patch(`/platform/users/${id}/activate`));
}

export function deactivatePlatformUser(id) {
  return unwrap(api.patch(`/platform/users/${id}/deactivate`));
}

export function lockPlatformUser(id) {
  return unwrap(api.patch(`/platform/users/${id}/lock`));
}

export function unlockPlatformUser(id) {
  return unwrap(api.patch(`/platform/users/${id}/unlock`));
}

export function resetPlatformUserPassword(id) {
  return unwrap(api.post(`/platform/users/${id}/reset-password`));
}

export function deletePlatformUser(id) {
  return unwrap(api.delete(`/platform/users/${id}`));
}

// SaaS plan catalog + per-hospital subscription assignment. A hospital with
// no row in listSubscriptions() is unrestricted - see V43 migration comment.

export function listPlans() {
  return unwrap(api.get("/platform/plans"));
}

export function createPlan(payload) {
  return unwrap(api.post("/platform/plans", payload));
}

export function updatePlan(id, payload) {
  return unwrap(api.put(`/platform/plans/${id}`, payload));
}

export function deletePlan(id) {
  return unwrap(api.delete(`/platform/plans/${id}`));
}

export function listSubscriptions() {
  return unwrap(api.get("/platform/subscriptions"));
}

export function assignSubscription(hospitalId, payload) {
  return unwrap(api.put(`/platform/subscriptions/${hospitalId}`, payload));
}
