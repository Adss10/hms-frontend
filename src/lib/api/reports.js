import api, { unwrap } from "../apiClient";

// Mirrors ghm.hms.controller.ReportsController. from/to are ISO date
// strings (YYYY-MM-DD), inclusive on both ends.

// GET /reports/operational — OperationalReportDTO: { appointmentVolumeByDay:
// [{date,count}], bedOccupancy: [{wardName,occupied,total}], staffUtilization:
// [{label,count}], patientRegistrationTrend: [{date,count}] }.
export function getOperationalReport(from, to) {
  return unwrap(api.get("/reports/operational", { params: { from, to } }));
}

// GET /reports/financial — FinancialReportDTO: { revenueByDay: [{date,amount}],
// paymentMethodBreakdown: [{label,amount}], outstandingBalance (snapshot, not
// date-scoped), billedTotal, collectedTotal (both scoped to from/to).
export function getFinancialReport(from, to) {
  return unwrap(api.get("/reports/financial", { params: { from, to } }));
}

// GET /reports/export/{entity} — CSV download. entity is one of
// patients/appointments/prescriptions/lab-orders/invoices. Needs the auth
// header, so this can't be a plain <a href> — fetch the bytes as a blob and
// trigger a client-side save, same pattern as staffDocuments.download.
export async function exportReportCsv(entity, from, to) {
  const res = await api.get(`/reports/export/${entity}`, { params: { from, to }, responseType: "blob" });
  const url = window.URL.createObjectURL(res.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${entity}-${from}-to-${to}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
