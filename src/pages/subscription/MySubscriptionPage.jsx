import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { CalendarClock, CreditCard, Lock } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import {
  createInvoiceCheckout,
  getMyEntitlements,
  getMyInvoices,
  listMyAvailablePlans,
  subscribeToPlan,
  verifyInvoicePayment,
} from "../../lib/api/subscription.js";
import { FEATURE_LABELS } from "../../lib/features.js";

function PlanPicker({ onChoose, choosingPlanId }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    listMyAvailablePlans()
      .then(setPlans)
      .catch(() => setError("Couldn't load available plans."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card>
      <h3 className="mb-1 font-semibold">Choose a plan</h3>
      <p className="mb-4 text-sm text-ink-800/60">Your hospital doesn't have a plan yet — pick one to get started.</p>

      {error ? (
        <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
      ) : loading ? (
        <p className="py-8 text-center text-sm text-ink-800/40">Loading plans…</p>
      ) : plans.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-800/50">No plans are available right now. Contact your platform administrator.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.id} className="flex flex-col rounded-xl2 border border-ink-950/10 p-4">
              <h4 className="font-semibold">{plan.name}</h4>
              <p className="mt-1 text-lg font-bold">
                {plan.priceMonthly > 0 ? `₹${plan.priceMonthly}` : "Free"}
                {plan.priceMonthly > 0 ? <span className="text-xs font-normal text-ink-800/50"> /month</span> : null}
              </p>
              {plan.priceMonthly > 0 ? <p className="mt-0.5 text-xs font-medium text-brand-600">First 3 months: 50% off</p> : null}
              {plan.description ? <p className="mt-1 text-xs text-ink-800/50">{plan.description}</p> : null}
              <ul className="mt-3 flex-1 space-y-1 text-xs text-ink-800/60">
                <li>{plan.maxStaff != null ? `${plan.maxStaff} staff` : "Unlimited staff"}</li>
                <li>{plan.maxDoctors != null ? `${plan.maxDoctors} doctors` : "Unlimited doctors"}</li>
                <li>{plan.maxPatients != null ? `${plan.maxPatients} patients` : "Unlimited patients"}</li>
              </ul>
              <button
                onClick={() => onChoose(plan.id)}
                disabled={choosingPlanId != null}
                className="mt-4 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
              >
                {choosingPlanId === plan.id ? "Setting up…" : "Choose this plan"}
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// Only these statuses have an outstanding balance worth paying - a Draft
// invoice isn't issued yet, Paid/Void have nothing left to collect.
const PAYABLE_STATUSES = new Set(["Issued", "Overdue"]);

const STATUS_TONE = {
  TRIAL: "amber",
  ACTIVE: "brand",
  PAST_DUE: "amber",
  SUSPENDED: "rose",
  CANCELLED: "muted",
  EXPIRED: "muted",
};

const INVOICE_STATUS_TONE = { Draft: "muted", Issued: "amber", Paid: "brand", Overdue: "rose", Void: "muted" };

const USAGE_LABELS = { MAX_STAFF: "Staff", MAX_DOCTORS: "Doctors", MAX_PATIENTS: "Patients" };

function UsageMeter({ label, count, limit }) {
  const unlimited = limit == null;
  const pct = unlimited ? 0 : Math.min(100, Math.round((count / limit) * 100));
  const warn = !unlimited && pct >= 80 && pct < 100;
  const over = !unlimited && count >= limit;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink-950">{label}</span>
        <span className={over ? "font-medium text-accent-rose" : warn ? "font-medium text-accent-amber" : "text-ink-800/60"}>
          {count} {unlimited ? "· unlimited" : `/ ${limit}`}
        </span>
      </div>
      {!unlimited ? (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
          <div
            className={`h-full rounded-full ${over ? "bg-accent-rose" : warn ? "bg-accent-amber" : "bg-brand-500"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function MySubscriptionPage() {
  const [entitlements, setEntitlements] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [payingInvoiceId, setPayingInvoiceId] = useState(null);
  const [payError, setPayError] = useState(null);
  const [paySuccess, setPaySuccess] = useState(null);

  const [choosingPlanId, setChoosingPlanId] = useState(null);
  const [subscribeError, setSubscribeError] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    return Promise.all([getMyEntitlements(), getMyInvoices()])
      .then(([ent, inv]) => {
        setEntitlements(ent);
        setInvoices(inv);
      })
      .catch((err) => setError(err.response?.data?.message || "Couldn't load your subscription."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleChoosePlan(planId) {
    setSubscribeError(null);
    setChoosingPlanId(planId);
    subscribeToPlan(planId)
      .then(() => load())
      .catch((err) => setSubscribeError(err.response?.data?.message || "Couldn't set up this plan. Try again."))
      .finally(() => setChoosingPlanId(null));
  }

  function handlePayNow(invoice) {
    setPayError(null);
    setPaySuccess(null);
    setPayingInvoiceId(invoice.id);

    createInvoiceCheckout(invoice.id)
      .then((order) => {
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          order_id: order.orderId,
          name: "GHM · HMS",
          description: `Invoice ${order.invoiceNumber}`,
          prefill: { email: order.billingEmail },
          // Only card + UPI, per what this hospital's checkout should offer -
          // Amex specifically also needs enabling in the Razorpay Dashboard
          // itself, that's outside what this config can control.
          method: { card: true, upi: true, netbanking: false, wallet: false, paylater: false, emi: false },
          handler: (response) => {
            verifyInvoicePayment(invoice.id, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
              .then(() => {
                setPaySuccess(`Payment for ${order.invoiceNumber} confirmed.`);
                load();
              })
              .catch((err) => setPayError(err.response?.data?.message || "Payment could not be verified."))
              .finally(() => setPayingInvoiceId(null));
          },
          modal: { ondismiss: () => setPayingInvoiceId(null) },
        });
        rzp.on("payment.failed", () => setPayingInvoiceId(null));
        rzp.open();
      })
      .catch((err) => {
        setPayError(err.response?.data?.message || "Couldn't start the payment.");
        setPayingInvoiceId(null);
      });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Subscription</h1>
        <p className="text-sm text-ink-800/60">Your hospital's current plan, usage, and billing history.</p>
      </div>

      {error ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{error}</p> : null}
      {payError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{payError}</p> : null}
      {paySuccess ? <p className="rounded-lg bg-brand-50 px-4 py-2.5 text-sm text-brand-700">{paySuccess}</p> : null}
      {subscribeError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{subscribeError}</p> : null}

      {loading ? (
        <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
      ) : entitlements ? (
        <>
          {entitlements.accessLevel === "NO_SUBSCRIPTION" ? (
            <PlanPicker onChoose={handleChoosePlan} choosingPlanId={choosingPlanId} />
          ) : (
            <>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold">{entitlements.planName}</h3>
                      <Badge tone={STATUS_TONE[entitlements.status] ?? "muted"}>{entitlements.status}</Badge>
                      {entitlements.accessLevel !== "FULL" ? <Badge tone="rose">Read-only</Badge> : null}
                    </div>
                    {entitlements.priceMonthly != null ? (
                      <p className="mt-1 text-sm text-ink-800/60">
                        {entitlements.currency} {entitlements.priceMonthly}/month
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col items-end gap-1 text-sm text-ink-800/60">
                    {entitlements.trialEndsAt ? (
                      <span className="flex items-center gap-1.5">
                        <CalendarClock size={14} /> Trial ends {dayjs(entitlements.trialEndsAt).format("MMM D, YYYY")}
                      </span>
                    ) : null}
                    {entitlements.gracePeriodEndsAt ? (
                      <span className="flex items-center gap-1.5">
                        <CalendarClock size={14} /> Grace period ends {dayjs(entitlements.gracePeriodEndsAt).format("MMM D, YYYY")}
                      </span>
                    ) : null}
                    {entitlements.nextBillingDate ? (
                      <span className="flex items-center gap-1.5">
                        <CreditCard size={14} /> Next billing {dayjs(entitlements.nextBillingDate).format("MMM D, YYYY")}
                      </span>
                    ) : null}
                  </div>
                </div>

                {entitlements.billingBanner ? (
                  <p className="mt-4 rounded-lg bg-accent-amber/10 px-4 py-2.5 text-sm text-accent-amber">{entitlements.billingBanner}</p>
                ) : null}
              </Card>

              <Card>
                <h3 className="mb-4 font-semibold">Usage</h3>
                <div className="grid gap-5 sm:grid-cols-3">
                  {Object.keys(USAGE_LABELS).map((key) => (
                    <UsageMeter
                      key={key}
                      label={USAGE_LABELS[key]}
                      count={entitlements.usage?.[key] ?? 0}
                      limit={entitlements.limits?.[key] ?? null}
                    />
                  ))}
                </div>
              </Card>

              <Card>
                <h3 className="mb-4 font-semibold">Features</h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(FEATURE_LABELS).map(([code, label]) => {
                    const included = entitlements.features?.includes(code);
                    return (
                      <div
                        key={code}
                        className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                          included ? "bg-brand-50 text-brand-700" : "bg-surface-muted text-ink-800/40"
                        }`}
                      >
                        <span>{label}</span>
                        {!included ? <Lock size={13} /> : null}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          )}

          <Card padded={false}>
            <div className="p-5 pb-0">
              <h3 className="font-semibold">Invoice history</h3>
            </div>
            {invoices.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-ink-800/40">No invoices yet.</p>
            ) : (
              <div className="overflow-x-auto p-5">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                      <th className="py-2 pr-4 font-medium">Invoice</th>
                      <th className="py-2 pr-4 font-medium">Period</th>
                      <th className="py-2 pr-4 font-medium">Due</th>
                      <th className="py-2 pr-4 font-medium">Total</th>
                      <th className="py-2 pr-4 font-medium">Paid</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="border-b border-ink-950/5 last:border-0">
                        <td className="py-3 pr-4 font-medium text-ink-950">{inv.invoiceNumber}</td>
                        <td className="py-3 pr-4 text-ink-800/70">
                          {dayjs(inv.periodStart).format("MMM D")} – {dayjs(inv.periodEnd).format("MMM D, YYYY")}
                        </td>
                        <td className="py-3 pr-4 text-ink-800/70">{dayjs(inv.dueDate).format("MMM D, YYYY")}</td>
                        <td className="py-3 pr-4 text-ink-800/70">
                          {inv.discountAmount > 0 ? (
                            <span className="mr-1.5 text-xs text-ink-800/40 line-through">
                              {inv.currency} {inv.subtotal}
                            </span>
                          ) : null}
                          {inv.currency} {inv.total}
                        </td>
                        <td className="py-3 pr-4 text-ink-800/70">
                          {inv.currency} {inv.paidAmount}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge tone={INVOICE_STATUS_TONE[inv.status] ?? "muted"}>{inv.status}</Badge>
                        </td>
                        <td className="py-3 pr-2 text-right">
                          {PAYABLE_STATUSES.has(inv.status) ? (
                            <button
                              onClick={() => handlePayNow(inv)}
                              disabled={payingInvoiceId === inv.id}
                              className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50"
                            >
                              {payingInvoiceId === inv.id ? "Processing…" : "Pay now"}
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
