import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { AlertTriangle, FileText, Receipt, Wallet } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getInvoiceQueue, getTodayCollections } from "../../lib/api/billing.js";

const STATUS_TONE = { Unpaid: "amber", PartiallyPaid: "amber" };

export default function BillingDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();

  const [queue, setQueue] = useState([]);
  const [collections, setCollections] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([getInvoiceQueue(), getTodayCollections()])
      .then(([q, c]) => {
        setQueue(q);
        setCollections(c);
      })
      .catch(() => setError("Couldn't load the billing dashboard."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const today = dayjs().startOf("day");
  const overdue = queue.filter((inv) => inv.dueDate && dayjs(inv.dueDate).isBefore(today));
  const outstandingBalance = queue.reduce((sum, inv) => sum + (Number(inv.balanceAmount) || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">Billing overview for {dayjs().format("dddd, D MMMM")}.</p>
      </div>

      {error ? (
        <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={FileText} label="Outstanding invoices" value={queue.length} tone="brand" loading={loading} />
            <StatCard
              icon={Wallet}
              label="Outstanding balance"
              value={outstandingBalance.toFixed(2)}
              tone="white"
              loading={loading}
            />
            <StatCard
              icon={Receipt}
              label="Collected today"
              value={collections ? Number(collections.totalCollected).toFixed(2) : "0.00"}
              tone="white"
              loading={loading}
            />
            <StatCard icon={AlertTriangle} label="Overdue" value={overdue.length} tone="white" loading={loading} />
          </div>

          <Card>
            <div className="mb-4">
              <h3 className="font-semibold">Outstanding invoices</h3>
              <p className="text-xs text-ink-800/50">Earliest due date first</p>
            </div>

            {loading ? (
              <LoadingState />
            ) : queue.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-800/50">Nothing outstanding - all invoices are settled.</p>
            ) : (
              <ul className="divide-y divide-ink-950/5">
                {queue.slice(0, 10).map((inv) => {
                  const isOverdue = inv.dueDate && dayjs(inv.dueDate).isBefore(today);
                  return (
                    <li
                      key={inv.invoiceId}
                      onClick={() => navigate(`/billing/invoices/${inv.invoiceId}`)}
                      className="flex cursor-pointer items-center justify-between gap-3 py-3 hover:bg-surface-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        {isOverdue ? <Badge tone="rose">Overdue</Badge> : null}
                        <div>
                          <p className="text-sm font-medium text-ink-950">
                            {inv.patientName} · {inv.invoiceNumber}
                          </p>
                          <p className="text-xs text-ink-800/50">
                            {inv.dueDate ? `Due ${dayjs(inv.dueDate).format("D MMM YYYY")}` : "No due date"} · Issued{" "}
                            {dayjs(inv.issuedAt).format("D MMM, h:mm A")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={STATUS_TONE[inv.status] ?? "muted"}>{inv.status}</Badge>
                        <span className="text-sm font-semibold text-ink-950">{Number(inv.balanceAmount).toFixed(2)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
