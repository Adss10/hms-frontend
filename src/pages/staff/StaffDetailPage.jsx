import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { Award, ArrowLeft, Briefcase, CalendarClock, Pencil, Phone, Stethoscope } from "lucide-react";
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
  staffSpecializations,
} from "../../lib/api/staff.js";
import StaffFormModal from "./StaffFormModal.jsx";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function StaffDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getStaffProfile(id)
      .then(setProfile)
      .catch(() => setError("Couldn't load this staff member's profile."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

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

        <DocumentsSection documents={documents} entityId={id} documentsApi={staffDocuments} canEdit={can("STAFF_UPDATE")} onChange={load} />
      </div>

      <StaffFormModal open={editOpen} onClose={() => setEditOpen(false)} staff={staff} onSaved={load} />
    </div>
  );
}
