import api, { unwrap } from "../apiClient";

// GET /appointment — Page<AppointmentSummaryDTO>, ordered by appointmentDate
// then startTime. Accepts patientId/doctorId/departmentId/status/
// appointmentType/priority/fromDate/toDate/page/size.
export function listAppointments(params = {}) {
  return unwrap(api.get("/appointment", { params }));
}

// Convenience: every appointment scheduled for a single date (default: today).
export function listAppointmentsForDate(date, size = 100) {
  return listAppointments({ fromDate: date, toDate: date, page: 0, size });
}

export async function getAppointmentCountForDate(date) {
  const page = await listAppointmentsForDate(date, 1);
  return page.totalElements ?? 0;
}

// Pulls a wide window of appointments (for client-side monthly trend charts,
// since there's no dedicated appointment-stats endpoint on this backend).
export async function listAppointmentsInRange(fromDate, toDate, size = 1000) {
  const page = await listAppointments({ fromDate, toDate, page: 0, size });
  return page.content ?? [];
}

// Full detail (reason, cancellation info, etc.) — the list/calendar/queue
// endpoints only return the lighter AppointmentSummaryDTO.
export function getAppointment(id) {
  return unwrap(api.get(`/appointment/${id}`));
}

// CreateAppointmentRequestDTO: patientId, doctorId, departmentId,
// appointmentDate, startTime, appointmentType, priority?, reason?, notes?.
// endTime is intentionally NOT sent — the backend derives it from the
// doctor's consultation duration.
export function bookAppointment(payload) {
  return unwrap(api.post("/appointment", payload));
}

// RescheduleAppointmentRequestDTO: appointmentDate, startTime, reason?.
export function rescheduleAppointment(id, { appointmentDate, startTime, reason }) {
  return unwrap(api.post(`/appointment/${id}/reschedule`, { appointmentDate, startTime, reason }));
}

// UpdateAppointmentRequestDTO: appointmentType, priority, reason?, notes?.
// "Paperwork" fields only - patient/doctor/date/time aren't editable here
// (reschedule handles date/time, cancel+rebook handles patient/doctor).
// Backend rejects this once the appointment is Cancelled.
export function updateAppointment(id, payload) {
  return unwrap(api.put(`/appointment/${id}`, payload));
}

// Hard delete - backend only allows this while status is still Scheduled
// (anything touched further, including Cancelled, must stay as history).
export function deleteAppointment(id) {
  return unwrap(api.delete(`/appointment/${id}`));
}

// CancelAppointmentRequestDTO: cancellationReason is required.
export function cancelAppointment(id, cancellationReason) {
  return unwrap(api.post(`/appointment/${id}/cancel`, { cancellationReason }));
}

// Each status transition has its own dedicated endpoint - there's no
// generic "set status to X" call on this backend.
export function confirmAppointment(id) {
  return unwrap(api.post(`/appointment/${id}/confirm`));
}

export function checkInAppointment(id, notes) {
  return unwrap(api.post(`/appointment/${id}/check-in`, notes ? { notes } : undefined));
}

export function completeAppointment(id) {
  return unwrap(api.post(`/appointment/${id}/complete`));
}

export function markAppointmentNoShow(id) {
  return unwrap(api.post(`/appointment/${id}/no-show`));
}

// A single doctor's appointments across a date range, for a calendar-style
// view. doctorId is a path segment here, not a query param.
export function getDoctorCalendar(doctorId, fromDate, toDate) {
  return unwrap(api.get(`/appointment/doctor/${doctorId}`, { params: { fromDate, toDate } }));
}

// A single doctor's day, ordered for walk-up/check-in triage.
export function getDoctorQueue(doctorId, date) {
  return unwrap(api.get("/appointment/queue", { params: { doctorId, date } }));
}

// Booking flow step 4: open slots for a doctor on a date, derived from
// their schedule minus consultation duration minus existing bookings.
export function getDoctorAvailability(doctorId, date) {
  return unwrap(api.get("/appointment/availability", { params: { doctorId, date } }));
}
