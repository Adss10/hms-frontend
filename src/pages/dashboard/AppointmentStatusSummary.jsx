import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import { ClipboardList } from "lucide-react";

// Matches ghm.hms.enums.AppointmentStatus (IN_PROGRESS/RESCHEDULED omitted
// here purely to keep the breakdown compact - they roll into "other").
const LABELS = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};

const COLORS = {
  SCHEDULED: "bg-brand-500",
  CONFIRMED: "bg-brand-400",
  CHECKED_IN: "bg-accent-amber",
  COMPLETED: "bg-ink-900",
  CANCELLED: "bg-accent-rose",
  NO_SHOW: "bg-accent-rose/60",
};

export default function AppointmentStatusSummary({ appointments, loading }) {
  const counts = Object.keys(LABELS).reduce((acc, key) => ({ ...acc, [key]: 0 }), {});
  appointments.forEach((a) => {
    if (a.status in counts) counts[a.status] += 1;
  });
  const total = appointments.length || 1;

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Today's appointments</h3>
          <p className="text-xs text-ink-800/50">Status breakdown, live from the queue</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
          <ClipboardList size={16} />
        </span>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <>
          <div className="mb-4 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
            {Object.entries(counts).map(([key, count]) =>
              count > 0 ? (
                <span
                  key={key}
                  className={COLORS[key]}
                  style={{ width: `${(count / total) * 100}%` }}
                />
              ) : null
            )}
          </div>
          <ul className="grid grid-cols-2 gap-y-2 text-sm">
            {Object.entries(LABELS).map(([key, label]) => (
              <li key={key} className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${COLORS[key]}`} />
                <span className="text-ink-800/60">{label}</span>
                <span className="ml-auto font-semibold">{counts[key]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
