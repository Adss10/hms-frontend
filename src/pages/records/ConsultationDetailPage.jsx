import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { ArrowLeft, Lock, Pencil, Plus, Stethoscope, Trash2, X } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";
import SubResourceSection from "../../components/ui/SubResourceSection.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";
import { diagnoses as diagnosesApi, finalizeConsultation, getConsultation, updateConsultation } from "../../lib/api/consultations.js";
import {
  cancelPrescription,
  createPrescription,
  getPrescriptionByConsultation,
  updatePrescription,
} from "../../lib/api/prescriptions.js";

// Matches ghm.hms.enums.ConsultationStatus / PrescriptionStatus exactly.
const CONSULTATION_STATUS_TONE = { Draft: "amber", Finalized: "brand" };
const PRESCRIPTION_STATUS_TONE = { Active: "brand", Cancelled: "rose" };

const CONSULTATION_FIELDS = [
  ["chiefComplaint", "Chief complaint"],
  ["symptoms", "Symptoms"],
  ["examinationFindings", "Examination findings"],
  ["diagnosisNotes", "Diagnosis notes"],
  ["treatmentPlan", "Treatment plan"],
  ["notes", "Notes"],
];

function toConsultationForm(c) {
  return {
    chiefComplaint: c.chiefComplaint ?? "",
    symptoms: c.symptoms ?? "",
    examinationFindings: c.examinationFindings ?? "",
    diagnosisNotes: c.diagnosisNotes ?? "",
    treatmentPlan: c.treatmentPlan ?? "",
    notes: c.notes ?? "",
  };
}

const EMPTY_ITEM = { medicineName: "", dosage: "", frequency: "", route: "", durationDays: "", quantity: "", instructions: "" };

function toItemRows(items) {
  if (!items || items.length === 0) return [{ ...EMPTY_ITEM }];
  return items.map((i) => ({
    medicineName: i.medicineName ?? "",
    dosage: i.dosage ?? "",
    frequency: i.frequency ?? "",
    route: i.route ?? "",
    durationDays: i.durationDays != null ? String(i.durationDays) : "",
    quantity: i.quantity ?? "",
    instructions: i.instructions ?? "",
  }));
}

