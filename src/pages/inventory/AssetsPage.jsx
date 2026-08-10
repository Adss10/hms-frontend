import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { deleteAsset, listAssets } from "../../lib/api/inventory.js";
import { listDepartments } from "../../lib/api/departments.js";
import AssetFormModal, { ASSET_CATEGORIES } from "./AssetFormModal.jsx";

const PAGE_SIZE = 10;
// GET /asset only accepts page/size on the backend (see AssetController) - no
// name/category/status query params - so, same as InventoryItemsPage, we pull
// a large page once and filter/paginate client-side.
const FETCH_SIZE = 200;

const STATUS_TONE = { Active: "brand", UnderMaintenance: "amber", Retired: "muted" };

export default function AssetsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [assets, setAssets] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({ search: "", category: "", status: "" });
  const [page, setPage] = useState(0);

  const [formTarget, setFormTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([listAssets({ page: 0, size: FETCH_SIZE }), listDepartments().catch(() => [])])
      .then(([page1, depts]) => {
        setAssets(page1.content ?? []);
        setDepartments(depts);
      })
      .catch(() => setError("Couldn't load assets. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const filtered = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return assets.filter((a) => {
      if (search && !a.assetName?.toLowerCase().includes(search) && !a.serialNumber?.toLowerCase().includes(search)) return false;
      if (filters.category && a.category !== filters.category) return false;
      if (filters.status && a.status !== filters.status) return false;
      return true;
    });
  }, [assets, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteAsset(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (err) {
      setDeleteError(err.response?.data?.message || "Couldn't delete this asset.");
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Assets</h1>
          <p className="text-sm text-ink-800/60">Fixed-asset registry: equipment, furniture, IT, and vehicles.</p>
        </div>
        {can(PERMISSIONS.ASSET_CREATE) ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> New asset
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2 sm:col-span-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search by name or serial number…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>
          <Select value={filters.category} onChange={(e) => updateFilter("category", e.target.value)}>
            <option value="">All categories</option>
            {ASSET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select value={filters.status} onChange={(e) => updateFilter("status", e.target.value)}>
            <option value="">All statuses</option>
            <option value="Active">Active</option>
            <option value="UnderMaintenance">Under Maintenance</option>
            <option value="Retired">Retired</option>
          </Select>
        </div>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading assets…</p>
        ) : paged.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No assets match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Asset</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 font-medium">Department</th>
                  <th className="py-2 pr-4 font-medium">Serial no.</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((a) => (
                  <tr key={a.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <button onClick={() => navigate(`/inventory/assets/${a.id}`)} className="text-left font-medium text-ink-950 hover:underline">
                        {a.assetName}
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{a.category}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{a.departmentName || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{a.serialNumber || "—"}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={STATUS_TONE[a.status] ?? "muted"}>{a.status?.replace(/([a-z])([A-Z])/g, "$1 $2")}</Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can(PERMISSIONS.ASSET_UPDATE) ? (
                          <button
                            onClick={() => setFormTarget(a)}
                            aria-label="Edit asset"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can(PERMISSIONS.ASSET_DELETE) ? (
                          <button
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(a);
                            }}
                            aria-label="Delete asset"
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
              Page {page + 1} of {totalPages} · {filtered.length} assets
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

      <AssetFormModal
        open={!!formTarget}
        asset={formTarget && formTarget.id ? formTarget : null}
        departments={departments}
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
        title="Delete asset?"
        description={
          deleteError
            ? deleteError
            : deleteTarget
            ? `This permanently removes "${deleteTarget.assetName}" from the registry. This can't be undone.`
            : ""
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
