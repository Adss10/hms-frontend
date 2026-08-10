import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { deleteLabTest, listLabTests } from "../../lib/api/laboratory.js";
import LabTestFormModal from "./LabTestFormModal.jsx";

// GET /lab-test only takes page/size (no server-side search - see
// LabTestController.getAll / LabTestRepository, which offers nothing beyond
// findAllByHospital_Id). So this page fetches pages of the catalog and does
// search/status filtering client-side over what has been loaded so far.
const PAGE_SIZE = 50;

export default function LabTestsPage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [tests, setTests] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [formTarget, setFormTarget] = useState(null); // null closed, {} create, test = edit
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  const loadFirstPage = useCallback(() => {
    setLoading(true);
    setError(null);
    listLabTests({ page: 0, size: PAGE_SIZE })
      .then((res) => {
        setTests(res.content ?? []);
        setPage(res.number ?? 0);
        setTotalPages(res.totalPages ?? 0);
        setTotalElements(res.totalElements ?? 0);
      })
      .catch(() => setError("Couldn't load the test catalog. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  function loadMore() {
    setLoadingMore(true);
    listLabTests({ page: page + 1, size: PAGE_SIZE })
      .then((res) => {
        setTests((prev) => [...prev, ...(res.content ?? [])]);
        setPage(res.number ?? page + 1);
        setTotalPages(res.totalPages ?? totalPages);
      })
      .catch(() => setError("Couldn't load more tests."))
      .finally(() => setLoadingMore(false));
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tests.filter((t) => {
      if (statusFilter === "active" && !t.isActive) return false;
      if (statusFilter === "inactive" && t.isActive) return false;
      if (!q) return true;
      return (
        t.testName?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q) ||
        t.sampleType?.toLowerCase().includes(q)
      );
    });
  }, [tests, search, statusFilter]);

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteLabTest(deleteTarget.id);
      setTests((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setTotalElements((n) => Math.max(0, n - 1));
    } catch (err) {
      setDeleteError(err.response?.data?.message || "Couldn't delete this test.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Lab Test Catalog</h1>
          <p className="text-sm text-ink-800/60">Manage the tests this hospital offers, with pricing and reference ranges.</p>
        </div>
        {can("LAB_TEST_CREATE") ? (
          <button
            onClick={() => setFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Add test
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2 sm:col-span-2">
            <Search size={16} className="text-ink-800/40" />
            <input
              placeholder="Search loaded tests by name, category, sample type…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>

        {deleteError ? (
          <p className="mb-4 rounded-lg bg-accent-rose/10 px-3 py-2 text-sm text-accent-rose">{deleteError}</p>
        ) : null}

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading test catalog…</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">
            {tests.length === 0 ? "No lab tests in the catalog yet." : "No tests match this search."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Test</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 font-medium">Sample</th>
                  <th className="py-2 pr-4 font-medium">Unit</th>
                  <th className="py-2 pr-4 font-medium">Reference range</th>
                  <th className="py-2 pr-4 font-medium">Price</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4 font-medium text-ink-950">{t.testName}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{t.category || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{t.sampleType || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{t.unit || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{t.referenceRange || "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{t.price != null ? Number(t.price).toFixed(2) : "—"}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={t.isActive ? "brand" : "muted"}>{t.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        {can("LAB_TEST_UPDATE") ? (
                          <button
                            onClick={() => setFormTarget(t)}
                            aria-label="Edit test"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <Pencil size={15} />
                          </button>
                        ) : null}
                        {can("LAB_TEST_DELETE") ? (
                          <button
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(t);
                            }}
                            aria-label="Delete test"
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

        {!loading && !error ? (
          <div className="mt-4 flex items-center justify-between text-sm text-ink-800/60">
            <span>
              Showing {tests.length} of {totalElements} tests
              {search || statusFilter ? ` (${filtered.length} match this filter)` : ""}
            </span>
            {page + 1 < totalPages ? (
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            ) : null}
          </div>
        ) : null}
      </Card>

      <LabTestFormModal
        open={!!formTarget}
        labTest={formTarget && formTarget.id ? formTarget : null}
        onClose={() => setFormTarget(null)}
        onSaved={loadFirstPage}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete lab test?"
        description={
          deleteTarget
            ? `This permanently removes "${deleteTarget.testName}" from the catalog. Tests that have already been ordered can't be deleted - deactivate them instead.`
            : ""
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
