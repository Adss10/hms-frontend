import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Mail, Pencil, Phone } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import DocumentsSection from "../../components/ui/DocumentsSection.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { doctorDocuments, doctorNotes, getDoctor, getDoctorProfile, getDoctorStatistics } from "../../lib/api/doctors.js";
import DoctorFormModal from "./DoctorFormModal.jsx";
import DoctorNotesSection from "./DoctorNotesSection.jsx";

const AVAILABILITY_TONE = { AVAILABLE: "brand", BUSY: "amber", ON_LEAVE: "muted", OFF_DUTY: "rose" };

export default function DoctorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState(null);
  const [notes, setNotes] = useState([]);
  const [documents, setDocuments] = useState([]);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([getDoctorProfile(id), getDoctorStatistics(id).catch(() => null), doctorDocuments.list(id).catch(() => [])])
      .then(([p, s, docs]) => {
        setProfile(p);
        setStats(s);
        setDocuments(docs);
      })
      .catch(() => setError("Couldn't load this doctor's profile."))
      .finally(() => setLoading(false));
  }, [id]);

  const loadNotes = useCallback(() => {
    doctorNotes.list(id).then(setNotes).catch(() => setNotes([]));
  }, [id]);

  async function openEdit() {
    const full = await getDoctor(id);
    setEditDoctor(full);
    setEditOpen(true);
  }

  useEffect(() => {
    load();
    loadNotes();
  }, [load, loadNotes]);

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading doctor…</p>;

  if (error || !profile) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/doctors")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to doctors
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Doctor not found."}</p>
      </div>
    );
  }

  const { personal, employment, clinical } = profile;

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/doctors")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to doctors
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-lg font-semibold text-ink-800/70">
              {personal.fullName?.[0]}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold">Dr. {personal.fullName}</h1>
                <Badge tone={AVAILABILITY_TONE[clinical.availabilityStatus] ?? "muted"}>
                  {clinical.availabilityStatus?.replace("_", " ")}
                </Badge>
              </div>
              <p className="mt-0.5 text-sm text-ink-800/60">
                {clinical.specializationName || "General"} · {employment.departmentName} · {employment.designationName}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-800/70">
                {personal.phone ? (
                  <span className="flex items-center gap-1.5">
                    <Phone size={13} /> {personal.phone}
                  </span>
                ) : null}
                {personal.email ? (
                  <span className="flex items-center gap-1.5">
                    <Mail size={13} /> {personal.email}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          {can("DOCTOR_UPDATE") ? (
            <button onClick={openEdit} className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted">
              <Pencil size={14} /> Edit
            </button>
          ) : null}
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink-950/5 pt-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Reg. number</dt>
            <dd className="mt-0.5 text-sm font-medium">{clinical.medicalRegistrationNumber}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Consultation fee</dt>
            <dd className="mt-0.5 text-sm font-medium">{clinical.consultationFee}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Duration</dt>
            <dd className="mt-0.5 text-sm font-medium">{clinical.consultationDuration} min</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-800/40">Experience</dt>
            <dd className="mt-0.5 text-sm font-medium">{clinical.experienceYears ?? "—"} yrs</dd>
          </div>
        </dl>
        {clinical.biography ? <p className="mt-4 text-sm text-ink-800/70">{clinical.biography}</p> : null}
      </Card>

      {stats ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["Total patients", stats.totalPatients],
            ["Today's patients", stats.todaysPatients],
            ["Total appointments", stats.totalAppointments],
            ["Completed", stats.completedConsultations],
          ].map(([label, value]) => (
            <Card key={label}>
              <p className="text-xs uppercase tracking-wide text-ink-800/40">{label}</p>
              <p className="mt-1 text-2xl font-bold">{value}</p>
            </Card>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DoctorNotesSection notes={notes} doctorId={id} canEdit={can("DOCTOR_NOTE_MANAGE")} onChange={loadNotes} />
        <DocumentsSection
          documents={documents}
          entityId={id}
          documentsApi={doctorDocuments}
          canEdit={can("DOCTOR_DOCUMENT_UPLOAD") || can("DOCTOR_DOCUMENT_DELETE")}
          onChange={load}
        />
      </div>

      <DoctorFormModal open={editOpen} onClose={() => setEditOpen(false)} doctor={editDoctor} onSaved={load} />
    </div>
  );
}
