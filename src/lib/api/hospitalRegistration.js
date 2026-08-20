import api, { unwrap } from "../apiClient";

// POST /hospital/register — public, unauthenticated (no token exists yet).
// Creates the Hospital (PENDING_APPROVAL) and its first admin in one call;
// the response is NOT a login session, the hospital isn't active until a
// Platform Admin approves it. See RegisterHospital.jsx.
export function registerHospital(payload) {
  return unwrap(api.post("/hospital/register", payload));
}
