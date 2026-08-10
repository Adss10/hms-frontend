import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { AlertTriangle, Boxes, CalendarClock, ClipboardList, Package, Send, Wrench } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { getExpiringSoon, getLowStockItems, listAssets, listInventoryItems } from "../../lib/api/inventory.js";

// Landing hub for the Inventory module. Links into the three sub-areas
// (catalog, assets, issuance) and surfaces two operational panels - low
// stock and expiring-soon batches - both backed by real backend queries
// (INVENTORY_ITEM_LOW_STOCK / INVENTORY_BATCH_EXPIRING), gated on
// INVENTORY_READ same as the endpoints themselves.
export default function InventoryPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const canReadItems = can(PERMISSIONS.INVENTORY_ITEM_READ);
  const canReadAssets = can(PERMISSIONS.ASSET_READ);
  const canReadInventory = can(PERMISSIONS.INVENTORY_READ);

  const [itemCount, setItemCount] = useState(null);
  const [assetCount, setAssetCount] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [expiring, setExpiring] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      canReadItems ? listInventoryItems({ page: 0, size: 1 }) : Promise.resolve(null),
      canReadAssets ? listAssets({ page: 0, size: 1 }) : Promise.resolve(null),
      canReadInventory ? getLowStockItems() : Promise.resolve([]),
      canReadInventory ? getExpiringSoon(30) : Promise.resolve([]),
    ])
      .then(([itemPage, assetPage, low, exp]) => {
        setItemCount(itemPage ? itemPage.totalElements ?? 0 : null);
        setAssetCount(assetPage ? assetPage.totalElements ?? 0 : null);
        setLowStock(low);
        setExpiring(exp);
      })
      .catch(() => setError("Couldn't load the inventory overview. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canReadItems, canReadAssets, canReadInventory]);

  const sections = [
    {
      to: "/inventory/items",
      icon: Package,
      title: "Inventory Items",
      description: "Supplies catalog, stock batches, and reorder tracking.",
      visible: canReadItems,
    },
    {
      to: "/inventory/assets",
      icon: Wrench,
      title: "Assets",
      description: "Fixed-asset registry and maintenance history.",
      visible: canReadAssets,
    },
    {
      to: "/inventory/issuance",
      icon: Send,
      title: "Issue Supplies",
      description: "Issue stock to a department and browse issuance history.",
      visible: can(PERMISSIONS.INVENTORY_ISSUE) || can(PERMISSIONS.INVENTORY_VIEW_HISTORY),
    },
  ].filter((s) => s.visible);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Inventory</h1>
        <p className="text-sm text-ink-800/60">Supplies, stock, issuance, and fixed assets.</p>
      </div>

      {error ? <p className="rounded-xl2 bg-surface-card p-4 text-sm text-accent-rose shadow-card">{error}</p> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {sections.map((s) => (
          <button key={s.to} onClick={() => navigate(s.to)} className="text-left">
            <Card className="flex h-full items-start gap-3 transition hover:shadow-pop">
              <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                <s.icon size={20} />
              </span>
              <div>
                <p className="font-semibold text-ink-950">{s.title}</p>
                <p className="mt-0.5 text-sm text-ink-800/60">{s.description}</p>
              </div>
            </Card>
          </button>
        ))}
      </div>

      {canReadItems || canReadAssets ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {canReadItems ? <StatCard icon={Boxes} label="Catalog items" value={itemCount ?? "—"} loading={loading} /> : null}
          {canReadInventory ? (
            <StatCard icon={AlertTriangle} label="Low stock items" value={lowStock.length} tone="brand" loading={loading} />
          ) : null}
          {canReadAssets ? <StatCard icon={ClipboardList} label="Registered assets" value={assetCount ?? "—"} loading={loading} /> : null}
          {canReadInventory ? (
            <StatCard icon={CalendarClock} label="Batches expiring (30d)" value={expiring.length} loading={loading} />
          ) : null}
        </div>
      ) : null}

      {canReadInventory ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent-amber/15 text-accent-amber">
                <AlertTriangle size={16} />
              </span>
              <h3 className="font-semibold">Low stock</h3>
            </div>
            {loading ? (
              <p className="py-6 text-center text-sm text-ink-800/40">Loading…</p>
            ) : lowStock.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-800/50">Nothing below its reorder level right now.</p>
            ) : (
              <ul className="space-y-2">
                {lowStock.map((it) => (
                  <li key={it.id}>
                    <button
                      onClick={() => navigate(`/inventory/items/${it.id}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-surface-muted"
                    >
                      <span className="text-sm font-medium text-ink-950">{it.name}</span>
                      <Badge tone="amber">Reorder at {it.reorderLevel}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent-rose/10 text-accent-rose">
                <CalendarClock size={16} />
              </span>
              <h3 className="font-semibold">Expiring within 30 days</h3>
            </div>
            {loading ? (
              <p className="py-6 text-center text-sm text-ink-800/40">Loading…</p>
            ) : expiring.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-800/50">No batches expiring soon.</p>
            ) : (
              <ul className="space-y-2">
                {expiring.map((b) => (
                  <li key={b.id}>
                    <button
                      onClick={() => navigate(`/inventory/items/${b.inventoryItemId}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-surface-muted"
                    >
                      <span className="text-sm font-medium text-ink-950">
                        {b.itemName} <span className="text-xs font-normal text-ink-800/50">({b.batchNumber})</span>
                      </span>
                      <Badge tone="rose">{dayjs(b.expiryDate).format("D MMM YYYY")}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
