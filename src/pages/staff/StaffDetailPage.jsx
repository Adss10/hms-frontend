import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { Award, ArrowLeft, Briefcase, Building2, CalendarClock, CalendarDays, Pencil, Phone, Stethoscope } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import DocumentsSection from "../../components/ui/DocumentsSection.jsx";
import SubResourceSection from "../../components/ui/SubResourceSection.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getStaffProfile,
  staffAvailability,
  staffDocuments,
  staffExperience,
  staffQualifications,
  staffSchedule,
  staffSpecializations,
} from "../../lib/api/staff.js";
import { getOtherHospitalSchedule } from "../../lib/api/schedule.js";
import StaffFormModal from "./StaffFormModal.jsx";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SHIFT_TYPES = ["Morning", "Evening", "Night", "OnCall"];
const SHIFT_STATUS_TONE = { PENDING: "amber", ACCEPTED: "brand", DECLINED: "muted" };

// The shift form collects one date plus two plain "HH:mm" times (see the
// SubResourceSection fields below) - StaffScheduleRequestDTO wants
// startTime/endTime as full LocalDateTime strings, so this recombines them
// right before the request. SubResourceSection calls `api.create`/`update`
// directly with the raw form payload, with no transform step of its own.
function combineShiftDateTime({ shiftDate, startTime, endTime, ...rest }) {
  return { ...rest, shiftDate, startTime: `${shiftDate}T${startTime}:00`, endTime: `${shiftDate}T${endTime}:00` };
}
const scheduleApi = {
  list: staffSchedule.list,
  create: (staffId, payload) => staffSchedule.create(staffId, combineShiftDateTime(payload)),
  update: (staffId, id, payload) => staffSchedule.update(staffId, id, combineShiftDateTime(payload)),
  remove: staffSchedule.remove,
};
const timeFromRecord = (key) => (record) => record[key]?.slice(11, 16);

