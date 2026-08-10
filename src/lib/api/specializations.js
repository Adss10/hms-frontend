import api, { unwrap } from "../apiClient";

// GET /specialization/active — unpaged, active-only list for dropdowns.
export function listActiveSpecializations() {
  return unwrap(api.get("/specialization/active"));
}
