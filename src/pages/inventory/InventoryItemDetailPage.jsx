import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { getInventoryItem, listBatches } from "../../lib/api/inventory.js";
import InventoryItemFormModal from "./InventoryItemFormModal.jsx";
import InventoryBatchesSection from "./InventoryBatchesSection.jsx";

export default function InventoryItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [item, setItem] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  // Batch listing is gated on INVENTORY_READ on the backend (a broader
  // permission than INVENTORY_ITEM_READ, which only covers the catalog entry
  // itself) - see InventoryBatchController#listByItem.
  const canReadBatches = can(PERMISSIONS.INVENTORY_READ);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([getInventoryItem(id), canReadBatches ? listBatches(id).catch(() => []) : Promise.resolve([])])
      .then(([itemRes, batchRes]) => {
        setItem(itemRes);
        setBatches(batchRes);
      })
      .catch(() => setError("Couldn't load this inventory item."))
      .finally(() => setLoading(false));
  }, [id, canReadBatches]);

  useEffect(() => {
    load();
  }, [load]);

  const totalAvailable = batches.reduce((sum, b) => sum + (b.quantityAvailable ?? 0), 0);
  const belowReorder = canReadBatches && item && item.reorderLevel != null && totalAvailable < item.reorderLevel;

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading item…</p>;

  if (error || !item) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/inventory/items")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to inventory items
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Item not found."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/inventory/items")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to inventory items
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{item.name}</h1>
              <Badge tone={item.isActive ? "brand" : "muted"}>{item.isActive ? "Active" : "Inactive"}</Badge>
              {belowReorder ? <Badge tone="amber">Low stock</Badge> : null}
            </div>
            <p className="mt-0.5 text-sm text-ink-800/60">
              {item.category} · Unit: {item.unit}
            </p>
          </div>
          {can(PERMISSIONS.INVENTORY_ITEM_UPDATE) ? (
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
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Reorder level</dt>
            <dd className="mt-0.5 text-sm font-medium">{item.reorderLevel ?? 0}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Total available</dt>
            <dd className="mt-0.5 text-sm font-medium">{canReadBatches ? totalAvailable : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Batches on record</dt>
            <dd className="mt-0.5 text-sm font-medium">{canReadBatches ? batches.length : "—"}</dd>
          </div>
        </dl>
      </Card>

      {canReadBatches ? (
        <InventoryBatchesSection
          batches={batches}
          itemId={id}
          canManage={can(PERMISSIONS.INVENTORY_STOCK_MANAGE)}
          onChange={load}
        />
      ) : null}

      <InventoryItemFormModal open={editOpen} onClose={() => setEditOpen(false)} item={item} onSaved={load} />
    </div>
  );
}
