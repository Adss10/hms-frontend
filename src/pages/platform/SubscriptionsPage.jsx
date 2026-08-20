import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Settings2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { deletePlan, listPlans, listPlatformHospitals, listSubscriptions } from "../../lib/api/platform.js";
import PlanFormModal from "./PlanFormModal.jsx";
import AssignSubscriptionModal from "./AssignSubscriptionModal.jsx";

function UsageBar({ count, limit }) {
  if (limit == null) {
    return <span className="text-xs text-ink-800/50">{count} · unlimited</span>;
  }
  const pct = Math.min(100, Math.round((count / limit) * 100));
  const over = count >= limit;
  return (
    <div className="w-28">
      <div className="mb-0.5 flex justify-between text-xs">
        <span className={over ? "font-medium text-accent-rose" : "text-ink-800/60"}>
          {count}/{limit}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div className={`h-full rounded-full ${over ? "bg-accent-rose" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [planFormTarget, setPlanFormTarget] = useState(null);
  const [planDeleteTarget, setPlanDeleteTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [actionError, setActionError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([listPlans(), listPlatformHospitals(), listSubscriptions()])
      .then(([planList, hospitals, subscriptions]) => {
        setPlans(planList);
        const byHospital = new Map(subscriptions.map((s) => [s.hospitalId, s]));
        setRows(hospitals.map((h) => ({ ...h, subscription: byHospital.get(h.id) ?? null })));
      })
      .catch(() => setError("Couldn't load subscription data."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleDeletePlan() {
    setActionError(null);
    try {
      await deletePlan(planDeleteTarget.id);
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't delete this plan.");
    }
    setPlanDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Subscriptions</h1>
        <p className="text-sm text-ink-800/60">Plans, subscriptions, and usage limits per hospital.</p>
      </div>

      {actionError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{actionError}</p> : null}
      {error ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{error}</p> : null}

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Plans</h3>
            <p className="text-xs text-ink-800/50">The catalog every hospital subscribes to.</p>
          </div>
          <button
            onClick={() => setPlanFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-2 text-xs font-medium text-black hover:bg-amber-400"
          >
            <Plus size={14} /> Add plan
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Plan</th>
                  <th className="py-2 pr-4 font-medium">Limits (staff / doctors / patients)</th>
                  <th className="py-2 pr-4 font-medium">Price</th>
                  <th className="py-2 pr-4 font-medium">In use</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-ink-950">{p.name}</div>
                      <div className="text-xs text-ink-800/50">{p.description}</div>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">
                      {p.maxStaff ?? "∞"} / {p.maxDoctors ?? "∞"} / {p.maxPatients ?? "∞"}
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">₹{p.priceMonthly}/mo</td>
                    <td className="py-3 pr-4 text-ink-800/70">{p.hospitalsUsingPlan} hospital{p.hospitalsUsingPlan === 1 ? "" : "s"}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={p.isActive ? "brand" : "muted"}>{p.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setPlanFormTarget(p)} aria-label="Edit plan" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setPlanDeleteTarget(p)} aria-label="Delete plan" className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4">
          <h3 className="font-semibold">Hospital subscriptions</h3>
          <p className="text-xs text-ink-800/50">Every tenant and its current plan. Unassigned hospitals are unrestricted.</p>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Hospital</th>
                  <th className="py-2 pr-4 font-medium">Plan</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Staff</th>
                  <th className="py-2 pr-4 font-medium">Doctors</th>
                  <th className="py-2 pr-4 font-medium">Patients</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4 font-medium text-ink-950">{r.name}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{r.subscription ? r.subscription.planName : <span className="text-ink-800/40">Unassigned</span>}</td>
                    <td className="py-3 pr-4">
                      {r.subscription ? (
                        <Badge tone={r.subscription.status === "ACTIVE" ? "brand" : r.subscription.status === "TRIAL" ? "amber" : "muted"}>{r.subscription.status}</Badge>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 pr-4">{r.subscription ? <UsageBar count={r.subscription.staffCount} limit={r.subscription.maxStaff} /> : "—"}</td>
                    <td className="py-3 pr-4">{r.subscription ? <UsageBar count={r.subscription.doctorCount} limit={r.subscription.maxDoctors} /> : "—"}</td>
                    <td className="py-3 pr-4">{r.subscription ? <UsageBar count={r.subscription.patientCount} limit={r.subscription.maxPatients} /> : "—"}</td>
                    <td className="py-3 pr-2 text-right">
                      <button
                        onClick={() => setAssignTarget(r)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-ink-800/70 hover:bg-surface-muted"
                      >
                        <Settings2 size={13} /> {r.subscription ? "Change plan" : "Assign plan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PlanFormModal open={!!planFormTarget} plan={planFormTarget && planFormTarget.id ? planFormTarget : null} onClose={() => setPlanFormTarget(null)} onSaved={load} />

      <AssignSubscriptionModal hospital={assignTarget} plans={plans} onClose={() => setAssignTarget(null)} onSaved={load} />

      <ConfirmDialog
        open={!!planDeleteTarget}
        onClose={() => setPlanDeleteTarget(null)}
        onConfirm={handleDeletePlan}
        title="Delete plan?"
        description={planDeleteTarget ? `This removes "${planDeleteTarget.name}". Blocked if any hospital is currently assigned to it.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
