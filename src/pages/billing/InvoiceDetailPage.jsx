import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { ArrowLeft, Ban, CreditCard, Download, Undo2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { cancelInvoice, downloadInvoicePdf, getInvoice } from "../../lib/api/billing.js";
import PaymentFormModal from "./PaymentFormModal.jsx";
import RefundFormModal from "./RefundFormModal.jsx";

const STATUS_TONE = { Unpaid: "amber", PartiallyPaid: "amber", Paid: "brand", Cancelled: "muted" };
const money = (v) => Number(v ?? 0).toFixed(2);

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [refundTarget, setRefundTarget] = useState(null); // payment pending refund
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getInvoice(id)
      .then(setInvoice)
      .catch((err) => {
        setError(
          err.response?.status === 403
            ? "You don't have permission to view this invoice."
            : err.response?.status === 404
            ? "Invoice not found."
            : "Couldn't load this invoice."
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDownloadPdf() {
    setPdfLoading(true);
    try {
      await downloadInvoicePdf(invoice.id, invoice.invoiceNumber);
    } catch {
      // Best-effort - the button stays clickable for a retry.
    } finally {
      setPdfLoading(false);
    }
  }

  async function handleCancel() {
    setCancelError(null);
    try {
      const updated = await cancelInvoice(invoice.id);
      setInvoice(updated);
    } catch (err) {
      setCancelError(err.response?.data?.message || "Couldn't cancel this invoice.");
      throw err;
    }
  }

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading invoice…</p>;

  if (error || !invoice) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/billing")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to billing
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Invoice not found."}</p>
      </div>
    );
  }

  const canPay = can(PERMISSIONS.BILLING_PAYMENT_COLLECT);
  const canRefund = can(PERMISSIONS.BILLING_REFUND);
  const canCancel = can(PERMISSIONS.BILLING_CANCEL);
  const hasPayments = (invoice.payments ?? []).length > 0;
  const balance = Number(invoice.balanceAmount);

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/billing")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to billing
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{invoice.invoiceNumber}</h1>
              <Badge tone={STATUS_TONE[invoice.status] ?? "muted"}>{invoice.status}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-ink-800/60">
              Patient: <span className="font-medium text-ink-800">{invoice.patientName}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-800/70">
              <span>Issued {dayjs(invoice.issuedAt).format("D MMM YYYY, h:mm A")}</span>
              {invoice.dueDate ? <span>Due {dayjs(invoice.dueDate).format("D MMM YYYY")}</span> : null}
            </div>
            {invoice.notes ? <p className="mt-2 text-sm text-ink-800/70">{invoice.notes}</p> : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={pdfLoading}
              className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted disabled:opacity-40"
            >
              <Download size={14} /> {pdfLoading ? "Preparing…" : "Download PDF"}
            </button>
            {canPay && invoice.status !== "Cancelled" && balance > 0 ? (
              <button
                onClick={() => setPaymentOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                <CreditCard size={14} /> Record payment
              </button>
            ) : null}
            {canCancel && invoice.status !== "Cancelled" ? (
              <button
                onClick={() => setCancelOpen(true)}
                disabled={hasPayments}
                title={hasPayments ? "Refund all payments before cancelling this invoice." : undefined}
                className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted disabled:opacity-40"
              >
                <Ban size={14} /> Cancel invoice
              </button>
            ) : null}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink-950/5 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Subtotal</dt>
            <dd className="mt-0.5 text-sm font-medium">{money(invoice.itemsSubtotal)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Discount</dt>
            <dd className="mt-0.5 text-sm font-medium">{money(invoice.discountAmount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Tax</dt>
            <dd className="mt-0.5 text-sm font-medium">{money(invoice.taxAmount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Total</dt>
            <dd className="mt-0.5 text-sm font-semibold">{money(invoice.totalAmount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Paid</dt>
            <dd className="mt-0.5 text-sm font-medium text-brand-600">{money(invoice.paidAmount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Balance</dt>
            <dd className={`mt-0.5 text-sm font-semibold ${balance > 0 ? "text-accent-rose" : ""}`}>{money(invoice.balanceAmount)}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-800/50">Line items</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                <th className="py-2 pr-4 font-medium">Type</th>
                <th className="py-2 pr-4 font-medium">Description</th>
                <th className="py-2 pr-4 font-medium text-right">Qty</th>
                <th className="py-2 pr-4 font-medium text-right">Unit price</th>
                <th className="py-2 pr-2 font-medium text-right">Line total</th>
              </tr>
            </thead>
            <tbody>
              {(invoice.items ?? []).map((item) => (
                <tr key={item.id} className="border-b border-ink-950/5 last:border-0">
                  <td className="py-3 pr-4">
                    <Badge tone="muted">{item.itemType}</Badge>
                  </td>
                  <td className="py-3 pr-4">{item.description}</td>
                  <td className="py-3 pr-4 text-right">{item.quantity}</td>
                  <td className="py-3 pr-4 text-right">{money(item.unitPrice)}</td>
                  <td className="py-3 pr-2 text-right font-medium">{money(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-800/50">Payment history</h2>
        {(invoice.payments ?? []).length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-800/50">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Paid at</th>
                  <th className="py-2 pr-4 font-medium">Method</th>
                  <th className="py-2 pr-4 font-medium">Reference</th>
                  <th className="py-2 pr-4 font-medium text-right">Amount</th>
                  <th className="py-2 pr-4 font-medium text-right">Refunded</th>
                  <th className="py-2 pr-4 font-medium text-right">Net</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoice.payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-ink-950/5 last:border-0">
                    <td className="py-3 pr-4 text-ink-800/70">{dayjs(payment.paidAt).format("D MMM YYYY, h:mm A")}</td>
                    <td className="py-3 pr-4">{payment.method}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{payment.referenceNumber || "—"}</td>
                    <td className="py-3 pr-4 text-right">{money(payment.amount)}</td>
                    <td className="py-3 pr-4 text-right text-ink-800/70">{money(payment.refundedAmount)}</td>
                    <td className="py-3 pr-4 text-right font-medium">{money(payment.netAmount)}</td>
                    <td className="py-3 pr-2 text-right">
                      {canRefund && Number(payment.netAmount) > 0 ? (
                        <button
                          onClick={() => setRefundTarget(payment)}
                          className="flex items-center gap-1 text-xs font-medium text-accent-rose hover:underline"
                        >
                          <Undo2 size={13} /> Refund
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

      <PaymentFormModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        invoice={invoice}
        onSaved={(updated) => setInvoice(updated)}
      />

      <RefundFormModal
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        invoiceId={invoice.id}
        payment={refundTarget}
        onSaved={(updated) => setInvoice(updated)}
      />

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => {
          setCancelOpen(false);
          setCancelError(null);
        }}
        onConfirm={handleCancel}
        title="Cancel this invoice?"
        description={cancelError || `${invoice.invoiceNumber} will be marked Cancelled. This can't be undone.`}
        confirmLabel="Cancel invoice"
      />
    </div>
  );
}