export default function ConsultationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [consultation, setConsultation] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveOk, setSaveOk] = useState(false);
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [finalizeError, setFinalizeError] = useState(null);

  const [prescription, setPrescription] = useState(null);
  const [prescriptionLoading, setPrescriptionLoading] = useState(true);
  const [prescriptionError, setPrescriptionError] = useState(null);
  const [rxFormOpen, setRxFormOpen] = useState(false);
  const [rxNotes, setRxNotes] = useState("");
  const [rxItems, setRxItems] = useState([{ ...EMPTY_ITEM }]);
  const [rxSaving, setRxSaving] = useState(false);
  const [rxSaveError, setRxSaveError] = useState(null);
  const [cancelRxOpen, setCancelRxOpen] = useState(false);

  const [diagnoses, setDiagnoses] = useState([]);

  const loadDiagnoses = useCallback(() => {
    diagnosesApi.list(id).then(setDiagnoses).catch(() => setDiagnoses([]));
  }, [id]);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getConsultation(id)
      .then((c) => {
        setConsultation(c);
        setForm(toConsultationForm(c));
      })
      .catch(() => setError("Couldn't load this consultation. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }, [id]);

  const loadPrescription = useCallback(() => {
    setPrescriptionLoading(true);
    setPrescriptionError(null);
    getPrescriptionByConsultation(id)
      .then((p) => setPrescription(p))
      .catch((err) => {
        if (err.response?.status === 404) {
          setPrescription(null);
        } else {
          setPrescription(null);
          setPrescriptionError("Couldn't load the prescription for this consultation.");
        }
      })
      .finally(() => setPrescriptionLoading(false));
  }, [id]);

  useEffect(() => {
    load();
    loadPrescription();
    loadDiagnoses();
  }, [load, loadPrescription, loadDiagnoses]);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaveOk(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaveOk(false);
    try {
      const updated = await updateConsultation(id, form);
      setConsultation(updated);
      setForm(toConsultationForm(updated));
      setSaveOk(true);
    } catch (err) {
      setSaveError(err.response?.data?.message || err.response?.data?.statusMessage || "Couldn't save these changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleFinalize() {
    setFinalizeError(null);
    try {
      const updated = await finalizeConsultation(id);
      setConsultation(updated);
      setForm(toConsultationForm(updated));
    } catch (err) {
      setFinalizeError(err.response?.data?.message || "Couldn't finalize this consultation.");
      throw err;
    }
  }

  function openRxCreate() {
    setRxNotes("");
    setRxItems([{ ...EMPTY_ITEM }]);
    setRxSaveError(null);
    setRxFormOpen(true);
  }

  function openRxEdit() {
    setRxNotes(prescription.notes ?? "");
    setRxItems(toItemRows(prescription.items));
    setRxSaveError(null);
    setRxFormOpen(true);
  }

  function setRxItemField(index, key, value) {
    setRxItems((rows) => rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  function addRxItem() {
    setRxItems((rows) => [...rows, { ...EMPTY_ITEM }]);
  }

  function removeRxItem(index) {
    setRxItems((rows) => rows.filter((_, i) => i !== index));
  }

  function validateRx() {
    const cleaned = rxItems.filter((r) => r.medicineName.trim() || r.dosage.trim() || r.frequency.trim());
    if (cleaned.length === 0) return "Add at least one medicine line.";
    for (const row of cleaned) {
      if (!row.medicineName.trim()) return "Every line needs a medicine name.";
      if (!row.dosage.trim()) return "Every line needs a dosage.";
      if (!row.frequency.trim()) return "Every line needs a frequency.";
      if (!row.durationDays || Number(row.durationDays) < 1) return "Every line needs a duration of at least 1 day.";
    }
    return null;
  }

  async function handleRxSubmit(e) {
    e.preventDefault();
    const validationMsg = validateRx();
    if (validationMsg) {
      setRxSaveError(validationMsg);
      return;
    }
    const payload = {
      notes: rxNotes.trim() || undefined,
      items: rxItems
        .filter((r) => r.medicineName.trim() || r.dosage.trim() || r.frequency.trim())
        .map((r) => ({
          medicineName: r.medicineName.trim(),
          dosage: r.dosage.trim(),
          frequency: r.frequency.trim(),
          route: r.route.trim() || undefined,
          durationDays: Number(r.durationDays),
          quantity: r.quantity.trim() || undefined,
          instructions: r.instructions.trim() || undefined,
        })),
    };
    setRxSaving(true);
    setRxSaveError(null);
    try {
      const saved = prescription
        ? await updatePrescription(prescription.id, payload)
        : await createPrescription(id, payload);
      setPrescription(saved);
      setRxFormOpen(false);
    } catch (err) {
      setRxSaveError(err.response?.data?.message || "Couldn't save this prescription.");
    } finally {
      setRxSaving(false);
    }
  }

  async function handleCancelRx() {
    await cancelPrescription(prescription.id);
    loadPrescription();
  }

  if (loading) return <p className="py-12 text-center text-sm text-ink-800/40">Loading consultation…</p>;

  if (error || !consultation) {
    return (
      <div className="space-y-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
          <ArrowLeft size={15} /> Back
        </button>
        <p className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">{error || "Consultation not found."}</p>
      </div>
    );
  }

  const isDraft = consultation.status === "Draft";
  const canUpdate = can(PERMISSIONS.CONSULTATION_UPDATE) && isDraft;
  const canFinalize = can(PERMISSIONS.CONSULTATION_FINALIZE) && isDraft;
  const canCreateRx = can(PERMISSIONS.PRESCRIPTION_CREATE) && isDraft;
  const canUpdateRx = can(PERMISSIONS.PRESCRIPTION_UPDATE) && isDraft;
  const canCancelRx = can(PERMISSIONS.PRESCRIPTION_CANCEL);

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-medium text-ink-800/60 hover:text-ink-800">
        <ArrowLeft size={15} /> Back
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">Consultation #{consultation.id}</h1>
              <Badge tone={CONSULTATION_STATUS_TONE[consultation.status] ?? "muted"}>{consultation.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-ink-800/60">
              <button onClick={() => navigate(`/patients/${consultation.patientId}`)} className="font-medium text-ink-800 hover:underline">
                {consultation.patientName}
              </button>{" "}
              · Dr. {consultation.doctorName} · Appointment #{consultation.appointmentId}
            </p>
            <p className="mt-1 text-xs text-ink-800/50">
              Started {dayjs(consultation.startedAt).format("D MMM YYYY, h:mm A")}
              {consultation.finalizedAt ? ` · Finalized ${dayjs(consultation.finalizedAt).format("D MMM YYYY, h:mm A")}` : ""}
            </p>
          </div>
          {canFinalize ? (
            <button
              onClick={() => {
                setFinalizeError(null);
                setFinalizeOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
            >
              <Lock size={14} /> Finalize consultation
            </button>
          ) : null}
        </div>

        {isDraft ? (
          <form onSubmit={handleSave} className="mt-6 space-y-4 border-t border-ink-950/5 pt-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CONSULTATION_FIELDS.map(([key, label]) => (
                <div key={key} className={key === "chiefComplaint" ? "sm:col-span-2" : ""}>
                  <Field label={label}>
                    <TextArea
                      rows={key === "chiefComplaint" ? 2 : 3}
                      value={form[key]}
                      onChange={(e) => setField(key, e.target.value)}
                      disabled={!canUpdate}
                    />
                  </Field>
                </div>
              ))}
            </div>
            {saveError ? <p className="text-sm text-accent-rose">{saveError}</p> : null}
            {saveOk ? <p className="text-sm text-brand-600">Saved.</p> : null}
            {canUpdate ? (
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            ) : null}
          </form>
        ) : (
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-ink-950/5 pt-4 sm:grid-cols-2">
            {CONSULTATION_FIELDS.map(([key, label]) => (
              <div key={key} className={key === "chiefComplaint" ? "sm:col-span-2" : ""}>
                <dt className="text-xs uppercase tracking-wide text-ink-800/40">{label}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-sm text-ink-800/80">{consultation[key] || "—"}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold">Prescription</h3>
          {prescription ? <Badge tone={PRESCRIPTION_STATUS_TONE[prescription.status] ?? "muted"}>{prescription.status}</Badge> : null}
        </div>

        {prescriptionError ? (
          <p className="py-4 text-sm text-accent-rose">{prescriptionError}</p>
        ) : prescriptionLoading ? (
          <p className="py-4 text-sm text-ink-800/40">Loading prescription…</p>
        ) : prescription ? (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                    <th className="py-2 pr-4 font-medium">Medicine</th>
                    <th className="py-2 pr-4 font-medium">Dosage</th>
                    <th className="py-2 pr-4 font-medium">Frequency</th>
                    <th className="py-2 pr-4 font-medium">Route</th>
                    <th className="py-2 pr-4 font-medium">Duration</th>
                    <th className="py-2 pr-4 font-medium">Qty</th>
                    <th className="py-2 pr-2 font-medium">Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {prescription.items.map((it) => (
                    <tr key={it.id} className="border-b border-ink-950/5 last:border-0">
                      <td className="py-2 pr-4 font-medium text-ink-950">{it.medicineName}</td>
                      <td className="py-2 pr-4 text-ink-800/70">{it.dosage}</td>
                      <td className="py-2 pr-4 text-ink-800/70">{it.frequency}</td>
                      <td className="py-2 pr-4 text-ink-800/70">{it.route || "—"}</td>
                      <td className="py-2 pr-4 text-ink-800/70">{it.durationDays} days</td>
                      <td className="py-2 pr-4 text-ink-800/70">{it.quantity || "—"}</td>
                      <td className="py-2 pr-2 text-ink-800/70">{it.instructions || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {prescription.notes ? <p className="text-sm text-ink-800/70">Notes: {prescription.notes}</p> : null}
            <p className="text-xs text-ink-800/50">Issued {dayjs(prescription.issuedAt).format("D MMM YYYY, h:mm A")}</p>
            <div className="flex gap-2">
              {canUpdateRx && prescription.status === "Active" ? (
                <button
                  onClick={openRxEdit}
                  className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-ink-800 hover:bg-surface-muted"
                >
                  <Pencil size={14} /> Edit
                </button>
              ) : null}
              {canCancelRx && prescription.status === "Active" ? (
                <button
                  onClick={() => setCancelRxOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-ink-950/10 px-3 py-2 text-sm font-medium text-accent-rose hover:bg-accent-rose/10"
                >
                  <X size={14} /> Cancel prescription
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="py-4">
            <p className="text-sm text-ink-800/50">
              {isDraft ? "No prescription yet for this consultation." : "No prescription was issued for this consultation."}
            </p>
            {canCreateRx ? (
              <button
                onClick={openRxCreate}
                className="mt-3 flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                <Plus size={14} /> Add prescription
              </button>
            ) : null}
          </div>
        )}

        {rxFormOpen ? (
          <form onSubmit={handleRxSubmit} className="mt-4 space-y-4 border-t border-ink-950/5 pt-4">
            <h4 className="text-sm font-semibold">{prescription ? "Edit prescription" : "New prescription"}</h4>
            <div className="space-y-3">
              {rxItems.map((row, index) => (
                <div key={index} className="rounded-lg border border-ink-950/10 p-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field label="Medicine name" required>
                      <TextInput value={row.medicineName} onChange={(e) => setRxItemField(index, "medicineName", e.target.value)} />
                    </Field>
                    <Field label="Dosage" required>
                      <TextInput value={row.dosage} onChange={(e) => setRxItemField(index, "dosage", e.target.value)} placeholder="e.g. 500mg" />
                    </Field>
                    <Field label="Frequency" required>
                      <TextInput value={row.frequency} onChange={(e) => setRxItemField(index, "frequency", e.target.value)} placeholder="e.g. TDS" />
                    </Field>
                    <Field label="Route">
                      <TextInput value={row.route} onChange={(e) => setRxItemField(index, "route", e.target.value)} placeholder="e.g. Oral" />
                    </Field>
                    <Field label="Duration (days)" required>
                      <TextInput
                        type="number"
                        min={1}
                        value={row.durationDays}
                        onChange={(e) => setRxItemField(index, "durationDays", e.target.value)}
                      />
                    </Field>
                    <Field label="Quantity">
                      <TextInput value={row.quantity} onChange={(e) => setRxItemField(index, "quantity", e.target.value)} placeholder="e.g. 10 tabs" />
                    </Field>
                  </div>
                  <Field label="Instructions">
                    <TextInput value={row.instructions} onChange={(e) => setRxItemField(index, "instructions", e.target.value)} />
                  </Field>
                  {rxItems.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeRxItem(index)}
                      className="mt-2 flex items-center gap-1 text-xs font-medium text-accent-rose hover:underline"
                    >
                      <Trash2 size={12} /> Remove line
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addRxItem}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
            >
              <Plus size={14} /> Add medicine line
            </button>

            <Field label="Notes">
              <TextArea rows={2} value={rxNotes} onChange={(e) => setRxNotes(e.target.value)} />
            </Field>

            {rxSaveError ? <p className="text-sm text-accent-rose">{rxSaveError}</p> : null}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRxFormOpen(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={rxSaving}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {rxSaving ? "Saving…" : "Save prescription"}
              </button>
            </div>
          </form>
        ) : null}
      </Card>

      <SubResourceSection
        title="Diagnoses"
        icon={Stethoscope}
        emptyLabel="No diagnoses recorded for this consultation."
        items={diagnoses}
        entityId={id}
        canAdd={can(PERMISSIONS.DIAGNOSIS_CREATE) && isDraft}
        canEditItem={can(PERMISSIONS.DIAGNOSIS_UPDATE) && isDraft}
        canDeleteItem={can(PERMISSIONS.DIAGNOSIS_DELETE) && isDraft}
        api={diagnosesApi}
        onChange={loadDiagnoses}
        fields={[
          { name: "icdCode", label: "ICD code", required: true, placeholder: "e.g. J06.9" },
          { name: "description", label: "Description", type: "textarea" },
          {
            name: "diagnosisType",
            label: "Type",
            type: "select",
            required: true,
            defaultValue: "Primary",
            options: ["Primary", "Secondary"],
          },
        ]}
        renderItem={(d) => ({
          primary: `${d.icdCode} · ${d.diagnosisType}`,
          secondary: d.description,
        })}
      />

      <ConfirmDialog
        open={finalizeOpen}
        onClose={() => setFinalizeOpen(false)}
        onConfirm={handleFinalize}
        tone="danger"
        title="Finalize consultation?"
        description="Once finalized this consultation is locked — it cannot be edited again, and no new prescription can be added."
        confirmLabel="Finalize"
      />
      {finalizeError ? <p className="text-sm text-accent-rose">{finalizeError}</p> : null}

      <ConfirmDialog
        open={cancelRxOpen}
        onClose={() => setCancelRxOpen(false)}
        onConfirm={handleCancelRx}
        title="Cancel prescription?"
        description="This marks the prescription as Cancelled. This can't be undone."
        confirmLabel="Cancel prescription"
      />
    </div>
  );
}
