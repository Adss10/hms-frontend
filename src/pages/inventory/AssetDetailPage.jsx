import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { getAsset, listMaintenanceLogs, updateAssetStatus } from "../../lib/api/inventory.js";
import { listDepartments } from "../../lib/api/departments.js";
import AssetFormModal from "./AssetFormModal.jsx";
import AssetMaintenanceLogSection from "./AssetMaintenanceLogSection.jsx";

const STATUS_TONE = { Active: "brand", UnderMaintenance: "amber", Retired: "muted" };
const STATUSES = ["Active", "UnderMaintenance", "Retired"];

export default function AssetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [asset, setAsset] = useState(null);
  const [logs, setLogs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  const [statusDraft, setStatusDraft] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState(null);

  const canReadMaintenance = can(PERMISSIONS.ASSET_MAINTENANCE_READ);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      getAsset(id),
      canReadMaintenance ? listMaintenanceLogs(id).catch(() => []) : Promise.resolve([]),
      listDepartments().catch(() => []),
    ])
      .then(([assetRes, logRes, depts]) => {
        setAsset(assetRes);
        setLogs(logRes);
        setDepartments(depts);
        setStatusDraft(assetRes.status);
      })
      .catch(() => setError("Couldn't load this asset."))
      .finally(() => setLoading(false));
  }, [id, canReadMaintenance]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleStatusUpdate() {
    if (!statusDraft || statusDraft === asset.status) return;
    setStatusSaving(true);
    setStatusError(null);
    try {
      const updated = await updateAssetStatus(id, statusDraft);
      setAsset(updated);
    } catch (err) {
      setStatusError(err.response?.data?.message || "Couldn't update status.");
    } finally {
      setStatusSaving(false);
    }
  }

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading asset…</p>;

  if (error || !asset) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/inventory/assets")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to assets
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Asset not found."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/inventory/assets")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to assets
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{asset.assetName}</h1>
              <Badge tone={STATUS_TONE[asset.status] ?? "muted"}>{asset.status?.replace(/([a-z])([A-Z])/g, "$1 $2")}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-ink-800/60">
              {asset.category} · {asset.departmentName || "Unassigned"}
            </p>
          </div>
          {can(PERMISSIONS.ASSET_UPDATE) ? (
            <button
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted"
            >
              <Pencil size={14} /> Edit
            </button>
          ) : null}
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink-950/5 pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Serial number</dt>
            <dd className="mt-0.5 text-sm font-medium">{asset.serialNumber || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Purchase date</dt>
            <dd className="mt-0.5 text-sm font-medium">{asset.purchaseDate || "—"}</dd>
          </div>
        </dl>

        {can(PERMISSIONS.ASSET_STATUS_UPDATE) ? (
          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-ink-950/5 pt-4">
            <div className="w-48">
              <span className="mb-1 block text-sm font-medium text-ink-800">Change status</span>
              <Select value={statusDraft} onChange={(e) => setStatusDraft(e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/([a-z])([A-Z])/g, "$1 $2")}
                  </option>
                ))}
              </Select>
            </div>
            <button
              onClick={handleStatusUpdate}
              disabled={statusSaving || statusDraft === asset.status}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {statusSaving ? "Updating…" : "Update status"}
            </button>
            {statusError ? <p className="w-full text-sm text-accent-rose">{statusError}</p> : null}
          </div>
        ) : null}
      </Card>

      {canReadMaintenance ? (
        <AssetMaintenanceLogSection logs={logs} assetId={id} canCreate={can(PERMISSIONS.ASSET_MAINTENANCE_CREATE)} onChange={load} />
      ) : null}

      <AssetFormModal open={editOpen} onClose={() => setEditOpen(false)} asset={asset} departments={departments} onSaved={load} />
    </div>
  );
}
