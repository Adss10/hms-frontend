import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { FileText, Plus, Receipt, ShieldCheck } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { listPatients } from "../../lib/api/patients.js";
import { getPatientInvoiceHistory } from "../../lib/api/billing.js";
import { getPatientInsuranceClaimHistory } from "../../lib/api/insuranceClaims.js";
import InvoiceFormModal from "./InvoiceFormModal.jsx";
import InsuranceClaimFormModal from "./InsuranceClaimFormModal.jsx";

const STATUS_TONE = { Unpaid: "amber", PartiallyPaid: "amber", Paid: "brand", Cancelled: "muted" };
const CLAIM_STATUS_TONE = { Draft: "muted", Submitted: "amber", UnderReview: "amber", Approved: "brand", Rejected: "rose", Paid: "brand" };

// Same name-vs-MRN heuristic PatientsPage uses: the backend doesn't offer a
// combined "search" param, so route the query to whichever filter fits.
async function searchPatients(query) {
  const isMrnLike = /^[A-Za-z0-9-]+$/.test(query) && /\d/.test(query);
  const params = isMrnLike ? { mrn: query, size: 8 } : { firstName: query, size: 8 };
  const res = await listPatients(params);
  return res.content ?? [];
}

export default function BillingPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [patient, setPatient] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const [claims, setClaims] = useState([]);
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [claimsError, setClaimsError] = useState(null);
  const [claimFormOpen, setClaimFormOpen] = useState(false);

  const canViewHistory = can(PERMISSIONS.BILLING_VIEW_HISTORY);
  const canViewClaims = can(PERMISSIONS.INSURANCE_CLAIM_READ);

  const loadHistory = useCallback(
    (p) => {
      if (!p || !canViewHistory) return;
      setLoading(true);
      setError(null);
      getPatientInvoiceHistory(p.id)
        .then(setHistory)
        .catch(() => setError("Couldn't load this patient's billing history."))
        .finally(() => setLoading(false));
    },
    [canViewHistory]
  );

  const loadClaims = useCallback(
    (p) => {
      if (!p || !canViewClaims) return;
      setClaimsLoading(true);
      setClaimsError(null);
      getPatientInsuranceClaimHistory(p.id)
        .then(setClaims)
        .catch(() => setClaimsError("Couldn't load this patient's insurance claims."))
        .finally(() => setClaimsLoading(false));
    },
    [canViewClaims]
  );

  useEffect(() => {
    if (patient) {
      loadHistory(patient);
      loadClaims(patient);
    } else {
      setHistory([]);
      setClaims([]);
    }
  }, [patient, loadHistory, loadClaims]);

  function handleSelectPatient(p) {
    setPatient(p);
  }

  function handleClearPatient() {
    setPatient(null);
    setHistory([]);
    setError(null);
  }

  function handleInvoiceCreated(invoice) {
    loadHistory(patient);
    navigate(`/billing/invoices/${invoice.id}`);
  }

  function handleClaimCreated(claim) {
    loadClaims(patient);
    navigate(`/billing/claims/${claim.id}`);
  }

  const outstandingTotal = history.reduce((sum, inv) => sum + (Number(inv.balanceAmount) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Billing</h1>
          <p className="text-sm text-ink-800/60">Look up a patient to view their invoices, record payments, and issue refunds.</p>
        </div>
      </div>

      <Card>
        <label className="mb-2 block text-sm font-medium text-ink-800">Patient</label>
        <EntityPicker
          placeholder="Search by name or MRN…"
          selectedLabel={patient ? `${patient.firstName} ${patient.lastName} · ${patient.mrn}` : null}
          onClear={handleClearPatient}
          onSearch={searchPatients}
          onSelect={handleSelectPatient}
          renderOption={(p) => (
            <span>
              <span className="font-medium">
                {p.firstName} {p.lastName}
              </span>{" "}
              <span className="text-ink-800/50">· {p.mrn}</span>
            </span>
          )}
        />
      </Card>

      {!patient ? (
        <Card>
          <p className="py-8 text-center text-sm text-ink-800/50">Search for a patient above to view or create invoices.</p>
        </Card>
      ) : (
        <>
          {canViewHistory ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard icon={FileText} label="Invoices" value={history.length} tone="white" loading={loading} />
              <StatCard
                icon={Receipt}
                label="Outstanding balance"
                value={outstandingTotal.toFixed(2)}
                tone="white"
                loading={loading}
              />
              <StatCard
                icon={Receipt}
                label="Unpaid / partial invoices"
                value={history.filter((inv) => inv.status === "Unpaid" || inv.status === "PartiallyPaid").length}
                tone="white"
                loading={loading}
              />
            </div>
          ) : null}

          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  {patient.firstName} {patient.lastName}
                </h2>
                <p className="text-sm text-ink-800/60">MRN {patient.mrn} · Invoice history</p>
              </div>
              {can(PERMISSIONS.BILLING_CREATE) ? (
                <button
                  onClick={() => setFormOpen(true)}
                  className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
                >
                  <Plus size={16} /> Create invoice
                </button>
              ) : null}
            </div>

            {!canViewHistory ? (
              <p className="py-8 text-center text-sm text-ink-800/50">
                You don't have permission to view this patient's billing history.
              </p>
            ) : error ? (
              <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
            ) : loading ? (
              <p className="py-8 text-center text-sm text-ink-800/40">Loading invoices…</p>
            ) : history.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-800/50">No invoices yet for this patient.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                      <th className="py-2 pr-4 font-medium">Invoice #</th>
                      <th className="py-2 pr-4 font-medium">Issued</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium text-right">Total</th>
                      <th className="py-2 pr-4 font-medium text-right">Paid</th>
                      <th className="py-2 pr-2 font-medium text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((inv) => (
                      <tr key={inv.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                        <td className="py-3 pr-4">
                          <button
                            onClick={() => navigate(`/billing/invoices/${inv.id}`)}
                            className="font-medium text-brand-600 hover:underline"
                          >
                            {inv.invoiceNumber}
                          </button>
                        </td>
                        <td className="py-3 pr-4 text-ink-800/70">{dayjs(inv.issuedAt).format("D MMM YYYY")}</td>
                        <td className="py-3 pr-4">
                          <Badge tone={STATUS_TONE[inv.status] ?? "muted"}>{inv.status}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-right">{Number(inv.totalAmount).toFixed(2)}</td>
                        <td className="py-3 pr-4 text-right">{Number(inv.paidAmount).toFixed(2)}</td>
                        <td className="py-3 pr-2 text-right font-medium">{Number(inv.balanceAmount).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Insurance Claims</h2>
                <p className="text-sm text-ink-800/60">Claims filed with this patient's insurer.</p>
              </div>
              {can(PERMISSIONS.INSURANCE_CLAIM_CREATE) ? (
                <button
                  onClick={() => setClaimFormOpen(true)}
                  className="flex items-center gap-2 rounded-lg border border-ink-950/10 px-4 py-2.5 text-sm font-medium text-ink-800 hover:bg-surface-muted"
                >
                  <ShieldCheck size={16} /> File claim
                </button>
              ) : null}
            </div>

            {!canViewClaims ? (
              <p className="py-8 text-center text-sm text-ink-800/50">You don't have permission to view this patient's insurance claims.</p>
            ) : claimsError ? (
              <p className="py-8 text-center text-sm text-accent-rose">{claimsError}</p>
            ) : claimsLoading ? (
              <p className="py-8 text-center text-sm text-ink-800/40">Loading claims…</p>
            ) : claims.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-800/50">No insurance claims yet for this patient.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                      <th className="py-2 pr-4 font-medium">Provider</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium text-right">Claimed</th>
                      <th className="py-2 pr-2 font-medium text-right">Approved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((c) => (
                      <tr key={c.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                        <td className="py-3 pr-4">
                          <button
                            onClick={() => navigate(`/billing/claims/${c.id}`)}
                            className="font-medium text-brand-600 hover:underline"
                          >
                            {c.insuranceProvider}
                          </button>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge tone={CLAIM_STATUS_TONE[c.status] ?? "muted"}>{c.status}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-right">{Number(c.claimedAmount).toFixed(2)}</td>
                        <td className="py-3 pr-2 text-right">{c.approvedAmount != null ? Number(c.approvedAmount).toFixed(2) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      <InvoiceFormModal open={formOpen} onClose={() => setFormOpen(false)} patient={patient} onSaved={handleInvoiceCreated} />
      <InsuranceClaimFormModal open={claimFormOpen} onClose={() => setClaimFormOpen(false)} patient={patient} onSaved={handleClaimCreated} />
    </div>
  );
}
