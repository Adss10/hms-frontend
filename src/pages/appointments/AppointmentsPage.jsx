import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { CalendarPlus, ChevronLeft, ChevronRight, Pencil, Stethoscope, Trash2, X } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import LoadingState from "../../components/ui/LoadingState.jsx";
import Modal from "../../components/ui/Modal.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select, TextArea } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  cancelAppointment,
  checkInAppointment,
  completeAppointment,
  confirmAppointment,
  deleteAppointment,
  getAppointment,
  listAppointments,
  markAppointmentNoShow,
  rescheduleAppointment,
  updateAppointment,
} from "../../lib/api/appointments.js";
import { createConsultation } from "../../lib/api/consultations.js";
import AppointmentFormModal, { PRIORITIES, TYPES, TYPE_LABELS } from "./AppointmentFormModal.jsx";

const PAGE_SIZE = 15;

// Matches ghm.hms.enums.AppointmentStatus exactly.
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

// Each transition is its own dedicated endpoint on the backend - see
// ALLOWED_TRANSITIONS in AppointmentServiceImpl. SCHEDULED can also go
// straight to CHECKED_IN, but "Confirm" is offered as the primary next
// step there since that's the more common front-desk flow.
const NEXT_ACTION = {
  SCHEDULED: { label: "Confirm", run: confirmAppointment, permission: "APPOINTMENT_CONFIRM" },
  CONFIRMED: { label: "Check in", run: checkInAppointment, permission: "APPOINTMENT_CHECK_IN" },
  CHECKED_IN: { label: "Complete", run: completeAppointment, permission: "APPOINTMENT_COMPLETE" },
};
const CANCELLABLE = new Set(["SCHEDULED", "CONFIRMED", "CHECKED_IN"]);
const NO_SHOWABLE = new Set(["SCHEDULED", "CONFIRMED"]);
// Matches the backend's own check in ConsultationServiceImpl.create — a
// consultation can only be started for a Checked-in or In-progress appointment.
const CONSULTATION_STARTABLE = new Set(["CHECKED_IN", "IN_PROGRESS"]);

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);
  const [actionError, setActionError] = useState(null);

  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [bookOpen, setBookOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleHour, setRescheduleHour] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [rescheduleError, setRescheduleError] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ appointmentType: "WALK_IN", priority: "NORMAL", reason: "", notes: "" });
  const [editError, setEditError] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const params = useMemo(() => {
    const p = { fromDate: date, toDate: date, page, size: PAGE_SIZE };
    if (status) p.status = status;
    return p;
  }, [date, status, page]);

  function load() {
    setLoading(true);
    setError(null);
    listAppointments(params)
      .then(setData)
      .catch(() => setError("Couldn't load appointments. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [params]);

  function shiftDate(days) {
    setPage(0);
    setDate((d) => dayjs(d).add(days, "day").format("YYYY-MM-DD"));
  }

  async function handleAdvance(appointment) {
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

  async function handleNoShow(appointment) {
    setActionError(null);
    try {
      await markAppointmentNoShow(appointment.id);
      load();
    } catch (err) {
      setActionError(err.response?.data?.statusMessage || err.response?.data?.message || "Couldn't update this appointment.");
    }
  }

  async function handleStartConsultation(appointment) {
    setActionError(null);
    try {
      const consultation = await createConsultation(appointment.id, {});
      navigate(`/consultations/${consultation.id}`);
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't start a consultation for this appointment.");
    }
  }

  function openCancel(appointment) {
    setCancelTarget(appointment);
    setCancelReason("");
    setCancelError(null);
  }

  async function handleCancel(e) {
    e.preventDefault();
    if (!cancelReason.trim()) {
      setCancelError("A cancellation reason is required.");
      return;
    }
    try {
      await cancelAppointment(cancelTarget.id, cancelReason.trim());
      setCancelTarget(null);
      load();
    } catch (err) {
      setCancelError(err.response?.data?.statusMessage || "Couldn't cancel this appointment.");
    }
  }

  function openReschedule(appointment) {
    setRescheduleTarget(appointment);
    setRescheduleDate(appointment.appointmentDate);
    setRescheduleHour(appointment.startTime?.slice(0, 5) ?? "");
    setRescheduleReason("");
    setRescheduleError(null);
  }

  async function handleReschedule(e) {
    e.preventDefault();
    if (dayjs(`${rescheduleDate}T${rescheduleHour}`).isBefore(dayjs())) {
      setRescheduleError("New time must be in the future.");
      return;
    }
    try {
      await rescheduleAppointment(rescheduleTarget.id, {
        appointmentDate: rescheduleDate,
        startTime: `${rescheduleHour}:00`,
        reason: rescheduleReason || undefined,
      });
      setRescheduleTarget(null);
      load();
    } catch (err) {
      setRescheduleError(err.response?.data?.statusMessage || "Couldn't reschedule this appointment.");
    }
  }

  // The row data on hand is only the lighter AppointmentSummaryDTO, which
  // doesn't carry reason/notes - fetch the full detail first so saving
  // doesn't silently blank them out.
  async function openEdit(appointment) {
    setEditTarget(appointment);
    setEditError(null);
    setEditLoading(true);
    try {
      const full = await getAppointment(appointment.id);
      setEditForm({
        appointmentType: full.appointmentType,
        priority: full.priority,
        reason: full.reason || "",
        notes: full.notes || "",
      });
    } catch {
      setEditError("Couldn't load this appointment's details.");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    try {
      await updateAppointment(editTarget.id, {
        appointmentType: editForm.appointmentType,
        priority: editForm.priority,
        reason: editForm.reason || undefined,
        notes: editForm.notes || undefined,
      });
      setEditTarget(null);
      load();
    } catch (err) {
      setEditError(err.response?.data?.statusMessage || "Couldn't save these changes.");
    }
  }

  async function handleDelete() {
    await deleteAppointment(deleteTarget.id);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Appointments</h1>
          <p className="text-sm text-ink-800/60">Book, reschedule and manage appointments.</p>
        </div>
        {can("APPOINTMENT_CREATE") ? (
          <button
            onClick={() => setBookOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <CalendarPlus size={16} /> Book appointment
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-ink-950/10 bg-surface px-2 py-1">
            <button onClick={() => shiftDate(-1)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted">
              <ChevronLeft size={16} />
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setPage(0);
                setDate(e.target.value);
              }}
              className="bg-transparent px-2 py-1 text-sm outline-none"
            />
            <button onClick={() => shiftDate(1)} className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted">
              <ChevronRight size={16} />
            </button>
          </div>
          <button
            onClick={() => {
              setPage(0);
              setDate(dayjs().format("YYYY-MM-DD"));
            }}
            className="rounded-lg px-3 py-2 text-sm font-medium text-ink-800/60 hover:bg-surface-muted"
          >
            Today
          </button>
          <Select
            value={status}
            onChange={(e) => {
              setPage(0);
              setStatus(e.target.value);
            }}
            className="ml-auto max-w-[10rem]"
          >
            <option value="">All statuses</option>
            {Object.keys(STATUS_TONE).map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </Select>
        </div>

        {actionError ? <p className="mb-3 text-sm text-accent-rose">{actionError}</p> : null}

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <LoadingState label="Loading appointments…" />
        ) : data.content.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No appointments on {dayjs(date).format("D MMM YYYY")}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Time</th>
                  <th className="py-2 pr-4 font-medium">Patient</th>
                  <th className="py-2 pr-4 font-medium">Doctor</th>
                  <th className="py-2 pr-4 font-medium">Department</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((a) => (
                  <tr key={a.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4 font-medium text-ink-950">
                      {dayjs(`${a.appointmentDate}T${a.startTime}`).format("h:mm A")}
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{a.patientName}</td>
                    <td className="py-3 pr-4 text-ink-800/70">Dr. {a.doctorName}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{a.departmentName}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{a.appointmentType?.replace("_", " ")}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={STATUS_TONE[a.status] ?? "muted"}>{a.status?.replace("_", " ")}</Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="flex justify-end gap-2">
                        {NEXT_ACTION[a.status] && can(NEXT_ACTION[a.status].permission) ? (
                          <button onClick={() => handleAdvance(a)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50">
                            {NEXT_ACTION[a.status].label}
                          </button>
                        ) : null}
                        {can("CONSULTATION_CREATE") && CONSULTATION_STARTABLE.has(a.status) ? (
                          <button
                            onClick={() => handleStartConsultation(a)}
                            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50"
                          >
                            <Stethoscope size={13} /> Start consultation
                          </button>
                        ) : null}
                        {can("APPOINTMENT_RESCHEDULE") && CANCELLABLE.has(a.status) ? (
                          <button onClick={() => openReschedule(a)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-800/60 hover:bg-surface-muted">
                            Reschedule
                          </button>
                        ) : null}
                        {can("APPOINTMENT_NO_SHOW") && NO_SHOWABLE.has(a.status) ? (
                          <button onClick={() => handleNoShow(a)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-800/60 hover:bg-surface-muted">
                            No-show
                          </button>
                        ) : null}
                        {can("APPOINTMENT_CANCEL") && CANCELLABLE.has(a.status) ? (
                          <button onClick={() => openCancel(a)} aria-label="Cancel appointment" className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose">
                            <X size={14} />
                          </button>
                        ) : null}
                        {can("APPOINTMENT_UPDATE") && a.status !== "CANCELLED" ? (
                          <button onClick={() => openEdit(a)} aria-label="Edit appointment" className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-surface-muted hover:text-ink-800">
                            <Pencil size={13} />
                          </button>
                        ) : null}
                        {can("APPOINTMENT_DELETE") && a.status === "SCHEDULED" ? (
                          <button onClick={() => setDeleteTarget(a)} aria-label="Delete appointment" className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose">
                            <Trash2 size={13} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && data.totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm text-ink-800/60">
            <span>
              Page {page + 1} of {data.totalPages} · {data.totalElements} appointments
            </span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Previous
              </button>
              <button onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))} disabled={page >= data.totalPages - 1} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <AppointmentFormModal open={bookOpen} onClose={() => setBookOpen(false)} defaultDate={date} onSaved={load} />

      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancel appointment?" width="max-w-sm">
        <form onSubmit={handleCancel} className="space-y-4">
          <p className="text-sm text-ink-800/70">
            {cancelTarget ? `${cancelTarget.patientName}'s appointment with Dr. ${cancelTarget.doctorName} will be cancelled.` : ""}
          </p>
          <TextArea
            rows={2}
            placeholder="Cancellation reason (required)"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          {cancelError ? <p className="text-sm text-accent-rose">{cancelError}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCancelTarget(null)} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
              Keep appointment
            </button>
            <button type="submit" className="rounded-lg bg-accent-rose px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              Cancel appointment
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Reschedule appointment" width="max-w-sm">
        <form onSubmit={handleReschedule} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <input
              type="date"
              min={dayjs().format("YYYY-MM-DD")}
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
            <input
              type="time"
              value={rescheduleHour}
              onChange={(e) => setRescheduleHour(e.target.value)}
              className="w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <TextArea rows={2} placeholder="Reason (optional)" value={rescheduleReason} onChange={(e) => setRescheduleReason(e.target.value)} />
          {rescheduleError ? <p className="text-sm text-accent-rose">{rescheduleError}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRescheduleTarget(null)} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
              Save new time
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title="Edit appointment" width="max-w-sm">
        {editLoading ? (
          <p className="py-4 text-center text-sm text-ink-800/40">Loading…</p>
        ) : (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Select value={editForm.appointmentType} onChange={(e) => setEditForm((f) => ({ ...f, appointmentType: e.target.value }))}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
              <Select value={editForm.priority} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </option>
                ))}
              </Select>
            </div>
            <TextArea rows={2} placeholder="Reason" value={editForm.reason} onChange={(e) => setEditForm((f) => ({ ...f, reason: e.target.value }))} />
            <TextArea rows={2} placeholder="Notes" value={editForm.notes} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} />
            {editError ? <p className="text-sm text-accent-rose">{editError}</p> : null}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditTarget(null)} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
                Save changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete this appointment?"
        description={deleteTarget ? `${deleteTarget.patientName}'s appointment with Dr. ${deleteTarget.doctorName} will be permanently deleted. This can't be undone.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
