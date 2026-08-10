import api, { unwrap } from "../apiClient";

// GET /department — unpaged, hospital-scoped. Read-only: there's no backend
// support yet for creating/editing/deleting departments, only for listing them
// (see DepartmentController on the backend), so this file has one export.
export function listDepartments() {
  return unwrap(api.get("/department"));
}
