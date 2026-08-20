import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import {
  AlertTriangle,
  ArrowLeft,
  FileText,
  HeartPulse,
  MessageSquare,
  Pencil,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Syringe,
  Users,
} from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getPatientProfile,
  patientAllergies,
  patientConsentForms,
  patientDocuments,
  patientEmergencyCases,
  patientEmergencyContacts,
  patientFamilyHistory,
  patientFeedback,
  patientMedicalHistory,
  patientVaccinations,
} from "../../lib/api/patients.js";
import PatientFormModal from "./PatientFormModal.jsx";
import SubResourceSection from "../../components/ui/SubResourceSection.jsx";
import DocumentsSection from "../../components/ui/DocumentsSection.jsx";

const SEVERITY_TONE = { Mild: "brand", Moderate: "amber", Severe: "coral", LifeThreatening: "rose", Unknown: "muted" };
const STATUS_TONE = { Active: "brand", Chronic: "amber", Resolved: "muted", Inactive: "muted", Unknown: "muted" };
const TRIAGE_TONE = { Critical: "rose", Urgent: "amber", Stable: "brand" };
const OUTCOME_TONE = { Admitted: "brand", Discharged: "muted", Referred: "amber", Deceased: "rose" };

export default function PatientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  // Not part of the /profile response (added after it was last touched) -
  // loaded separately, same as ConsultationDetailPage's prescription.
  const [consentForms, setConsentForms] = useState([]);
  const [emergencyCases, setEmergencyCases] = useState([]);
  const [feedback, setFeedback] = useState([]);

  const canReadConsentForms = can("CONSENT_FORM_READ");
  const canReadEmergencyCases = can("EMERGENCY_CASE_READ");
  const canReadFeedback = can("FEEDBACK_READ");

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getPatientProfile(id)
      .then(setProfile)
      .catch(() => setError("Couldn't load this patient's profile."))
      .finally(() => setLoading(false));
  }, [id]);

  // Only fetch what this role can actually read. Some roles hold CREATE
  // without READ (Receptionist collects feedback at checkout but isn't
  // meant to browse it back) - firing the GET anyway just 403s, and
  // swallowing that into [] would render "No feedback recorded." right
  // after they successfully submitted one, which reads as a silent
  // failure. See canReadFeedback's emptyLabel below.
  const loadGapModules = useCallback(() => {
    if (canReadConsentForms) patientConsentForms.list(id).then(setConsentForms).catch(() => setConsentForms([]));
    if (canReadEmergencyCases) patientEmergencyCases.list(id).then(setEmergencyCases).catch(() => setEmergencyCases([]));
    if (canReadFeedback) patientFeedback.list(id).then(setFeedback).catch(() => setFeedback([]));
  }, [id, canReadConsentForms, canReadEmergencyCases, canReadFeedback]);

  useEffect(() => {
    load();
    loadGapModules();
  }, [load, loadGapModules]);

  if (loading) {
    return <p className="py-12 text-center text-sm text-ink-800/40">Loading patient…</p>;
  }

  if (error || !profile) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/patients")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back to patients
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">
          {error || "Patient not found."}
        </p>
      </div>
    );
  }

  const { patient, allergies, medicalHistory, familyHistory, vaccinations, emergencyContacts, documents } = profile;
  const age = patient.dob ? dayjs().diff(dayjs(patient.dob), "year") : null;

  return (
    <div className="space-y-6">
      <button onClick={() => navigate("/patients")} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back to patients
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-full bg-surface-muted text-lg font-semibold text-ink-800/70">
              {patient.firstName?.[0]}
              {patient.lastName?.[0]}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold">
                  {patient.firstName} {patient.lastName}
                </h1>
                <Badge tone={patient.isActive ? "brand" : "muted"}>{patient.isActive ? "Active" : "Inactive"}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-ink-800/60">
                MRN {patient.mrn} · {patient.gender}
                {age !== null ? ` · ${age} yrs` : ""}
                {patient.bloodGroup ? ` · ${patient.bloodGroup}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-800/70">
                {patient.phone ? (
                  <span className="flex items-center gap-1.5">
                    <Phone size={13} /> {patient.phone}
                  </span>
                ) : null}
                {patient.email ? <span>{patient.email}</span> : null}
              </div>
              {patient.address ? <p className="mt-1 text-sm text-ink-800/50">{patient.address}</p> : null}
            </div>
          </div>
          {can("PATIENT_UPDATE") ? (
            <button
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted"
            >
              <Pencil size={14} /> Edit
            </button>
          ) : null}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SubResourceSection
          title="Allergies"
          icon={ShieldAlert}
          emptyLabel="No known allergies recorded."
          items={allergies}
          entityId={id}
          canEdit={can("PATIENT_UPDATE")}
          api={patientAllergies}
          onChange={load}
          fields={[
            { name: "allergen", label: "Allergen", required: true },
            { name: "reaction", label: "Reaction" },
            {
              name: "severity",
              label: "Severity",
              type: "select",
              required: true,
              defaultValue: "Unknown",
              options: ["Mild", "Moderate", "Severe", "LifeThreatening", "Unknown"],
              optionLabels: { LifeThreatening: "Life-threatening" },
            },
            {
              name: "status",
              label: "Status",
              type: "select",
              required: true,
              defaultValue: "Active",
              options: ["Active", "Resolved", "Inactive"],
            },
            { name: "notes", label: "Notes", type: "textarea" },
          ]}
          renderItem={(a) => ({
            primary: a.allergen,
            secondary: a.reaction,
            extra: (
              <div className="flex gap-1.5">
                <Badge tone={SEVERITY_TONE[a.severity] ?? "muted"}>{a.severity}</Badge>
                <Badge tone={STATUS_TONE[a.status] ?? "muted"}>{a.status}</Badge>
              </div>
            ),
          })}
        />

        <SubResourceSection
          title="Vaccinations"
          icon={Syringe}
          emptyLabel="No vaccinations recorded."
          items={vaccinations}
          entityId={id}
          canEdit={can("PATIENT_UPDATE")}
          api={patientVaccinations}
          onChange={load}
          fields={[
            { name: "vaccineName", label: "Vaccine", required: true },
            { name: "doseNumber", label: "Dose number", type: "number" },
            { name: "dateAdministered", label: "Date administered", type: "date", required: true },
            { name: "administeredBy", label: "Administered by" },
            { name: "batchNumber", label: "Batch number" },
            { name: "nextDueDate", label: "Next due date", type: "date" },
            { name: "notes", label: "Notes", type: "textarea" },
          ]}
          renderItem={(v) => ({
            primary: `${v.vaccineName}${v.doseNumber ? ` · Dose ${v.doseNumber}` : ""}`,
            secondary: `${dayjs(v.dateAdministered).format("D MMM YYYY")}${
              v.nextDueDate ? ` · Next due ${dayjs(v.nextDueDate).format("D MMM YYYY")}` : ""
            }`,
          })}
        />

        <SubResourceSection
          title="Medical History"
          icon={HeartPulse}
          emptyLabel="No medical history recorded."
          items={medicalHistory}
          entityId={id}
          canEdit={can("PATIENT_UPDATE")}
          api={patientMedicalHistory}
          onChange={load}
          fields={[
            { name: "conditionName", label: "Condition", required: true },
            { name: "diagnosisDate", label: "Diagnosis date", type: "date" },
            { name: "resolvedDate", label: "Resolved date", type: "date" },
            {
              name: "status",
              label: "Status",
              type: "select",
              required: true,
              defaultValue: "Active",
              options: ["Active", "Resolved", "Chronic", "Unknown"],
            },
            { name: "notes", label: "Notes", type: "textarea" },
          ]}
          renderItem={(m) => ({
            primary: m.conditionName,
            secondary: m.diagnosisDate ? `Diagnosed ${dayjs(m.diagnosisDate).format("D MMM YYYY")}` : null,
            extra: <Badge tone={STATUS_TONE[m.status] ?? "muted"}>{m.status}</Badge>,
          })}
        />

        <SubResourceSection
          title="Family History"
          icon={Users}
          emptyLabel="No family history recorded."
          items={familyHistory}
          entityId={id}
          canEdit={can("PATIENT_UPDATE")}
          api={patientFamilyHistory}
          onChange={load}
          fields={[
            { name: "relation", label: "Relation", required: true, placeholder: "e.g. Mother" },
            { name: "conditionName", label: "Condition", required: true },
            { name: "notes", label: "Notes", type: "textarea" },
          ]}
          renderItem={(f) => ({ primary: f.conditionName, secondary: f.relation })}
        />

        <SubResourceSection
          title="Emergency Contacts"
          icon={AlertTriangle}
          emptyLabel="No emergency contacts recorded."
          items={emergencyContacts}
          entityId={id}
          canEdit={can("PATIENT_UPDATE")}
          api={patientEmergencyContacts}
          onChange={load}
          fields={[
            { name: "name", label: "Name", required: true },
            { name: "relationship", label: "Relationship" },
            { name: "phone", label: "Phone", required: true },
            { name: "email", label: "Email", type: "email" },
            { name: "isPrimary", label: "Primary contact", type: "checkbox" },
          ]}
          renderItem={(c) => ({
            primary: `${c.name}${c.isPrimary ? " · Primary" : ""}`,
            secondary: [c.relationship, c.phone, c.email].filter(Boolean).join(" · "),
          })}
        />

        {canReadConsentForms || can("CONSENT_FORM_CREATE") ? (
        <SubResourceSection
          title="Consent Forms"
          icon={ShieldCheck}
          emptyLabel={canReadConsentForms ? "No consent forms on file." : "You can add consent forms, but not view existing ones."}
          items={consentForms}
          entityId={id}
          canAdd={can("CONSENT_FORM_CREATE")}
          canEditItem={false}
          canDeleteItem={can("CONSENT_FORM_DELETE")}
          api={patientConsentForms}
          onChange={loadGapModules}
          fields={[
            {
              name: "formType",
              label: "Form type",
              type: "select",
              required: true,
              defaultValue: "General",
              options: ["Surgical", "Anesthesia", "BloodTransfusion", "DataSharing", "General"],
              optionLabels: { BloodTransfusion: "Blood transfusion", DataSharing: "Data sharing" },
            },
            { name: "signedBy", label: "Signed by", required: true },
            { name: "documentUrl", label: "Document URL" },
          ]}
          renderItem={(f) => ({
            primary: f.formType,
            secondary: `Signed by ${f.signedBy} · ${dayjs(f.signedAt).format("D MMM YYYY, h:mm A")}`,
          })}
        />
        ) : null}

        {canReadEmergencyCases || can("EMERGENCY_CASE_CREATE") ? (
        <SubResourceSection
          title="Emergency Cases"
          icon={AlertTriangle}
          emptyLabel={canReadEmergencyCases ? "No emergency/triage cases recorded." : "You can add emergency cases, but not view existing ones."}
          items={emergencyCases}
          entityId={id}
          canAdd={can("EMERGENCY_CASE_CREATE")}
          canEditItem={can("EMERGENCY_CASE_UPDATE")}
          canDeleteItem={false}
          api={patientEmergencyCases}
          onChange={loadGapModules}
          fields={[
            {
              name: "triageLevel",
              label: "Triage level",
              type: "select",
              required: true,
              defaultValue: "Stable",
              options: ["Critical", "Urgent", "Stable"],
            },
            { name: "arrivalTime", label: "Arrival time", type: "datetime-local", required: true },
            {
              name: "outcome",
              label: "Outcome",
              type: "select",
              options: ["Admitted", "Discharged", "Referred", "Deceased"],
            },
          ]}
          renderItem={(e) => ({
            primary: `Arrived ${dayjs(e.arrivalTime).format("D MMM YYYY, h:mm A")}`,
            secondary: e.outcome || "Outcome pending",
            extra: (
              <div className="flex gap-1.5">
                <Badge tone={TRIAGE_TONE[e.triageLevel] ?? "muted"}>{e.triageLevel}</Badge>
                {e.outcome ? <Badge tone={OUTCOME_TONE[e.outcome] ?? "muted"}>{e.outcome}</Badge> : null}
              </div>
            ),
          })}
        />
        ) : null}

        {canReadFeedback || can("FEEDBACK_CREATE") ? (
        <SubResourceSection
          title="Feedback"
          icon={MessageSquare}
          emptyLabel={canReadFeedback ? "No feedback recorded." : "Submitted feedback isn't visible to your role."}
          items={feedback}
          entityId={id}
          canAdd={can("FEEDBACK_CREATE")}
          canEditItem={false}
          canDeleteItem={false}
          api={patientFeedback}
          onChange={loadGapModules}
          fields={[
            { name: "rating", label: "Rating (1-5)", type: "number", required: true },
            { name: "comments", label: "Comments", type: "textarea" },
          ]}
          renderItem={(f) => ({
            primary: `${"★".repeat(f.rating)}${"☆".repeat(5 - f.rating)}`,
            secondary: f.comments || null,
          })}
        />
        ) : null}

        <DocumentsSection
          documents={documents}
          entityId={id}
          documentsApi={patientDocuments}
          canEdit={can("PATIENT_UPDATE")}
          onChange={load}
        />
      </div>

      <PatientFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        patient={patient}
        onSaved={load}
      />
    </div>
  );
}
