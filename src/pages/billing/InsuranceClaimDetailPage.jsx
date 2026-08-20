import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { ArrowLeft, Check, CheckCheck, Pencil, Send, X } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { getInsuranceClaim, markInsuranceClaimPaid, reviewInsuranceClaim, submitInsuranceClaim } from "../../lib/api/insuranceClaims.js";
import InsuranceClaimFormModal from "./InsuranceClaimFormModal.jsx";
import InsuranceClaimApproveModal from "./InsuranceClaimApproveModal.jsx";
import InsuranceClaimRejectModal from "./InsuranceClaimRejectModal.jsx";

const STATUS_TONE = { Draft: "muted", Submitted: "amber", UnderReview: "amber", Approved: "brand", Rejected: "rose", Paid: "brand" };
const money = (v) => Number(v ?? 0).toFixed(2);

export default function InsuranceClaimDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [actionError, setActionError] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getInsuranceClaim(id)
      .then(setClaim)
      .catch((err) => {
        setError(
          err.response?.status === 403
            ? "You don't have permission to view this claim."
            : err.response?.status === 404
            ? "Claim not found."
            : "Couldn't load this claim."
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit() {
    setActionError(null);
    try {
      setClaim(await submitInsuranceClaim(claim.id, {}));
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't submit this claim.");
      throw err;
    }
  }

  async function handleReview() {
    setActionError(null);
    try {
      setClaim(await reviewInsuranceClaim(claim.id));
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't move this claim to review.");
      throw err;
    }
  }

  async function handleMarkPaid() {
    setActionError(null);
    try {
      setClaim(await markInsuranceClaimPaid(claim.id));
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't mark this claim as paid.");
      throw err;
    }
  }

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading claim…</p>;

  if (error || !claim) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/billing")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to billing
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Claim not found."}</p>
      </div>
    );
  }

  const canUpdate = can(PERMISSIONS.INSURANCE_CLAIM_UPDATE);
  const isDraft = claim.status === "Draft";
  const isSubmitted = claim.status === "Submitted";
  const isUnderReview = claim.status === "UnderReview";
  const isApproved = claim.status === "Approved";

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/billing")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to billing
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{claim.insuranceProvider}</h1>
              <Badge tone={STATUS_TONE[claim.status] ?? "muted"}>{claim.status}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-ink-800/60">
              Patient: <span className="font-medium text-ink-800">{claim.patientName}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-800/70">
              <span>Policy {claim.policyNumber}</span>
              {claim.claimNumber ? <span>Claim # {claim.claimNumber}</span> : null}
              {claim.invoiceNumber ? <span>Invoice {claim.invoiceNumber}</span> : null}
            </div>
            {claim.notes ? <p className="mt-2 text-sm text-ink-800/70">{claim.notes}</p> : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {canUpdate && isDraft ? (
              <button
                onClick={() => setEditOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted"
              >
                <Pencil size={14} /> Edit
              </button>
            ) : null}
            {canUpdate && isDraft ? (
              <button
                onClick={() => setSubmitOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                <Send size={14} /> Submit to insurer
              </button>
            ) : null}
            {canUpdate && isSubmitted ? (
              <button
                onClick={() => setReviewOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                Move to review
              </button>
            ) : null}
            {canUpdate && isUnderReview ? (
              <button
                onClick={() => setApproveOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                <Check size={14} /> Approve
              </button>
            ) : null}
            {canUpdate && isUnderReview ? (
              <button
                onClick={() => setRejectOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-accent-rose hover:bg-accent-rose/10"
              >
                <X size={14} /> Reject
              </button>
            ) : null}
            {canUpdate && isApproved ? (
              <button
                onClick={() => setMarkPaidOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                <CheckCheck size={14} /> Mark as paid
              </button>
            ) : null}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink-950/5 pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Claimed amount</dt>
            <dd className="mt-0.5 text-sm font-semibold">{money(claim.claimedAmount)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Approved amount</dt>
            <dd className="mt-0.5 text-sm font-medium">{claim.approvedAmount != null ? money(claim.approvedAmount) : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Submitted</dt>
            <dd className="mt-0.5 text-sm font-medium">{claim.submittedAt ? dayjs(claim.submittedAt).format("D MMM YYYY, h:mm A") : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Resolved</dt>
            <dd className="mt-0.5 text-sm font-medium">{claim.resolvedAt ? dayjs(claim.resolvedAt).format("D MMM YYYY, h:mm A") : "—"}</dd>
          </div>
        </dl>

        {actionError ? <p className="mt-4 text-sm text-accent-rose">{actionError}</p> : null}
      </Card>

      <InsuranceClaimFormModal open={editOpen} onClose={() => setEditOpen(false)} claim={claim} onSaved={setClaim} />
      <InsuranceClaimApproveModal open={approveOpen} onClose={() => setApproveOpen(false)} claim={claim} onSaved={setClaim} />
      <InsuranceClaimRejectModal open={rejectOpen} onClose={() => setRejectOpen(false)} claim={claim} onSaved={setClaim} />

      <ConfirmDialog
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onConfirm={handleSubmit}
        title="Submit this claim to the insurer?"
        description="The claim moves to Submitted and can no longer be edited."
        confirmLabel="Submit"
      />
      <ConfirmDialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        onConfirm={handleReview}
        title="Move this claim to review?"
        description="Marks the claim as UnderReview with the insurer."
        confirmLabel="Move to review"
      />
      <ConfirmDialog
        open={markPaidOpen}
        onClose={() => setMarkPaidOpen(false)}
        onConfirm={handleMarkPaid}
        title="Mark this claim as paid?"
        description="This only updates the claim's own status - it does not record a payment against any invoice. Record the actual payment separately via Billing if needed."
        confirmLabel="Mark as paid"
      />
    </div>
  );
}
