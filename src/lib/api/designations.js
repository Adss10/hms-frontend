import api, { unwrap } from "../apiClient";

// GET /designation is paginated with no "active/unpaged" variant (unlike
// specialization) — pull a large page for dropdowns, same trick the dashboard
// widgets already use for doctors/staff/appointments.
export async function listAllDesignations() {
  const page = await unwrap(api.get("/designation", { params: { page: 0, size: 200 } }));
  return page.content ?? [];
}
