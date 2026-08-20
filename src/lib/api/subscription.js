import api, { unwrap } from "../apiClient";

// Mirrors ghm.hms.controller.SubscriptionSelfController — hospital-scoped
// self-service, hospitalId always comes from the caller's own JWT on the
// backend. Deliberately never permission/feature/status-gated (same tier
// as /user/me) so these two calls succeed even for a SUSPENDED hospital.

// GET /subscription/me — SubscriptionEntitlementsResponseDTO: { planName,
// priceMonthly, currency, status, accessLevel, trialEndsAt,
// gracePeriodEndsAt, nextBillingDate, features: [...], limits: {...},
// usage: {...}, billingBanner }.
export function getMyEntitlements() {
  return unwrap(api.get("/subscription/me"));
}

// GET /subscription/me/invoices — List<SubscriptionInvoiceResponseDTO>.
export function getMyInvoices() {
  return unwrap(api.get("/subscription/me/invoices"));
}

// POST /subscription/me/invoices/{id}/checkout — RazorpayOrderResponseDTO:
// { orderId, amountPaise, currency, keyId, invoiceNumber, billingEmail }.
// Creates a fresh Razorpay Order for the invoice's exact outstanding
// balance; the frontend opens Checkout.js with this response directly.
export function createInvoiceCheckout(invoiceId) {
  return unwrap(api.post(`/subscription/me/invoices/${invoiceId}/checkout`));
}

// POST /subscription/me/invoices/{id}/verify — body: { razorpayOrderId,
// razorpayPaymentId, razorpaySignature } from Checkout.js's success
// handler. Returns the updated SubscriptionInvoiceResponseDTO.
export function verifyInvoicePayment(invoiceId, payload) {
  return unwrap(api.post(`/subscription/me/invoices/${invoiceId}/verify`, payload));
}

// GET /subscription/me/plans — active-only List<PlanResponseDTO>, for the
// plan picker shown when getMyEntitlements().accessLevel === "NO_SUBSCRIPTION".
export function listMyAvailablePlans() {
  return unwrap(api.get("/subscription/me/plans"));
}

// POST /subscription/me/subscribe — body: { planId }. First-subscription
// only (rejected if the hospital already has one) — creates an ACTIVE
// subscription immediately, plus a first Issued invoice if the plan isn't
// free (payable via the existing checkout/verify calls above).
export function subscribeToPlan(planId) {
  return unwrap(api.post("/subscription/me/subscribe", { planId }));
}
