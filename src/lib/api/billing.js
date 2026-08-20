import api, { unwrap, downloadDocument } from "../apiClient";

// Mirrors ghm.hms.controller.InvoiceController on the backend. There is
// still no bare "list all invoices" endpoint — most lookups go by id
// (getInvoice) or by patient (getPatientInvoiceHistory). The one exception,
// added for the billing dashboard, is the hospital-wide outstanding-invoice
// queue below. All of these responses use the standard { status, statusCode,
// statusMessage, data } envelope, so every helper here goes through `unwrap`.

// POST /invoice — create a new invoice for a patient. Body: InvoiceCreateRequestDTO
// ({ patientId, dueDate?, discountAmount?, taxAmount?, notes?, items: [{ itemType,
// description, referenceType?, referenceId?, quantity?, unitPrice }] }).
export function createInvoice(payload) {
  return unwrap(api.post("/invoice", payload));
}

// PUT /invoice/{id} — replace an invoice's editable fields + items. Backend only
// allows this while the invoice is still Unpaid; patientId is not editable here.
export function updateInvoice(id, payload) {
  return unwrap(api.put(`/invoice/${id}`, payload));
}

// PATCH /invoice/{id}/cancel — backend rejects this if the invoice already has
// payments recorded (refund them first) or is already Cancelled.
export function cancelInvoice(id) {
  return unwrap(api.patch(`/invoice/${id}/cancel`));
}

// GET /invoice/{id} — full detail: items, payments (with refundedAmount/netAmount
// per payment), and server-computed totals/status.
export function getInvoice(id) {
  return unwrap(api.get(`/invoice/${id}`));
}

// GET /invoice/patient/{patientId}/history — lighter InvoiceSummaryDTO list for a
// patient's billing history (no items/payments detail — fetch getInvoice for that).
export function getPatientInvoiceHistory(patientId) {
  return unwrap(api.get(`/invoice/patient/${patientId}/history`));
}

// POST /invoice/{invoiceId}/payment — record a payment (full or partial) against an
// invoice. Body: PaymentRequestDTO ({ amount, method, referenceNumber?, notes? }).
// Backend rejects amounts exceeding the current outstanding balance.
export function collectPayment(invoiceId, payload) {
  return unwrap(api.post(`/invoice/${invoiceId}/payment`, payload));
}

// POST /invoice/{invoiceId}/payment/{paymentId}/refund — refund against a specific
// payment. Body: RefundRequestDTO ({ amount, reason }). Backend rejects amounts
// exceeding that payment's remaining refundable amount (amount - already refunded).
export function refundPayment(invoiceId, paymentId, payload) {
  return unwrap(api.post(`/invoice/${invoiceId}/payment/${paymentId}/refund`, payload));
}

// GET /invoice/queue — hospital-wide, invoices still Unpaid or
// PartiallyPaid, earliest due date first (no due date last). The billing
// dashboard's work queue — InvoiceQueueItemDTO: { invoiceId, invoiceNumber,
// patientId, patientName, status, totalAmount, balanceAmount, dueDate,
// issuedAt }.
export function getInvoiceQueue() {
  return unwrap(api.get("/invoice/queue"));
}

// GET /invoice/collections/today — gross payments collected today for the
// hospital (not net of same-day refunds). { totalCollected, paymentCount }.
export function getTodayCollections() {
  return unwrap(api.get("/invoice/collections/today"));
}

// GET /invoice/{id}/pdf — server-rendered invoice PDF, always a direct
// application/pdf stream (never the presigned-redirect case downloadDocument
// also handles).
export function downloadInvoicePdf(id, invoiceNumber) {
  return downloadDocument(`/invoice/${id}/pdf`, `${invoiceNumber || `invoice-${id}`}.pdf`);
}
