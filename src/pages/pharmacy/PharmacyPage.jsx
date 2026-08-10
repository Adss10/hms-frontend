import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { AlertTriangle, Clock, PackageSearch, Pill } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { getExpiringSoon, getLowStockDrugs, listDrugs } from "../../lib/api/pharmacy.js";

const EXPIRY_WINDOWS = [7, 30, 60, 90];

export default function PharmacyPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [catalog, setCatalog] = useState({ content: [], totalElements: 0 });
  const [catalogError, setCatalogError] = useState(null);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [lowStock, setLowStock] = useState([]);
  const [lowStockError, setLowStockError] = useState(null);
  const [lowStockLoading, setLowStockLoading] = useState(true);

  const [expiryWindow, setExpiryWindow] = useState(30);
  const [expiring, setExpiring] = useState([]);
  const [expiringError, setExpiringError] = useState(null);
  const [expiringLoading, setExpiringLoading] = useState(true);

  useEffect(() => {
    if (!can(PERMISSIONS.DRUG_READ)) {
      setCatalogLoading(false);
      return;
    }
    setCatalogLoading(true);
    listDrugs({ page: 0, size: 6 })
      .then(setCatalog)
      .catch(() => setCatalogError("Couldn't load the drug catalog."))
      .finally(() => setCatalogLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!can(PERMISSIONS.PHARMACY_READ)) {
      setLowStockLoading(false);
      return;
    }
    setLowStockLoading(true);
    getLowStockDrugs()
      .then(setLowStock)
      .catch(() => setLowStockError("Couldn't load low-stock drugs."))
      .finally(() => setLowStockLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!can(PERMISSIONS.PHARMACY_READ)) {
      setExpiringLoading(false);
      return;
    }
    setExpiringLoading(true);
    setExpiringError(null);
    getExpiringSoon(expiryWindow)
      .then(setExpiring)
      .catch(() => setExpiringError("Couldn't load batches expiring soon."))
      .finally(() => setExpiringLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiryWindow]);

  const expiredCount = useMemo(() => expiring.filter((b) => dayjs(b.expiryDate).isBefore(dayjs().startOf("day"))).length, [expiring]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pharmacy</h1>
          <p className="text-sm text-ink-800/60">Medicine catalog, stock levels, and expiry at a glance.</p>
        </div>
        {can(PERMISSIONS.DRUG_READ) ? (
          <button
            onClick={() => navigate("/pharmacy/drugs")}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Pill size={16} /> Manage drug catalog
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Pill} label="Drugs in catalog" value={catalogLoading ? "—" : catalog.totalElements} loading={catalogLoading} tone="brand" />
        <StatCard icon={AlertTriangle} label="Low stock drugs" value={lowStockLoading ? "—" : lowStock.length} loading={lowStockLoading} tone="white" />
        <StatCard
          icon={Clock}
          label={`Batches expiring within ${expiryWindow}d`}
          value={expiringLoading ? "—" : expiring.length}
          loading={expiringLoading}
          tone="white"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-ink-800/50">Low stock</h2>
            {lowStock.length > 0 ? <Badge tone="amber">{lowStock.length}</Badge> : null}
          </div>
          {!can(PERMISSIONS.PHARMACY_READ) ? (
            <p className="py-6 text-center text-sm text-ink-800/40">You don't have permission to view stock levels.</p>
          ) : lowStockError ? (
            <p className="py-6 text-center text-sm text-accent-rose">{lowStockError}</p>
          ) : lowStockLoading ? (
            <p className="py-6 text-center text-sm text-ink-800/40">Loading…</p>
          ) : lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-800/50">Nothing is below its reorder level right now.</p>
          ) : (
            <ul className="divide-y divide-ink-950/5">
              {lowStock.map((d) => (
                <li key={d.id}>
                  <button
                    onClick={() => navigate(`/pharmacy/drugs/${d.id}`)}
                    className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm hover:text-brand-600"
                  >
                    <span>
                      <span className="font-medium text-ink-950">{d.name}</span>
                      <span className="block text-xs text-ink-800/50">{d.genericName || "—"}</span>
                    </span>
                    <span className="text-xs text-ink-800/60">Reorder at {d.reorderLevel}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wide text-ink-800/50">Expiring soon</h2>
            <Select value={expiryWindow} onChange={(e) => setExpiryWindow(Number(e.target.value))} className="w-auto">
              {EXPIRY_WINDOWS.map((w) => (
                <option key={w} value={w}>
                  Within {w} days
                </option>
              ))}
            </Select>
          </div>
          {!can(PERMISSIONS.PHARMACY_READ) ? (
            <p className="py-6 text-center text-sm text-ink-800/40">You don't have permission to view stock batches.</p>
          ) : expiringError ? (
            <p className="py-6 text-center text-sm text-accent-rose">{expiringError}</p>
          ) : expiringLoading ? (
            <p className="py-6 text-center text-sm text-ink-800/40">Loading…</p>
          ) : expiring.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-800/50">No batches expire within {expiryWindow} days.</p>
          ) : (
            <ul className="divide-y divide-ink-950/5">
              {expiring.map((b) => {
                const expired = dayjs(b.expiryDate).isBefore(dayjs().startOf("day"));
                return (
                  <li key={b.id}>
                    <button
                      onClick={() => navigate(`/pharmacy/drugs/${b.drugId}`)}
                      className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm hover:text-brand-600"
                    >
                      <span>
                        <span className="font-medium text-ink-950">{b.drugName}</span>
                        <span className="block text-xs text-ink-800/50">
                          Batch {b.batchNumber} · {b.quantityAvailable} available
                        </span>
                      </span>
                      <Badge tone={expired ? "rose" : "amber"}>
                        {expired ? "Expired" : `Exp ${dayjs(b.expiryDate).format("D MMM")}`}
                      </Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {expiredCount > 0 ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-accent-rose">
              <AlertTriangle size={13} /> {expiredCount} of these have already expired.
            </p>
          ) : null}
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink-800/50">Drug catalog</h2>
          {can(PERMISSIONS.DRUG_READ) ? (
            <button onClick={() => navigate("/pharmacy/drugs")} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
              <PackageSearch size={13} /> View full catalog
            </button>
          ) : null}
        </div>
        {!can(PERMISSIONS.DRUG_READ) ? (
          <p className="py-6 text-center text-sm text-ink-800/40">You don't have permission to view the drug catalog.</p>
        ) : catalogError ? (
          <p className="py-6 text-center text-sm text-accent-rose">{catalogError}</p>
        ) : catalogLoading ? (
          <p className="py-6 text-center text-sm text-ink-800/40">Loading…</p>
        ) : catalog.content.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-800/50">No drugs in the catalog yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Drug</th>
                  <th className="py-2 pr-4 font-medium">Form</th>
                  <th className="py-2 pr-4 font-medium">Unit price</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {catalog.content.map((d) => (
                  <tr key={d.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-2.5 pr-4">
                      <button onClick={() => navigate(`/pharmacy/drugs/${d.id}`)} className="font-medium text-ink-950 hover:text-brand-600">
                        {d.name}
                      </button>
                    </td>
                    <td className="py-2.5 pr-4 text-ink-800/70">{d.form || "—"}</td>
                    <td className="py-2.5 pr-4 text-ink-800/70">{Number(d.unitPrice ?? 0).toFixed(2)}</td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={d.isActive ? "brand" : "muted"}>{d.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
