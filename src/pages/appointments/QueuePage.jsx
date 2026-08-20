import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { listDoctors } from "../../lib/api/doctors.js";
import { checkInAppointment, completeAppointment, confirmAppointment, getDoctorQueue, markAppointmentNoShow } from "../../lib/api/appointments.js";

// Matches ghm.hms.enums.AppointmentStatus.
const STATUS_TONE = {
  SCHEDULED: "brand",
  CONFIRMED: "brand",
  CHECKED_IN: "amber",
  IN_PROGRESS: "amber",
  COMPLETED: "muted",
  CANCELLED: "rose",
  NO_SHOW: "coral",
  RESCHEDULED: "muted",
};
const NEXT_ACTION = {
  SCHEDULED: { label: "Confirm", run: confirmAppointment, permission: "APPOINTMENT_CONFIRM" },
  CONFIRMED: { label: "Check in", run: checkInAppointment, permission: "APPOINTMENT_CHECK_IN" },
  CHECKED_IN: { label: "Complete", run: completeAppointment, permission: "APPOINTMENT_COMPLETE" },
};
const WAITING_STATUSES = new Set(["SCHEDULED", "CONFIRMED", "CHECKED_IN"]);

// NOTE: this reads /appointment/queue (a doctor's day, still tracked purely
// via Appointment.status). There's now a dedicated Queue module on the
// backend (check-in tokens, call/recall/skip, wait-time tracking) that this
// page doesn't use yet - it's the natural next step for a proper live
// waiting-room view, this is just the appointment-status-based version.
export default function QueuePage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    listDoctors({ size: 200 })
      .then((page) => {
        const list = page.content ?? [];
        setDoctors(list);
        if (list.length > 0) setDoctorId(String(list[0].id));
      })
      .catch(() => setDoctors([]));
  }, []);

  function load() {
    if (!doctorId) return;
    setLoading(true);
    setError(null);
    getDoctorQueue(doctorId, date)
      .then(setQueue)
      .catch(() => setError("Couldn't load the queue for this doctor and date."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [doctorId, date]);

  async function advance(appointment) {
    const action = NEXT_ACTION[appointment.status];
    if (!action) return;
    setActionError(null);
    try {
      await action.run(appointment.id);
      load();
    } catch (err) {
      setActionError(err.response?.data?.statusMessage || err.response?.data?.message || "Couldn't update this appointment.");
    }
  }

  async function markNoShow(appointment) {
    setActionError(null);
    try {
      await markAppointmentNoShow(appointment.id);
      load();
    } catch (err) {
      setActionError(err.response?.data?.statusMessage || err.response?.data?.message || "Couldn't update this appointment.");
    }
  }

  const waiting = queue.filter((a) => WAITING_STATUSES.has(a.status));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Queue</h1>
        <p className="text-sm text-ink-800/60">Live check-in and consultation queue for a doctor's day.</p>
      </div>

      <Card>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="max-w-xs">
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                Dr. {d.fullName} · {d.departmentName}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-1 rounded-lg border border-ink-950/10 bg-surface px-2 py-1">
            <button onClick={() => setDate((d) => dayjs(d).subtract(1, "day").format("YYYY-MM-DD"))} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted">
              <ChevronLeft size={16} />
            </button>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-transparent px-2 py-1 text-sm outline-none" />
            <button onClick={() => setDate((d) => dayjs(d).add(1, "day").format("YYYY-MM-DD"))} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted">
              <ChevronRight size={16} />
            </button>
          </div>
          {waiting.length > 0 ? <Badge tone="brand">{waiting.length} waiting</Badge> : null}
        </div>

        {actionError ? <p className="mb-3 text-sm text-accent-rose">{actionError}</p> : null}

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading queue…</p>
        ) : queue.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No appointments for this doctor on {dayjs(date).format("D MMM YYYY")}.</p>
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
                  {can("APPOINTMENT_NO_SHOW") && a.status === "SCHEDULED" ? (
                    <button onClick={() => markNoShow(a)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-ink-800/50 hover:bg-surface-muted">
                      No-show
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
