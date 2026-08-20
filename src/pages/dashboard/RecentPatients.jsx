import dayjs from "dayjs";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import { UserPlus } from "lucide-react";

export default function RecentPatients({ patients, loading }) {
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Recently registered</h3>
          <p className="text-xs text-ink-800/50">Newest patients added to the hospital</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
          <UserPlus size={16} />
        </span>
      </div>

      {loading ? (
        <LoadingState />
      ) : patients.length === 0 ? (
        <p className="text-sm text-ink-800/50">No patients registered yet.</p>
      ) : (
        <ul className="space-y-3">
          {patients.map((p) => (
            <li key={p.id} className="flex items-center justify-between border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-surface-muted text-xs font-semibold text-ink-800/70">
                  {p.firstName?.[0]}
                  {p.lastName?.[0]}
                </span>
                <div>
                  <p className="text-sm font-medium">
                    {p.firstName} {p.lastName}
                  </p>
                  <p className="text-xs text-ink-800/50">MRN {p.mrn}</p>
                </div>
              </div>
              <span className="text-xs text-ink-800/40">{dayjs(p.createdAt).fromNow?.() ?? dayjs(p.createdAt).format("D MMM")}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
