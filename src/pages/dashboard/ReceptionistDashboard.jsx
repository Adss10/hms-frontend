import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { CalendarPlus, ClipboardList, ListChecks, UserPlus } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { listAppointmentsForDate } from "../../lib/api/appointments.js";
import AppointmentFormModal from "../appointments/AppointmentFormModal.jsx";
import PatientFormModal from "../patients/PatientFormModal.jsx";

const CHECKED_IN_STATUSES = new Set(["CHECKED_IN", "IN_PROGRESS"]);
const WAITING_STATUSES = new Set(["SCHEDULED", "CONFIRMED"]);

export default function ReceptionistDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);

  function load() {
    setLoading(true);
    setError(null);
    listAppointmentsForDate(dayjs().format("YYYY-MM-DD"), 200)
      .then((page) => setAppointments(page.content ?? []))
      .catch(() => setError("Couldn't load today's appointments."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const checkedIn = appointments.filter((a) => CHECKED_IN_STATUSES.has(a.status));
  const waiting = appointments.filter((a) => WAITING_STATUSES.has(a.status));
  const completed = appointments.filter((a) => a.status === "COMPLETED");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">Front desk overview for {dayjs().format("dddd, D MMMM")}.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarPlus} label="Today's appointments" value={appointments.length} tone="brand" loading={loading} />
        <StatCard icon={ListChecks} label="Checked in" value={checkedIn.length} tone="white" loading={loading} />
        <StatCard icon={ClipboardList} label="Waiting" value={waiting.length} tone="white" loading={loading} />
        <StatCard icon={UserPlus} label="Completed" value={completed.length} tone="white" loading={loading} />
      </div>

      <Card>
        <h3 className="mb-4 font-semibold">Quick actions</h3>
        <div className="flex flex-wrap gap-3">
          {can("APPOINTMENT_CREATE") ? (
            <button
              onClick={() => setBookOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
            >
              <CalendarPlus size={16} /> Book appointment
            </button>
          ) : null}
          {can("PATIENT_CREATE") ? (
            <button
              onClick={() => setRegisterOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-ink-950/10 px-4 py-2.5 text-sm font-medium text-ink-800 hover:bg-surface-muted"
            >
              <UserPlus size={16} /> Register patient
            </button>
          ) : null}
          <button
            onClick={() => navigate("/queue")}
            className="flex items-center gap-2 rounded-lg border border-ink-950/10 px-4 py-2.5 text-sm font-medium text-ink-800 hover:bg-surface-muted"
          >
            <ListChecks size={16} /> View queue
          </button>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold">Today's appointments</h3>
          <button onClick={() => navigate("/appointments")} className="text-xs font-medium text-brand-700 hover:underline">
            View all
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
            {appointments.slice(0, 8).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-ink-950">{a.patientName}</p>
                  <p className="text-xs text-ink-800/50">
                    {dayjs(`${a.appointmentDate}T${a.startTime}`).format("h:mm A")} · Dr. {a.doctorName}
                  </p>
                </div>
                <span className="text-xs font-medium text-ink-800/50">{a.status?.replace("_", " ")}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <AppointmentFormModal open={bookOpen} onClose={() => setBookOpen(false)} defaultDate={dayjs().format("YYYY-MM-DD")} onSaved={load} />
      <PatientFormModal open={registerOpen} onClose={() => setRegisterOpen(false)} patient={null} onSaved={() => setRegisterOpen(false)} />
    </div>
  );
}
