import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Plus, Send, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { Select, TextArea, TextInput } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { createIssue, getIssueHistory, getIssuesByDepartment, listBatches, listInventoryItems } from "../../lib/api/inventory.js";
import { listDepartments } from "../../lib/api/departments.js";

let lineKeySeq = 0;
function newLine() {
  lineKeySeq += 1;
  return { key: lineKeySeq, itemId: "", batchId: "", quantity: "1" };
}

export default function InventoryIssuePage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [departments, setDepartments] = useState([]);
  const [items, setItems] = useState([]);
  const [loadingRefs, setLoadingRefs] = useState(true);
  const [refsError, setRefsError] = useState(null);

  // itemId -> InventoryBatchResponseDTO[]
  const [batchesByItem, setBatchesByItem] = useState({});

  const [departmentId, setDepartmentId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState([newLine()]);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastIssued, setLastIssued] = useState(null);

  const canIssue = can(PERMISSIONS.INVENTORY_ISSUE);
  const canViewHistory = can(PERMISSIONS.INVENTORY_VIEW_HISTORY);

  useEffect(() => {
    setLoadingRefs(true);
    Promise.all([listDepartments(), listInventoryItems({ page: 0, size: 200 })])
      .then(([depts, itemPage]) => {
        setDepartments(depts);
        setItems(itemPage.content ?? []);
      })
      .catch(() => setRefsError("Couldn't load departments or the item catalog."))
      .finally(() => setLoadingRefs(false));
  }, []);

  function updateLine(key, patch) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  async function handleItemChange(key, itemId) {
    updateLine(key, { itemId, batchId: "" });
    if (itemId && !batchesByItem[itemId]) {
      try {
        const batches = await listBatches(itemId);
        setBatchesByItem((b) => ({ ...b, [itemId]: batches }));
      } catch {
        setBatchesByItem((b) => ({ ...b, [itemId]: [] }));
      }
    }
  }

  function addLine() {
    setLines((ls) => [...ls, newLine()]);
  }

  function removeLine(key) {
    setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : ls));
  }

  const validLines = useMemo(
    () => lines.filter((l) => l.itemId && l.batchId && Number(l.quantity) > 0),
    [lines]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    setLastIssued(null);
    if (!departmentId) return setSubmitError("Select a department to issue to.");
    if (validLines.length === 0) return setSubmitError("Add at least one item/batch/quantity line.");

    setSubmitting(true);
    try {
      const payload = {
        departmentId: Number(departmentId),
        notes: notes.trim() || undefined,
        items: validLines.map((l) => ({ inventoryBatchId: Number(l.batchId), quantity: Number(l.quantity) })),
      };
      const issued = await createIssue(payload);
      setLastIssued(issued);
      setLines([newLine()]);
      setNotes("");
      // Refresh batch caches touched by this issue so available quantities stay accurate.
      const touchedItems = [...new Set(validLines.map((l) => l.itemId))];
      Promise.all(touchedItems.map((itemId) => listBatches(itemId).then((b) => [itemId, b]))).then((pairs) => {
        setBatchesByItem((prev) => {
          const next = { ...prev };
          for (const [itemId, b] of pairs) next[itemId] = b;
          return next;
        });
      });
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't issue supplies. Check batch availability and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Issue Supplies</h1>
        <p className="text-sm text-ink-800/60">Issue stock out of a batch to a hospital department.</p>
      </div>

      {refsError ? (
        <Card>
          <p className="py-4 text-center text-sm text-accent-rose">{refsError}</p>
        </Card>
      ) : canIssue ? (
        <Card>
          {loadingRefs ? (
            <p className="py-8 text-center text-sm text-ink-800/40">Loading departments and items…</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-ink-800">
                    Department <span className="text-accent-rose">*</span>
                  </span>
                  <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                    <option value="">Select department…</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.departmentName}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-ink-800">Notes</span>
                  <TextArea rows={1} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
                </label>
              </div>

              <div className="space-y-3">
                <span className="block text-sm font-medium text-ink-800">Items to issue</span>
                {lines.map((line) => {
                  const batches = batchesByItem[line.itemId] ?? [];
                  const issuableBatches = batches.filter((b) => (b.quantityAvailable ?? 0) > 0);
                  return (
                    <div key={line.key} className="grid grid-cols-1 gap-2 rounded-lg border border-ink-950/10 p-3 sm:grid-cols-[2fr_2fr_1fr_auto]">
                      <Select value={line.itemId} onChange={(e) => handleItemChange(line.key, e.target.value)}>
                        <option value="">Select item…</option>
                        {items.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name}
                          </option>
                        ))}
                      </Select>
                      <Select
                        value={line.batchId}
                        onChange={(e) => updateLine(line.key, { batchId: e.target.value })}
                        disabled={!line.itemId}
                      >
                        <option value="">{line.itemId ? "Select batch…" : "Pick an item first"}</option>
                        {issuableBatches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.batchNumber} · {b.quantityAvailable} available
                            {b.expiryDate ? ` · exp ${dayjs(b.expiryDate).format("D MMM YYYY")}` : ""}
                          </option>
                        ))}
                        {line.itemId && issuableBatches.length === 0 ? <option disabled>No available stock</option> : null}
                      </Select>
                      <TextInput
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                        placeholder="Qty"
                      />
                      <button
                        type="button"
                        onClick={() => removeLine(line.key)}
                        disabled={lines.length === 1}
                        aria-label="Remove line"
                        className="grid h-10 w-10 place-items-center justify-self-end rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose disabled:opacity-30"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={addLine}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
                >
                  <Plus size={15} /> Add line
                </button>
              </div>

              {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}
              {lastIssued ? (
                <p className="text-sm text-brand-700">
                  Issued to {lastIssued.departmentName} on {dayjs(lastIssued.issuedAt).format("D MMM YYYY, h:mm A")}.
                </p>
              ) : null}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  <Send size={15} /> {submitting ? "Issuing…" : "Issue supplies"}
                </button>
              </div>
            </form>
          )}
        </Card>
      ) : null}

      {canViewHistory ? <IssuanceHistory departments={departments} /> : null}
    </div>
  );
}

function IssuanceHistory({ departments }) {
  const [departmentId, setDepartmentId] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const fetcher = departmentId ? getIssuesByDepartment(departmentId) : getIssueHistory();
    fetcher
      .then(setHistory)
      .catch(() => setError("Couldn't load issuance history."))
      .finally(() => setLoading(false));
  }, [departmentId]);

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Issuance history</h3>
        <div className="w-56">
          <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.departmentName}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error ? (
        <p className="py-6 text-center text-sm text-accent-rose">{error}</p>
      ) : loading ? (
        <p className="py-6 text-center text-sm text-ink-800/40">Loading history…</p>
      ) : history.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-800/50">No issuances recorded yet.</p>
      ) : (
        <ul className="space-y-3">
          {history
            .slice()
            .sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt))
            .map((issue) => (
              <li key={issue.id} className="border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink-950">{issue.departmentName}</p>
                  <Badge tone="muted">{dayjs(issue.issuedAt).format("D MMM YYYY, h:mm A")}</Badge>
                </div>
                {issue.notes ? <p className="mt-0.5 text-xs text-ink-800/50">{issue.notes}</p> : null}
                <ul className="mt-1.5 space-y-0.5">
                  {issue.items?.map((it) => (
                    <li key={it.id} className="text-sm text-ink-800/70">
                      {it.quantity} × {it.itemName}{" "}
                      <span className="text-xs text-ink-800/40">(batch {it.batchNumber})</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
        </ul>
      )}
    </Card>
  );
}
