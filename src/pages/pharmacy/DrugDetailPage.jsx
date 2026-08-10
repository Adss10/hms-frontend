import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { AlertTriangle, ArrowLeft, PackagePlus, Pencil, SlidersHorizontal } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { getDrug, listDrugBatches } from "../../lib/api/pharmacy.js";
import DrugFormModal from "./DrugFormModal.jsx";
import ReceiveStockModal from "./ReceiveStockModal.jsx";
import AdjustStockModal from "./AdjustStockModal.jsx";

const EXPIRY_WARNING_DAYS = 30;

function expiryTone(expiryDate) {
  const days = dayjs(expiryDate).startOf("day").diff(dayjs().startOf("day"), "day");
  if (days < 0) return "rose";
  if (days <= EXPIRY_WARNING_DAYS) return "amber";
  return "muted";
}

function expiryLabel(expiryDate) {
  const days = dayjs(expiryDate).startOf("day").diff(dayjs().startOf("day"), "day");
  if (days < 0) return `Expired ${Math.abs(days)}d ago`;
  if (days === 0) return "Expires today";
  if (days <= EXPIRY_WARNING_DAYS) return `Expires in ${days}d`;
  return dayjs(expiryDate).format("D MMM YYYY");
}

export default function DrugDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [drug, setDrug] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [batchesError, setBatchesError] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getDrug(id)
      .then((d) => setDrug(d))
      .catch(() => setError("Couldn't load this drug. It may not exist."))
      .finally(() => setLoading(false));
  }, [id]);

  const loadBatches = useCallback(() => {
    setBatchesError(null);
    listDrugBatches(id)
      .then((rows) => setBatches(rows))
      .catch(() => setBatchesError("Couldn't load stock batches for this drug."));
  }, [id]);

  useEffect(() => {
    load();
    loadBatches();
  }, [load, loadBatches]);

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading drug…</p>;

  if (error || !drug) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/pharmacy/drugs")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to drug catalog
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Drug not found."}</p>
      </div>
    );
  }

  const totalAvailable = batches.reduce((sum, b) => sum + (b.quantityAvailable ?? 0), 0);
  const isLowStock = drug.reorderLevel != null && totalAvailable <= drug.reorderLevel;

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/pharmacy/drugs")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to drug catalog
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-lg font-semibold text-ink-800/70">
              {drug.name?.[0]}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold">{drug.name}</h1>
                <Badge tone={drug.isActive ? "brand" : "muted"}>{drug.isActive ? "Active" : "Inactive"}</Badge>
                {isLowStock ? (
                  <Badge tone="amber">
                    <span className="flex items-center gap-1">
                      <AlertTriangle size={12} /> Low stock
                    </span>
                  </Badge>
                ) : null}
              </div>
              <p className="mt-0.5 text-sm text-ink-800/60">
                {drug.genericName || "No generic name"} · {drug.form || "Unspecified form"}
                {drug.manufacturer ? ` · ${drug.manufacturer}` : ""}
              </p>
            </div>
          </div>
          {can(PERMISSIONS.DRUG_UPDATE) ? (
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
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Unit price</dt>
            <dd className="mt-0.5 text-sm font-medium">{Number(drug.unitPrice ?? 0).toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Unit</dt>
            <dd className="mt-0.5 text-sm font-medium">{drug.unit || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Reorder level</dt>
            <dd className="mt-0.5 text-sm font-medium">{drug.reorderLevel ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Available stock</dt>
            <dd className="mt-0.5 text-sm font-medium">{totalAvailable}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Stock batches</h2>
            <p className="text-sm text-ink-800/60">Every batch received for this drug.</p>
          </div>
          {can(PERMISSIONS.PHARMACY_STOCK_MANAGE) ? (
            <button
              onClick={() => setReceiveOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
            >
              <PackagePlus size={15} /> Receive stock
            </button>
          ) : null}
        </div>

        {batchesError ? (
          <p className="py-8 text-center text-sm text-accent-rose">{batchesError}</p>
        ) : batches.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No stock batches recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Batch</th>
                  <th className="py-2 pr-4 font-medium">Expiry</th>
                  <th className="py-2 pr-4 font-medium">Received</th>
                  <th className="py-2 pr-4 font-medium">Available</th>
                  <th className="py-2 pr-4 font-medium">Unit cost</th>
                  <th className="py-2 pr-4 font-medium">Received at</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4 font-medium text-ink-950">{b.batchNumber}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={expiryTone(b.expiryDate)}>{expiryLabel(b.expiryDate)}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{b.quantityReceived}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{b.quantityAvailable}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{b.unitCost != null ? Number(b.unitCost).toFixed(2) : "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">
                      {b.receivedAt ? dayjs(b.receivedAt).format("D MMM YYYY, h:mm A") : "—"}
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end">
                        {can(PERMISSIONS.PHARMACY_STOCK_MANAGE) ? (
                          <button
                            onClick={() => setAdjustTarget(b)}
                            aria-label="Adjust batch"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <SlidersHorizontal size={15} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <DrugFormModal open={editOpen} onClose={() => setEditOpen(false)} drug={drug} onSaved={load} />
      <ReceiveStockModal open={receiveOpen} onClose={() => setReceiveOpen(false)} drug={drug} onSaved={loadBatches} />
      <AdjustStockModal
        open={!!adjustTarget}
        onClose={() => setAdjustTarget(null)}
        drugId={drug.id}
        batch={adjustTarget}
        onSaved={loadBatches}
      />
    </div>
  );
}
