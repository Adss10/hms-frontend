import dayjs from "dayjs";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import { CalendarDays } from "lucide-react";

const STATUS_STYLES = {
  SCHEDULED: "bg-brand-50 text-brand-700",
  CONFIRMED: "bg-brand-50 text-brand-700",
  CHECKED_IN: "bg-amber-50 text-amber-700",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-ink-950/5 text-ink-800/60",
  CANCELLED: "bg-accent-rose/10 text-accent-rose",
  NO_SHOW: "bg-accent-rose/10 text-accent-rose",
  RESCHEDULED: "bg-ink-950/5 text-ink-800/60",
};

export default function TodaysSchedule({ appointments, loading }) {
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Today's schedule</h3>
          <p className="text-xs text-ink-800/50">{dayjs().format("dddd, D MMMM")}</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
          <CalendarDays size={16} />
        </span>
      </div>

      {loading ? (
        <LoadingState />
      ) : appointments.length === 0 ? (
        <p className="text-sm text-ink-800/50">No appointments booked for today yet.</p>
      ) : (
        <ul className="space-y-3">
          {appointments.map((a) => (
            <li key={a.id} className="flex items-start gap-3 border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
              <span className="w-14 flex-shrink-0 text-xs font-semibold text-ink-800/60">
                {dayjs(`${a.appointmentDate}T${a.startTime}`).format("h:mm A")}
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium">{a.patientName}</p>
                <p className="text-xs text-ink-800/50">
                  {a.doctorName} · {a.departmentName ?? "General"}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-1 text-[11px] font-medium ${
                  STATUS_STYLES[a.status] ?? "bg-ink-950/5 text-ink-800/60"
                }`}
              >
                {a.status?.replace("_", " ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
