import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { deleteInventoryItem, getLowStockItems, listInventoryItems } from "../../lib/api/inventory.js";
import InventoryItemFormModal, { ITEM_CATEGORIES } from "./InventoryItemFormModal.jsx";

const PAGE_SIZE = 10;
// The backend's GET /inventory-item only accepts page/size (no name/category
// query params - see InventoryItemController), so we pull a large page once
// and filter/paginate client-side, the same pattern doctors.js uses for its
// "no dedicated aggregation endpoint" breakdown.
const FETCH_SIZE = 200;

export default function InventoryItemsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [items, setItems] = useState([]);
  const [lowStockIds, setLowStockIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({ search: "", category: "", status: "", lowStockOnly: false });
  const [page, setPage] = useState(0);

  const [formTarget, setFormTarget] = useState(null); // null = closed, {} = create, item = edit
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([listInventoryItems({ page: 0, size: FETCH_SIZE }), getLowStockItems().catch(() => [])])
      .then(([page1, lowStock]) => {
        setItems(page1.content ?? []);
        setLowStockIds(new Set(lowStock.map((i) => i.id)));
      })
      .catch(() => setError("Couldn't load inventory items. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const filtered = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return items.filter((it) => {
      if (search && !it.name?.toLowerCase().includes(search)) return false;
      if (filters.category && it.category !== filters.category) return false;
      if (filters.status && String(it.isActive) !== filters.status) return false;
      if (filters.lowStockOnly && !lowStockIds.has(it.id)) return false;
      return true;
    });
  }, [items, filters, lowStockIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteInventoryItem(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (err) {
      setDeleteError(err.response?.data?.message || "Couldn't delete this item.");
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Inventory Items</h1>
          <p className="text-sm text-ink-800/60">Catalog of non-drug supplies, with stock and reorder tracking.</p>
        </div>
        {can(PERMISSIONS.INVENTORY_ITEM_CREATE) ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> New item
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2 sm:col-span-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search by name…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>
          <Select value={filters.category} onChange={(e) => updateFilter("category", e.target.value)}>
            <option value="">All categories</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select value={filters.status} onChange={(e) => updateFilter("status", e.target.value)}>
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </div>

        <label className="mb-4 flex w-fit items-center gap-2 text-sm font-medium text-ink-800">
          <input
            type="checkbox"
            checked={filters.lowStockOnly}
            onChange={(e) => updateFilter("lowStockOnly", e.target.checked)}
            className="h-4 w-4 rounded border-ink-950/20 text-brand-500 focus:ring-brand-500"
          />
          Low stock only
          {lowStockIds.size > 0 ? <Badge tone="amber">{lowStockIds.size}</Badge> : null}
        </label>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading inventory items…</p>
        ) : paged.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No items match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Item</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 font-medium">Unit</th>
                  <th className="py-2 pr-4 font-medium">Reorder level</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((it) => (
                  <tr key={it.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <button onClick={() => navigate(`/inventory/items/${it.id}`)} className="text-left font-medium text-ink-950 hover:underline">
                        {it.name}
                      </button>
                      {lowStockIds.has(it.id) ? (
                        <span className="ml-2 inline-flex items-center gap-1 align-middle">
                          <Badge tone="amber">
                            <AlertTriangle size={11} className="mr-1 inline" /> Low stock
                          </Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{it.category}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{it.unit}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{it.reorderLevel ?? 0}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={it.isActive ? "brand" : "muted"}>{it.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can(PERMISSIONS.INVENTORY_ITEM_UPDATE) ? (
                          <button
                            onClick={() => setFormTarget(it)}
                            aria-label="Edit item"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can(PERMISSIONS.INVENTORY_ITEM_DELETE) ? (
                          <button
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(it);
                            }}
                            aria-label="Delete item"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose"
                          >
                            <Trash2 size={15} />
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

        {!loading && !error && totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm text-ink-800/60">
            <span>
              Page {page + 1} of {totalPages} · {filtered.length} items
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <InventoryItemFormModal
        open={!!formTarget}
        item={formTarget && formTarget.id ? formTarget : null}
        onClose={() => setFormTarget(null)}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleDelete}
        title="Delete inventory item?"
        description={
          deleteError
            ? deleteError
            : deleteTarget
            ? `This permanently removes "${deleteTarget.name}" from the catalog. This can't be undone.`
            : ""
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
