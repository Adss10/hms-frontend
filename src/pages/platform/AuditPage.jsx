import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Search } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { Select, TextInput } from "../../components/ui/Field.jsx";
import {
  listAuditActions,
  listAuditEntityTypes,
  listPlatformHospitals,
  searchPlatformAudit,
} from "../../lib/api/platform.js";

const PAGE_SIZE = 20;

// Actions ending _CREATED/_CONFIRMED/_ACTIVATED etc. read as "positive",
// _CANCELLED/_SUSPENDED/_DELETED/_NO_SHOW etc. as "negative" - purely a
// display heuristic over the free-text AuditAction catalog, not a stored field.
function actionTone(action) {
  if (!action) return "muted";
  if (/SUSPEND|DELET|CANCEL|NO_SHOW|FAILED|REFUND/.test(action)) return "rose";
  if (/CREATE|ACTIVAT|CONFIRM|COMPLET|LOGIN|FINALIZ/.test(action)) return "brand";
  return "muted";
}

export default function AuditPage() {
  const [hospitals, setHospitals] = useState([]);
  const [actions, setActions] = useState([]);
  const [entityTypes, setEntityTypes] = useState([]);

  const [filters, setFilters] = useState({ hospitalId: "", action: "", entityAffected: "", fromDate: "", toDate: "" });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    listPlatformHospitals().then(setHospitals).catch(() => setHospitals([]));
    listAuditActions().then(setActions).catch(() => setActions([]));
    listAuditEntityTypes().then(setEntityTypes).catch(() => setEntityTypes([]));
  }, []);

  const params = useMemo(() => {
    const p = { page, size: PAGE_SIZE };
    if (filters.hospitalId) p.hospitalId = filters.hospitalId;
    if (filters.action) p.action = filters.action;
    if (filters.entityAffected) p.entityAffected = filters.entityAffected;
    if (filters.fromDate) p.fromDate = filters.fromDate;
    if (filters.toDate) p.toDate = filters.toDate;
    return p;
  }, [filters, page]);

  function load() {
    setLoading(true);
    setError(null);
    searchPlatformAudit(params)
      .then(setData)
      .catch(() => setError("Couldn't load the audit log."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [params]);

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Platform Audit</h1>
        <p className="text-sm text-ink-800/60">Cross-hospital activity log - every audited action, across every tenant.</p>
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select value={filters.hospitalId} onChange={(e) => updateFilter("hospitalId", e.target.value)}>
            <option value="">All hospitals</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </Select>
          <Select value={filters.action} onChange={(e) => updateFilter("action", e.target.value)}>
            <option value="">All actions</option>
            {actions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
          <Select value={filters.entityAffected} onChange={(e) => updateFilter("entityAffected", e.target.value)}>
            <option value="">All entity types</option>
            {entityTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <TextInput type="date" value={filters.fromDate} onChange={(e) => updateFilter("fromDate", e.target.value)} placeholder="From date" />
          <TextInput type="date" value={filters.toDate} onChange={(e) => updateFilter("toDate", e.target.value)} placeholder="To date" />
        </div>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
        ) : data.content.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">
            <Search size={16} className="mx-auto mb-2 text-ink-800/30" />
            No activity matches these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">When</th>
                  <th className="py-2 pr-4 font-medium">Hospital</th>
                  <th className="py-2 pr-4 font-medium">User</th>
                  <th className="py-2 pr-4 font-medium">Action</th>
                  <th className="py-2 pr-4 font-medium">Entity</th>
                  <th className="py-2 pr-4 font-medium">IP</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((row) => (
                  <tr key={row.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4 whitespace-nowrap text-ink-800/70">{dayjs(row.actionTime).format("D MMM YYYY, h:mm:ss A")}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{row.hospitalName ?? <span className="text-ink-800/40">Platform-level</span>}</td>
                    <td className="py-3 pr-4">
                      <div className="text-ink-950">{row.userName ?? "—"}</div>
                      <div className="text-xs text-ink-800/50">{row.userEmail}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={actionTone(row.action)}>{row.action}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">
                      {row.entityAffected}
                      {row.entityId ? ` #${row.entityId}` : ""}
                    </td>
                    <td className="py-3 pr-4 text-ink-800/50">{row.ipAddress ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && data.totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm text-ink-800/60">
            <span>
              Page {page + 1} of {data.totalPages} · {data.totalElements} entries
            </span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Previous
              </button>
              <button onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))} disabled={page >= data.totalPages - 1} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
