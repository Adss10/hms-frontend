import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { ArrowLeft, ArrowLeftRight, ClipboardCheck, Download, LogOut } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getAdmission, downloadDischargeSummaryPdf } from "../../lib/api/admissions.js";
import TransferBedModal from "./TransferBedModal.jsx";
import TransferOutModal from "./TransferOutModal.jsx";
import DischargeModal from "./DischargeModal.jsx";
import AdmissionNursingSection from "../nursing/AdmissionNursingSection.jsx";

const STATUS_TONE = { Admitted: "brand", Discharged: "muted", Transferred: "amber" };
const TYPE_TONE = { Emergency: "rose", Elective: "brand" };

function fmt(dt) {
  return dt ? dayjs(dt).format("D MMM YYYY, h:mm A") : "—";
}

export default function AdmissionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [admission, setAdmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [transferBedOpen, setTransferBedOpen] = useState(false);
  const [transferOutOpen, setTransferOutOpen] = useState(false);
  const [dischargeOpen, setDischargeOpen] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getAdmission(id)
      .then(setAdmission)
      .catch(() => setError("Couldn't load this admission. It may not exist, or you may not have access."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading admission…</p>;

  if (error || !admission) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/admissions")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to admissions
        </button>
        <Card>
          <p className="text-sm text-accent-rose">{error || "Admission not found."}</p>
        </Card>
      </div>
    );
  }

  const isActive = admission.status === "Admitted";

  async function handleDownloadDischargeSummary() {
    setPdfLoading(true);
    try {
      await downloadDischargeSummaryPdf(admission.id);
    } catch {
      // Best-effort - the button stays clickable for a retry.
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/admissions")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to admissions
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => navigate(`/patients/${admission.patientId}`)}
                className="text-xl font-bold text-ink-950 hover:text-brand-600"
              >
                {admission.patientName}
              </button>
              <Badge tone={STATUS_TONE[admission.status] ?? "muted"}>{admission.status}</Badge>
              <Badge tone={TYPE_TONE[admission.admissionType] ?? "muted"}>{admission.admissionType}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-ink-800/60">
              {admission.wardName} · Bed {admission.bedNumber} · Attending Dr. {admission.doctorName}
            </p>
          </div>

          {isActive ? (
            <div className="flex flex-wrap gap-2">
              {can("ADMISSION_TRANSFER") ? (
                <button
                  onClick={() => setTransferBedOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted"
                >
                  <ArrowLeftRight size={14} /> Transfer bed
                </button>
              ) : null}
              {can("ADMISSION_TRANSFER") ? (
                <button
                  onClick={() => setTransferOutOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted"
                >
                  <LogOut size={14} /> Transfer out
                </button>
              ) : null}
              {can("ADMISSION_DISCHARGE") ? (
                <button
                  onClick={() => setDischargeOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
                >
                  <ClipboardCheck size={14} /> Discharge
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink-950/5 pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Admitted</dt>
            <dd className="mt-0.5 text-sm font-medium">{fmt(admission.admittedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">
              {admission.status === "Transferred" ? "Transferred out" : "Discharged"}
            </dt>
            <dd className="mt-0.5 text-sm font-medium">{fmt(admission.dischargedAt)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Reason for admission</dt>
            <dd className="mt-0.5 text-sm font-medium">{admission.reason || "—"}</dd>
          </div>
          {admission.notes ? (
            <div className="col-span-2">
              <dt className="text-xs uppercase tracking-wide text-ink-800/40">Notes</dt>
              <dd className="mt-0.5 text-sm font-medium">{admission.notes}</dd>
            </div>
          ) : null}
          {admission.transferNotes ? (
            <div className="col-span-2">
              <dt className="text-xs uppercase tracking-wide text-ink-800/40">Transfer notes</dt>
              <dd className="mt-0.5 text-sm font-medium">{admission.transferNotes}</dd>
            </div>
          ) : null}
        </dl>
      </Card>

      {admission.status === "Discharged" && admission.dischargeSummary ? (
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <ClipboardCheck size={16} />
              </span>
              <h3 className="font-semibold">Discharge summary</h3>
            </div>
            <button
              onClick={handleDownloadDischargeSummary}
              disabled={pdfLoading}
              className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted disabled:opacity-40"
            >
              <Download size={14} /> {pdfLoading ? "Preparing…" : "Download PDF"}
            </button>
          </div>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="col-span-2">
              <dt className="text-xs uppercase tracking-wide text-ink-800/40">Diagnosis summary</dt>
              <dd className="mt-0.5 text-sm">{admission.dischargeSummary.diagnosisSummary || "—"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs uppercase tracking-wide text-ink-800/40">Treatment summary</dt>
              <dd className="mt-0.5 text-sm">{admission.dischargeSummary.treatmentSummary || "—"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs uppercase tracking-wide text-ink-800/40">Follow-up instructions</dt>
              <dd className="mt-0.5 text-sm">{admission.dischargeSummary.followUpInstructions || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-800/40">Issued by</dt>
              <dd className="mt-0.5 text-sm font-medium">Dr. {admission.dischargeSummary.doctorName}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-800/40">Issued at</dt>
              <dd className="mt-0.5 text-sm font-medium">{fmt(admission.dischargeSummary.issuedAt)}</dd>
            </div>
          </dl>
        </Card>
      ) : null}

      <AdmissionNursingSection admissionId={id} />

      <TransferBedModal open={transferBedOpen} onClose={() => setTransferBedOpen(false)} admission={admission} onSaved={load} />
      <TransferOutModal open={transferOutOpen} onClose={() => setTransferOutOpen(false)} admission={admission} onSaved={load} />
      <DischargeModal open={dischargeOpen} onClose={() => setDischargeOpen(false)} admission={admission} onSaved={load} />
    </div>
  );
}
