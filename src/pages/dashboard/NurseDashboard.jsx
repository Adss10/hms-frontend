import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Activity, ClipboardList, ListChecks, Users } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { checkInAppointment, completeAppointment, confirmAppointment, listAppointmentsForDate } from "../../lib/api/appointments.js";

const STATUS_TONE = {
  SCHEDULED: "brand",
  CONFIRMED: "brand",
  CHECKED_IN: "amber",
  IN_PROGRESS: "amber",
  COMPLETED: "muted",
  CANCELLED: "rose",
  NO_SHOW: "coral",
};
// Same dedicated-endpoint pattern as the other appointment views - buttons
// only render if `can()` says the logged-in nurse actually holds that
// specific permission, so this doesn't assume nurses can advance statuses.
const NEXT_ACTION = {
  SCHEDULED: { label: "Confirm", run: confirmAppointment, permission: "APPOINTMENT_CONFIRM" },
  CONFIRMED: { label: "Check in", run: checkInAppointment, permission: "APPOINTMENT_CHECK_IN" },
  CHECKED_IN: { label: "Complete", run: completeAppointment, permission: "APPOINTMENT_COMPLETE" },
};
const WAITING_STATUSES = new Set(["SCHEDULED", "CONFIRMED"]);
const IN_CARE_STATUSES = new Set(["CHECKED_IN", "IN_PROGRESS"]);

// NOTE: there's no nursing-specific backend module (vitals, care tasks,
// ward assignments don't exist yet) - this is the hospital-wide today's
// queue, the same real appointment data every other dashboard uses, not
// invented nursing metrics.
export default function NurseDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    listAppointmentsForDate(dayjs().format("YYYY-MM-DD"), 200)
      .then((page) => setAppointments(page.content ?? []))
      .catch(() => setError("Couldn't load today's appointments."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function advance(appointment) {
    const action = NEXT_ACTION[appointment.status];
    if (!action) return;
    await action.run(appointment.id);
    load();
  }

  const waiting = appointments.filter((a) => WAITING_STATUSES.has(a.status));
  const inCare = appointments.filter((a) => IN_CARE_STATUSES.has(a.status));
  const completed = appointments.filter((a) => a.status === "COMPLETED");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">Hospital-wide patient flow for {dayjs().format("dddd, D MMMM")}.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Today's appointments" value={appointments.length} tone="brand" loading={loading} />
        <StatCard icon={ClipboardList} label="Waiting" value={waiting.length} tone="white" loading={loading} />
        <StatCard icon={Activity} label="In care" value={inCare.length} tone="white" loading={loading} />
        <StatCard icon={ListChecks} label="Completed" value={completed.length} tone="white" loading={loading} />
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Today's patients</h3>
            <p className="text-xs text-ink-800/50">Across all doctors</p>
          </div>
          <button onClick={() => navigate("/queue")} className="text-xs font-medium text-brand-700 hover:underline">
            Open queue
          </button>
        </div>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <LoadingState />
        ) : appointments.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">Nothing booked for today yet.</p>
        ) : (
          <ul className="divide-y divide-ink-950/5">
            {appointments.slice(0, 10).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-ink-950">{a.patientName}</p>
                  <p className="text-xs text-ink-800/50">
                    {dayjs(`${a.appointmentDate}T${a.startTime}`).format("h:mm A")} · Dr. {a.doctorName} · {a.departmentName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={STATUS_TONE[a.status] ?? "muted"}>{a.status?.replace("_", " ")}</Badge>
                  {NEXT_ACTION[a.status] && can(NEXT_ACTION[a.status].permission) ? (
                    <button onClick={() => advance(a)} className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600">
                      {NEXT_ACTION[a.status].label}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
