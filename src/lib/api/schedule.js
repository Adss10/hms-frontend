import api, { unwrap } from "../apiClient";

// Backend ground truth: ScheduleController. Unlike most of the backend,
// this endpoint's response is a raw Spring Page<StaffScheduleResponseDTO>
// (content/totalElements/totalPages/...), NOT wrapped in the usual
// { status, statusCode, statusMessage, data } envelope - so this reads
// res.data directly rather than going through `unwrap`. Per-shift
// create/update/delete lives under /staff/{staffId}/schedule instead (see
// staffSchedule in lib/api/staff.js) - this is the read-only, hospital-wide
// query counterpart, gated on SCHEDULE_VIEW_ALL.

// GET /schedule/roster - params: staffId?, fromDate?, toDate?, shiftType?,
// departmentId?, designationId?, page, size. Sorted server-side by
// shiftDate then startTime ascending.
export async function getRoster(params = {}) {
  const res = await api.get("/schedule/roster", { params });
  return res.data;
}

// Self-service - the current user's own shifts across every hospital they
// work at. These go through the standard envelope, unlike getRoster above.
export function listMyShifts() {
  return unwrap(api.get("/schedule/me"));
}

export function acceptShift(id) {
  return unwrap(api.patch(`/schedule/me/${id}/accept`));
}

export function declineShift(id) {
  return unwrap(api.patch(`/schedule/me/${id}/decline`));
}

// Read-only: this staff member's schedule at their OTHER hospitals - only
// hospitals where they're also currently accepted staff (see
// StaffScheduleServiceImpl.listOtherHospitalSchedules on the backend).
// Not wrapped in the usual envelope - matches getRoster's raw response.
export async function getOtherHospitalSchedule(staffId) {
  const res = await api.get(`/staff/${staffId}/schedule/other-hospitals`);
  return res.data;
}
