import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import { Building2 } from "lucide-react";

const BAR_COLORS = ["bg-brand-500", "bg-brand-400", "bg-ink-900", "bg-accent-amber", "bg-accent-coral", "bg-ink-800"];

export default function DepartmentOverview({ departments, loading }) {
  const max = Math.max(1, ...departments.map((d) => d.count));

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Doctors by department</h3>
          <p className="text-xs text-ink-800/50">Distribution across the hospital</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
          <Building2 size={16} />
        </span>
      </div>

      {loading ? (
        <LoadingState />
      ) : departments.length === 0 ? (
        <p className="text-sm text-ink-800/50">No doctors registered yet.</p>
      ) : (
        <ul className="space-y-3">
          {departments.map((d, i) => (
            <li key={d.department}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-ink-800">{d.department}</span>
                <span className="text-ink-800/50">{d.count}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`}
                  style={{ width: `${Math.max(6, (d.count / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
