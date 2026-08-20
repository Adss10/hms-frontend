import { useEffect, useState } from "react";
import dayjs from "dayjs";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextArea } from "../../components/ui/Field.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { bookAppointment, getDoctorAvailability } from "../../lib/api/appointments.js";
import { listPatients } from "../../lib/api/patients.js";
import { listDoctors } from "../../lib/api/doctors.js";
import { listDepartments } from "../../lib/api/departments.js";

// Must match ghm.hms.enums.AppointmentType exactly - the backend rejects
// anything else at JSON-deserialization time (400, before validation even runs).
export const TYPES = ["NEW_PATIENT", "FOLLOW_UP", "EMERGENCY", "WALK_IN", "ONLINE"];
export const TYPE_LABELS = {
  NEW_PATIENT: "New patient",
  FOLLOW_UP: "Follow-up",
  EMERGENCY: "Emergency",
  WALK_IN: "Walk-in",
  ONLINE: "Online",
};
export const PRIORITIES = ["NORMAL", "URGENT", "EMERGENCY"];

const EMPTY_FORM = {
  patientId: null,
  patientLabel: "",
  doctorId: null, // Doctor's own id (DoctorSummaryDTO.id) - NOT staffId.
  doctorLabel: "",
  departmentId: null,
  appointmentDate: "",
  startTime: "",
  appointmentType: "WALK_IN",
  priority: "NORMAL",
  reason: "",
  notes: "",
};

export default function AppointmentFormModal({ open, onClose, defaultDate, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [useCustomTime, setUseCustomTime] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function reset() {
    setForm({ ...EMPTY_FORM, appointmentDate: defaultDate || dayjs().format("YYYY-MM-DD") });
    setError(null);
    setSlots([]);
    setUseCustomTime(false);
  }

  useEffect(() => {
    if (open) {
      reset();
      listDepartments()
        .then((list) => setDepartments(list ?? []))
        .catch(() => setDepartments([]));
    }
  }, [open, defaultDate]);

  // Booking flow step 5/6 on the backend (AppointmentController.availability)
  // - real bookable slots for this doctor+date, derived from their
  // staff_schedule shifts minus consultationDuration minus existing
  // bookings. Re-fetches whenever either changes; any previously selected
  // time is stale once the doctor or date changes, so it's cleared too.
  useEffect(() => {
    if (!open || !form.doctorId || !form.appointmentDate) {
      setSlots([]);
      return;
    }
    set("startTime", "");
    setUseCustomTime(false);
    setSlotsLoading(true);
    getDoctorAvailability(form.doctorId, form.appointmentDate)
      .then((res) => setSlots(res?.availableSlots ?? []))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, form.doctorId, form.appointmentDate]);

  async function searchPatients(query) {
    const page = await listPatients({ firstName: query, size: 8 });
    return page.content ?? [];
  }

  async function searchDoctors(query) {
    const page = await listDoctors({ name: query, size: 8 });
    return page.content ?? [];
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.patientId) return setError("Pick a patient.");
    if (!form.doctorId) return setError("Pick a doctor.");
    if (!form.departmentId) return setError("Pick a department.");
    if (!form.appointmentDate || !form.startTime) return setError("Pick a date and time.");

    const combined = `${form.appointmentDate}T${form.startTime}:00`;
    if (dayjs(combined).isBefore(dayjs())) return setError("Appointment time must be in the future.");

    setSubmitting(true);
    try {
      const saved = await bookAppointment({
        patientId: form.patientId,
        doctorId: form.doctorId,
        departmentId: form.departmentId,
        appointmentDate: form.appointmentDate,
        startTime: `${form.startTime}:00`,
        appointmentType: form.appointmentType,
        priority: form.priority,
        reason: form.reason || undefined,
        notes: form.notes || undefined,
      });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err.response?.data?.statusMessage || err.response?.data?.message || "Couldn't book this appointment. It may conflict with another slot.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Book appointment" width="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Patient" required>
          <EntityPicker
            selectedLabel={form.patientLabel}
            onClear={() => {
              set("patientId", null);
              set("patientLabel", "");
            }}
            onSearch={searchPatients}
            onSelect={(p) => {
              set("patientId", p.id);
              set("patientLabel", `${p.firstName} ${p.lastName} · ${p.mrn}`);
            }}
            renderOption={(p) => `${p.firstName} ${p.lastName} · ${p.mrn}`}
            placeholder="Search patients by first name…"
          />
        </Field>

        <Field label="Doctor" required>
          <EntityPicker
            selectedLabel={form.doctorLabel}
            onClear={() => {
              set("doctorId", null);
              set("doctorLabel", "");
              set("departmentId", null);
            }}
            onSearch={searchDoctors}
            onSelect={(d) => {
              // d.id is the Doctor's own id - what /appointment expects.
              // d.staffId is a different id (the underlying Staff row) and
              // must NOT be sent here.
              set("doctorId", d.id);
              set("doctorLabel", `Dr. ${d.fullName} · ${d.departmentName}`);
              // DoctorSummaryDTO only exposes departmentName, not an id, so
              // this is a best-effort match against the loaded department
              // list - the Department field below is still a real,
              // editable dropdown, not a hidden auto-fill.
              const match = departments.find((dep) => dep.departmentName === d.departmentName);
              set("departmentId", match ? match.id : null);
            }}
            renderOption={(d) => `Dr. ${d.fullName} · ${d.departmentName}`}
            placeholder="Search doctors by name…"
          />
        </Field>

        <Field label="Department" required>
          <Select value={form.departmentId ?? ""} onChange={(e) => set("departmentId", e.target.value ? Number(e.target.value) : null)}>
            <option value="">Select a department…</option>
            {departments.map((dep) => (
              <option key={dep.id} value={dep.id}>
                {dep.departmentName}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Date" required>
            <input
              type="date"
              min={dayjs().format("YYYY-MM-DD")}
              value={form.appointmentDate}
              onChange={(e) => set("appointmentDate", e.target.value)}
              className="w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </Field>
          <Field label="Time" required>
            {form.doctorId && form.appointmentDate && !useCustomTime ? (
              slotsLoading ? (
                <p className="py-2 text-sm text-ink-800/50">Loading available slots…</p>
              ) : slots.length > 0 ? (
                <Select value={form.startTime} onChange={(e) => set("startTime", e.target.value)}>
                  <option value="">Select a slot…</option>
                  {slots.map((s) => (
                    <option key={s.startTime} value={s.startTime.slice(0, 5)}>
                      {dayjs(`2000-01-01T${s.startTime}`).format("h:mm A")} – {dayjs(`2000-01-01T${s.endTime}`).format("h:mm A")}
                    </option>
                  ))}
                </Select>
              ) : (
                <p className="py-2 text-sm text-ink-800/50">No open slots for this doctor on this date.</p>
              )
            ) : (
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => set("startTime", e.target.value)}
                className="w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              />
            )}
            {form.doctorId && form.appointmentDate ? (
              <button
                type="button"
                onClick={() => {
                  setUseCustomTime((v) => !v);
                  set("startTime", "");
                }}
                className="mt-1 text-xs font-medium text-brand-600 hover:underline"
              >
                {useCustomTime ? "Pick from available slots instead" : "Enter a custom time instead"}
              </button>
            ) : null}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Type" required>
            <Select value={form.appointmentType} onChange={(e) => set("appointmentType", e.target.value)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0) + p.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Reason">
          <TextArea rows={2} value={form.reason} onChange={(e) => set("reason", e.target.value)} />
        </Field>

        <Field label="Notes">
          <TextArea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>

        {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {submitting ? "Booking…" : "Book appointment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
