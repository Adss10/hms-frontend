import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { CalendarClock, CheckCircle2, Clock3, ListChecks } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import Badge from "../../components/ui/Badge.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getDoctorProfile, getDoctorStatistics } from "../../lib/api/doctors.js";
import { checkInAppointment, completeAppointment, confirmAppointment, getDoctorQueue } from "../../lib/api/appointments.js";

const STATUS_TONE = {
  SCHEDULED: "brand",
  CONFIRMED: "brand",
  CHECKED_IN: "amber",
  IN_PROGRESS: "amber",
  COMPLETED: "muted",
  CANCELLED: "rose",
  NO_SHOW: "coral",
};
const NEXT_ACTION = {
  SCHEDULED: { label: "Confirm", run: confirmAppointment, permission: "APPOINTMENT_CONFIRM" },
  CONFIRMED: { label: "Check in", run: checkInAppointment, permission: "APPOINTMENT_CHECK_IN" },
  CHECKED_IN: { label: "Complete", run: completeAppointment, permission: "APPOINTMENT_COMPLETE" },
};
const WAITING_STATUSES = new Set(["SCHEDULED", "CONFIRMED", "CHECKED_IN"]);

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    // GET /doctor/profile and /doctor/statistics with no id resolve to the
    // logged-in user's own Doctor record - that's how we get "our" doctorId
    // without a dedicated /doctor/me endpoint.
    Promise.all([getDoctorProfile(), getDoctorStatistics()])
      .then(([p, s]) => {
        setProfile(p);
        setStats(s);
        return getDoctorQueue(p.clinical.doctorId, dayjs().format("YYYY-MM-DD"));
      })
      .then(setQueue)
      .catch(() => setError("Couldn't load your dashboard. Confirm your account has a Doctor profile on this hospital."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function advance(appointment) {
    const action = NEXT_ACTION[appointment.status];
    if (!action) return;
    await action.run(appointment.id);
    load();
  }

  if (error) {
    return <div className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error}</div>;
  }

  const waiting = queue.filter((a) => WAITING_STATUSES.has(a.status));
  const completedToday = queue.filter((a) => a.status === "COMPLETED");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Good {dayjs().hour() < 12 ? "morning" : dayjs().hour() < 17 ? "afternoon" : "evening"}, Dr.{" "}
          {session?.lastName ?? profile?.personal?.fullName ?? ""} 👋
        </h1>
        <p className="text-sm text-ink-800/60">Here's your schedule for {dayjs().format("dddd, D MMMM")}.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={CalendarClock} label="Today's appointments" value={queue.length} tone="brand" loading={loading} />
        <StatCard icon={Clock3} label="Waiting" value={waiting.length} tone="white" loading={loading} />
        <StatCard icon={CheckCircle2} label="Completed" value={completedToday.length} tone="white" loading={loading} />
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Today's patients</h3>
            <p className="text-xs text-ink-800/50">In appointment order</p>
          </div>
          <button
            onClick={() => navigate("/queue")}
            className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-xs font-medium text-white hover:bg-brand-600"
          >
            <ListChecks size={14} /> Open queue
          </button>
        </div>

        {loading ? (
          <LoadingState />
        ) : queue.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No appointments scheduled for you today.</p>
        ) : (
          <ol className="space-y-2">
            {queue.map((a, idx) => (
              <li
                key={a.id}
                className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 ${
                  a.status === "CHECKED_IN" ? "border-accent-amber/40 bg-accent-amber/5" : "border-ink-950/5"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-semibold text-ink-800/60">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink-950">{a.patientName}</p>
                    <p className="text-xs text-ink-800/50">
                      {dayjs(`${a.appointmentDate}T${a.startTime}`).format("h:mm A")} · {a.appointmentType?.replace("_", " ")}
                    </p>
                  </div>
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
          </ol>
        )}
      </Card>
    </div>
  );
}