export default function StaffDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  // Not part of the bundled profile response (unlike qualifications/
  // availability/etc.) - StaffScheduleController is its own endpoint family,
  // fetched separately here.
  const [schedule, setSchedule] = useState([]);
  const [otherHospitalSchedules, setOtherHospitalSchedules] = useState([]);
  const canViewSchedule = can("SCHEDULE_READ");

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getStaffProfile(id)
      .then(setProfile)
      .catch(() => setError("Couldn't load this staff member's profile."))
      .finally(() => setLoading(false));
  }, [id]);

  const loadSchedule = useCallback(() => {
    if (!canViewSchedule) return;
    staffSchedule.list(id).then(setSchedule).catch(() => setSchedule([]));
    getOtherHospitalSchedule(id).then(setOtherHospitalSchedules).catch(() => setOtherHospitalSchedules([]));
  }, [id, canViewSchedule]);

  useEffect(load, [load]);
  useEffect(loadSchedule, [loadSchedule]);

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading staff member…</p>;

  if (error || !profile) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/staff")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to staff
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Staff member not found."}</p>
      </div>
    );
  }

  const { staff, qualifications, specializations, experience, availability, documents } = profile;

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/staff")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to staff
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-lg font-semibold text-ink-800/70">
              {staff.firstName?.[0]}
              {staff.lastName?.[0]}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold">
                  {staff.firstName} {staff.lastName}
                </h1>
                <Badge tone={staff.isActive ? "brand" : "muted"}>{staff.isActive ? "Active" : "Inactive"}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-ink-800/60">
                {staff.designationName} · {staff.departmentName}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-800/70">
                {staff.contactNo ? (
                  <span className="flex items-center gap-1.5">
                    <Phone size={13} /> {staff.contactNo}
                  </span>
                ) : null}
                <span>{staff.userEmail}</span>
                {staff.joinDate ? <span>Joined {dayjs(staff.joinDate).format("D MMM YYYY")}</span> : null}
              </div>
            </div>
          </div>
          {can("STAFF_UPDATE") ? (
            <button onClick={() => setEditOpen(true)} className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted">
              <Pencil size={14} /> Edit
            </button>
          ) : null}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SubResourceSection
          title="Qualifications"
          icon={Award}
          emptyLabel="No qualifications recorded."
          items={qualifications}
          entityId={id}
          canEdit={can("STAFF_UPDATE")}
          api={staffQualifications}
          onChange={load}
          fields={[
            { name: "qualificationName", label: "Qualification", required: true },
            { name: "institution", label: "Institution" },
            { name: "yearCompleted", label: "Year completed", type: "number" },
            { name: "certificateNumber", label: "Certificate number" },
            { name: "notes", label: "Notes", type: "textarea" },
          ]}
          renderItem={(q) => ({
            primary: q.qualificationName,
            secondary: [q.institution, q.yearCompleted].filter(Boolean).join(" · "),
          })}
        />

        <SubResourceSection
          title="Specializations"
          icon={Stethoscope}
          emptyLabel="No specializations recorded."
          items={specializations}
          entityId={id}
          canEdit={can("STAFF_UPDATE")}
          api={staffSpecializations}
          onChange={load}
          fields={[
            { name: "specializationName", label: "Specialization", required: true },
            { name: "boardCertified", label: "Board certified", type: "checkbox" },
            { name: "certifiedYear", label: "Certified year", type: "number" },
            { name: "isPrimary", label: "Primary specialization", type: "checkbox" },
            { name: "notes", label: "Notes", type: "textarea" },
          ]}
          renderItem={(s) => ({
            primary: `${s.specializationName}${s.isPrimary ? " · Primary" : ""}`,
            secondary: s.boardCertified ? `Board certified${s.certifiedYear ? ` (${s.certifiedYear})` : ""}` : null,
          })}
        />

        <SubResourceSection
          title="Experience"
          icon={Briefcase}
          emptyLabel="No prior experience recorded."
          items={experience}
          entityId={id}
          canEdit={can("STAFF_UPDATE")}
          api={staffExperience}
          onChange={load}
          fields={[
            { name: "organizationName", label: "Organization", required: true },
            { name: "roleTitle", label: "Role" },
            { name: "startDate", label: "Start date", type: "date", required: true },
            { name: "endDate", label: "End date", type: "date" },
            { name: "description", label: "Description", type: "textarea" },
          ]}
          renderItem={(e) => ({
            primary: `${e.organizationName}${e.roleTitle ? ` · ${e.roleTitle}` : ""}`,
            secondary: `${dayjs(e.startDate).format("MMM YYYY")} – ${e.endDate ? dayjs(e.endDate).format("MMM YYYY") : "Present"}`,
          })}
        />

        <SubResourceSection
          title="Weekly Availability"
          icon={CalendarClock}
          emptyLabel="No availability configured."
          items={availability}
          entityId={id}
          canEdit={can("STAFF_UPDATE")}
          api={staffAvailability}
          onChange={load}
          fields={[
            { name: "dayOfWeek", label: "Day", type: "select", required: true, options: DAYS },
            { name: "startTime", label: "Start time", type: "time", required: true },
            { name: "endTime", label: "End time", type: "time", required: true },
            { name: "isActive", label: "Active", type: "checkbox", defaultValue: true },
            { name: "notes", label: "Notes" },
          ]}
          renderItem={(a) => ({
            primary: `${a.dayOfWeek} · ${a.startTime}–${a.endTime}`,
            secondary: a.notes,
            extra: !a.isActive ? <Badge tone="muted">Inactive</Badge> : null,
          })}
        />

        {canViewSchedule ? (
          <SubResourceSection
            title="Shift Schedule"
            icon={CalendarDays}
            emptyLabel="No shifts scheduled. Appointments can't be booked with this staff member until at least one shift is added."
            items={schedule}
            entityId={id}
            canEdit={can("SCHEDULE_CREATE")}
            api={scheduleApi}
            onChange={loadSchedule}
            fields={[
              { name: "shiftDate", label: "Shift date", type: "date", required: true },
              { name: "shiftType", label: "Shift type", type: "select", required: true, options: SHIFT_TYPES },
              { name: "startTime", label: "Start time", type: "time", required: true, fromRecord: timeFromRecord("startTime") },
              { name: "endTime", label: "End time", type: "time", required: true, fromRecord: timeFromRecord("endTime") },
            ]}
            renderItem={(s) => ({
              primary: `${s.shiftType} · ${dayjs(s.shiftDate).format("D MMM YYYY")}`,
              secondary: `${dayjs(s.startTime).format("h:mm A")} – ${dayjs(s.endTime).format("h:mm A")}`,
              extra: (
                <Badge tone={SHIFT_STATUS_TONE[s.status] ?? "muted"}>
                  {s.status === "PENDING" ? "Pending" : s.status === "DECLINED" ? "Declined" : "Accepted"}
                </Badge>
              ),
            })}
          />
        ) : null}

        {canViewSchedule && otherHospitalSchedules.length > 0 ? (
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <Building2 size={16} />
              </span>
              <h3 className="font-semibold">Also works at</h3>
            </div>
            <div className="space-y-4">
              {otherHospitalSchedules.map((h, i) => (
                <div key={i} className="rounded-lg border border-ink-950/10 p-3">
                  <p className="text-sm font-medium text-ink-950">{h.hospitalName}</p>
                  <p className="mb-2 text-xs text-ink-800/50">
                    {h.departmentName}
                    {h.designationName ? ` · ${h.designationName}` : ""}
                  </p>
                  {h.shifts.length === 0 ? (
                    <p className="text-xs text-ink-800/40">No shifts scheduled there.</p>
                  ) : (
                    <ul className="space-y-1">
                      {h.shifts.map((s, j) => (
                        <li key={j} className="flex items-center gap-2 text-xs text-ink-800/70">
                          <span>
                            {s.shiftType} · {dayjs(s.shiftDate).format("D MMM YYYY")} · {dayjs(s.startTime).format("h:mm A")}–
                            {dayjs(s.endTime).format("h:mm A")}
                          </span>
                          <Badge tone={SHIFT_STATUS_TONE[s.status] ?? "muted"}>
                            {s.status === "PENDING" ? "Pending" : s.status === "DECLINED" ? "Declined" : "Accepted"}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        <DocumentsSection documents={documents} entityId={id} documentsApi={staffDocuments} canEdit={can("STAFF_UPDATE")} onChange={load} />
      </div>

      <StaffFormModal open={editOpen} onClose={() => setEditOpen(false)} staff={staff} onSaved={load} />
    </div>
  );
}
