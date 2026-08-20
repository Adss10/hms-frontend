import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Check, Plus, Power, PowerOff, ShieldPlus, Trash2, X } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import HospitalFormModal from "./HospitalFormModal.jsx";
import FirstAdminModal from "./FirstAdminModal.jsx";
import {
  activateHospital,
  approveHospital,
  deleteHospital,
  listPlatformHospitals,
  rejectHospital,
  suspendHospital,
} from "../../lib/api/platform.js";

const STATUS_TONE = { PENDING_APPROVAL: "amber", ACTIVE: "brand", SUSPENDED: "rose", REJECTED: "muted" };
const STATUS_LABEL = { PENDING_APPROVAL: "Pending", ACTIVE: "Active", SUSPENDED: "Suspended", REJECTED: "Rejected" };
const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "PENDING_APPROVAL", label: "Pending" },
  { key: "ACTIVE", label: "Active" },
];

export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [adminTarget, setAdminTarget] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [actionError, setActionError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    listPlatformHospitals()
      .then(setHospitals)
      .catch(() => setError("Couldn't load hospitals."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const visibleHospitals = useMemo(
    () => (filter === "all" ? hospitals : hospitals.filter((h) => h.status === filter)),
    [hospitals, filter]
  );
  const pendingCount = useMemo(() => hospitals.filter((h) => h.status === "PENDING_APPROVAL").length, [hospitals]);

  async function handleToggleStatus() {
    if (statusTarget.isActive) await suspendHospital(statusTarget.id);
    else await activateHospital(statusTarget.id);
    load();
  }

  async function handleDelete() {
    await deleteHospital(deleteTarget.id);
    load();
  }

  async function handleApprove() {
    setActionError(null);
    try {
      await approveHospital(approveTarget.id);
      setApproveTarget(null);
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't approve this hospital.");
      setApproveTarget(null);
    }
  }

  async function handleReject() {
    setActionError(null);
    try {
      await rejectHospital(rejectTarget.id);
      setRejectTarget(null);
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't reject this hospital.");
      setRejectTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hospitals</h1>
          <p className="text-sm text-ink-800/60">
            Review self-registered hospitals, and create, suspend, or manage tenants directly.
          </p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-black shadow-pop hover:bg-amber-400"
        >
          <Plus size={16} /> Create hospital
        </button>
      </div>

      {actionError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{actionError}</p> : null}

      <div className="flex gap-1 rounded-lg bg-surface-muted p-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === tab.key ? "bg-surface-card text-ink-950 shadow-sm" : "text-ink-800/60 hover:text-ink-800"
            }`}
          >
            {tab.label}
            {tab.key === "PENDING_APPROVAL" && pendingCount > 0 ? (
              <span className="grid h-4 min-w-4 place-items-center rounded-full bg-accent-amber px-1 text-[10px] font-semibold text-black">
                {pendingCount}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <Card>
        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
        ) : visibleHospitals.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">
            {hospitals.length === 0 ? "No hospitals yet. Create the first one." : "Nothing in this view."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Hospital</th>
                  <th className="py-2 pr-4 font-medium">Contact</th>
                  <th className="py-2 pr-4 font-medium">License</th>
                  <th className="py-2 pr-4 font-medium">Created</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleHospitals.map((h) => {
                  const isPending = h.status === "PENDING_APPROVAL";
                  return (
                    <tr key={h.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                      <td className="py-3 pr-4 font-medium text-ink-950">{h.name}</td>
                      <td className="py-3 pr-4 text-ink-800/70">
                        <div>{h.email || "—"}</div>
                        <div className="text-xs text-ink-800/50">{h.phone || ""}</div>
                      </td>
                      <td className="py-3 pr-4 text-ink-800/70">{h.licenseNo || "—"}</td>
                      <td className="py-3 pr-4 text-ink-800/70">{dayjs(h.createdAt).format("D MMM YYYY")}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={STATUS_TONE[h.status] ?? "muted"}>{STATUS_LABEL[h.status] ?? h.status}</Badge>
                      </td>
                      <td className="py-3 pr-2">
                        <div className="flex justify-end gap-1">
                          {isPending ? (
                            <>
                              <button
                                onClick={() => setApproveTarget(h)}
                                aria-label="Approve hospital"
                                title="Approve hospital"
                                className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-brand-50 hover:text-brand-600"
                              >
                                <Check size={15} />
                              </button>
                              <button
                                onClick={() => setRejectTarget(h)}
                                aria-label="Reject hospital"
                                title="Reject hospital"
                                className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose"
                              >
                                <X size={15} />
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setStatusTarget(h)}
                              aria-label={h.isActive ? "Suspend hospital" : "Activate hospital"}
                              title={h.isActive ? "Suspend hospital" : "Activate hospital"}
                              className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                            >
                              {h.isActive ? <PowerOff size={15} /> : <Power size={15} />}
                            </button>
                          )}
                          <button
                            onClick={() => setAdminTarget(h)}
                            aria-label="Add first admin"
                            title="Add first admin"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <ShieldPlus size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(h)}
                            aria-label="Delete hospital"
                            title="Delete hospital"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <HospitalFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={load} />

      <FirstAdminModal hospital={adminTarget} onClose={() => setAdminTarget(null)} onSaved={load} />

      <ConfirmDialog
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        tone="brand"
        title={statusTarget?.isActive ? "Suspend hospital?" : "Activate hospital?"}
        description={
          statusTarget
            ? `${statusTarget.name} and everyone in it will ${statusTarget.isActive ? "lose" : "regain"} access to the system.`
            : ""
        }
        confirmLabel={statusTarget?.isActive ? "Suspend" : "Activate"}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete hospital?"
        description={
          deleteTarget
            ? `This permanently removes ${deleteTarget.name}. Only works for hospitals with no staff or patients yet - suspend it instead if it has real data.`
            : ""
        }
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={!!approveTarget}
        onClose={() => setApproveTarget(null)}
        onConfirm={handleApprove}
        tone="brand"
        title="Approve hospital?"
        description={approveTarget ? `${approveTarget.name} will go live and its administrator will be notified by email.` : ""}
        confirmLabel="Approve"
      />

      <ConfirmDialog
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleReject}
        title="Reject hospital?"
        description={rejectTarget ? `${rejectTarget.name}'s registration will be rejected and its administrator notified by email.` : ""}
        confirmLabel="Reject"
      />
    </div>
  );
}
