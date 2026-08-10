import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { deleteDrug, getLowStockDrugs, listDrugs } from "../../lib/api/pharmacy.js";
import DrugFormModal from "./DrugFormModal.jsx";

const PAGE_SIZE = 10;
// The backend's GET /drug only takes page/size (no name/search query param),
// so the whole catalog is pulled once and filtered/paginated client-side -
// same approach the "low stock" panel needs anyway. Hospital drug catalogs
// are small enough (hundreds, not millions of rows) for this to be fine.
const FETCH_SIZE = 500;

export default function DrugsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [filters, setFilters] = useState({ search: "", form: "", status: "", lowStockOnly: false });
  const [page, setPage] = useState(0);
  const [drugs, setDrugs] = useState([]);
  const [lowStockIds, setLowStockIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formTarget, setFormTarget] = useState(null); // null = closed, {} = create, drug = edit
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([
      listDrugs({ page: 0, size: FETCH_SIZE }),
      can(PERMISSIONS.PHARMACY_READ) ? getLowStockDrugs().catch(() => []) : Promise.resolve([]),
    ])
      .then(([drugPage, lowStock]) => {
        setDrugs(drugPage.content ?? []);
        setLowStockIds(new Set(lowStock.map((d) => d.id)));
      })
      .catch(() => setError("Couldn't load the drug catalog. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  const filtered = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return drugs.filter((d) => {
      if (search) {
        const haystack = `${d.name ?? ""} ${d.genericName ?? ""} ${d.manufacturer ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      if (filters.form && d.form !== filters.form) return false;
      if (filters.status === "active" && !d.isActive) return false;
      if (filters.status === "inactive" && d.isActive) return false;
      if (filters.lowStockOnly && !lowStockIds.has(d.id)) return false;
      return true;
    });
  }, [drugs, filters, lowStockIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const drugForms = useMemo(() => [...new Set(drugs.map((d) => d.form).filter(Boolean))].sort(), [drugs]);

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteDrug(deleteTarget.id);
      load();
    } catch (err) {
      // Re-throw so ConfirmDialog keeps the dialog open (it only calls onClose
      // after onConfirm resolves) and the reason is visible to the user.
      setDeleteError(
        err.response?.data?.message || "Couldn't delete this drug. It may have stock batches - deactivate it instead."
      );
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Drug catalog</h1>
          <p className="text-sm text-ink-800/60">Manage the hospital's medicine catalog.</p>
        </div>
        {can(PERMISSIONS.DRUG_CREATE) ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Add drug
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2 sm:col-span-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search by name, generic name or manufacturer…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>
          <Select value={filters.form} onChange={(e) => updateFilter("form", e.target.value)}>
            <option value="">All forms</option>
            {drugForms.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </Select>
          <Select value={filters.status} onChange={(e) => updateFilter("status", e.target.value)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>

        <label className="mb-4 flex w-fit items-center gap-2 text-sm text-ink-800/70">
          <input
            type="checkbox"
            checked={filters.lowStockOnly}
            onChange={(e) => updateFilter("lowStockOnly", e.target.checked)}
            className="h-4 w-4 rounded border-ink-950/20"
          />
          Low stock only{" "}
          {lowStockIds.size > 0 ? <Badge tone="amber">{lowStockIds.size}</Badge> : null}
        </label>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading drugs…</p>
        ) : pageItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No drugs match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Drug</th>
                  <th className="py-2 pr-4 font-medium">Form</th>
                  <th className="py-2 pr-4 font-medium">Manufacturer</th>
                  <th className="py-2 pr-4 font-medium">Unit price</th>
                  <th className="py-2 pr-4 font-medium">Reorder level</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((d) => (
                  <tr key={d.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <button onClick={() => navigate(`/pharmacy/drugs/${d.id}`)} className="text-left">
                        <span className="flex items-center gap-2 font-medium text-ink-950">
                          {d.name}
                          {lowStockIds.has(d.id) ? (
                            <span title="Low stock">
                              <AlertTriangle size={14} className="text-accent-amber" />
                            </span>
                          ) : null}
                        </span>
                        <span className="block text-xs text-ink-800/50">{d.genericName || "—"}</span>
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{d.form || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{d.manufacturer || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{Number(d.unitPrice ?? 0).toFixed(2)}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{d.reorderLevel ?? "—"}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={d.isActive ? "brand" : "muted"}>{d.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can(PERMISSIONS.DRUG_UPDATE) ? (
                          <button
                            onClick={() => setFormTarget(d)}
                            aria-label="Edit drug"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can(PERMISSIONS.DRUG_DELETE) ? (
                          <button
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(d);
                            }}
                            aria-label="Delete drug"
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
              Page {page + 1} of {totalPages} · {filtered.length} drugs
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

      <DrugFormModal
        open={!!formTarget}
        drug={formTarget && formTarget.id ? formTarget : null}
        onClose={() => setFormTarget(null)}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete drug?"
        description={
          deleteError ||
          (deleteTarget
            ? `This permanently removes "${deleteTarget.name}" from the catalog. Drugs with recorded stock batches can't be deleted - deactivate them instead.`
            : "")
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
