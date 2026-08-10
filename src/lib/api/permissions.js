import api, { unwrap } from "../apiClient";

// GET /permission — grouped by module: [{ module, permissions: [{permissionId, action, description}] }]
export function listPermissionsByModule() {
  return unwrap(api.get("/permission"));
}
