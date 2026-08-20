import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, HeartPulse } from "lucide-react";
import Field, { TextInput } from "../components/ui/Field.jsx";
import { registerHospital } from "../lib/api/hospitalRegistration.js";

const PASSWORD_HINT = "8+ characters, with an uppercase letter, lowercase letter, number, and symbol (@#$%^&+=).";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  address: "",
  licenseNo: "",
  hospitalType: "",
  city: "",
  country: "",
  website: "",
  adminEmail: "",
  adminPassword: "",
  adminFirstName: "",
  adminLastName: "",
  termsAccepted: false,
};

export default function RegisterHospital() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) next.name = "Hospital name must be at least 2 characters.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
    if (form.phone && !/^[0-9+\- ]{7,15}$/.test(form.phone)) next.phone = "Enter a valid phone number.";
    if (!form.adminEmail.trim()) next.adminEmail = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.adminEmail)) next.adminEmail = "Enter a valid email.";
    if (!form.adminPassword) next.adminPassword = "Password is required.";
    else if (!/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=])\S{8,}$/.test(form.adminPassword)) next.adminPassword = PASSWORD_HINT;
    if (!form.adminFirstName.trim()) next.adminFirstName = "First name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.adminFirstName)) next.adminFirstName = "Letters and spaces only.";
    if (!form.adminLastName.trim()) next.adminLastName = "Last name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.adminLastName)) next.adminLastName = "Letters and spaces only.";
    if (!form.termsAccepted) next.termsAccepted = "You must accept the terms to register.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await registerHospital({
        name: form.name.trim(),
        email: form.email || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
        licenseNo: form.licenseNo || undefined,
        hospitalType: form.hospitalType || undefined,
        city: form.city || undefined,
        country: form.country || undefined,
        website: form.website || undefined,
        admin: {
          email: form.adminEmail.trim(),
          password: form.adminPassword,
          firstName: form.adminFirstName.trim(),
          lastName: form.adminLastName.trim(),
        },
        termsAccepted: form.termsAccepted,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't submit this registration. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface px-4">
        <div className="w-full max-w-sm rounded-xl2 bg-surface-card p-6 text-center shadow-card">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
            <CheckCircle2 size={24} />
          </span>
          <h1 className="text-lg font-bold">Registration submitted</h1>
          <p className="mt-1 text-sm text-ink-800/60">
            Thanks — your hospital registration is now pending Platform Admin approval. You'll be notified by email
            once it's reviewed, and can then log in and get started.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white shadow-pop hover:bg-brand-600"
          >
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-500 text-white shadow-pop">
            <HeartPulse size={24} />
          </span>
          <h1 className="text-xl font-bold">Register your hospital</h1>
          <p className="text-sm text-ink-800/60">Onboard your hospital onto Arogayam — a Platform Admin will review it shortly.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-xl2 bg-surface-card p-6 shadow-card">
          <section className="space-y-4">
            <h2 className="text-sm font-semibold text-ink-800">Hospital details</h2>
            <Field label="Hospital name" required error={errors.name}>
              <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="ABC Medical Center" />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Registration/license number">
                <TextInput value={form.licenseNo} onChange={(e) => set("licenseNo", e.target.value)} />
              </Field>
              <Field label="Hospital type">
                <TextInput value={form.hospitalType} onChange={(e) => set("hospitalType", e.target.value)} placeholder="General, Clinic, Specialty…" />
              </Field>
            </div>
            <Field label="Address">
              <TextInput value={form.address} onChange={(e) => set("address", e.target.value)} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="City">
                <TextInput value={form.city} onChange={(e) => set("city", e.target.value)} />
              </Field>
              <Field label="Country">
                <TextInput value={form.country} onChange={(e) => set("country", e.target.value)} />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Phone" error={errors.phone}>
                <TextInput value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 555 123 4567" />
              </Field>
              <Field label="Hospital email" error={errors.email}>
                <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
            </div>
            <Field label="Website">
              <TextInput value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://…" />
            </Field>
          </section>

          <section className="space-y-4 border-t border-ink-950/5 pt-6">
            <h2 className="text-sm font-semibold text-ink-800">Hospital administrator</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="First name" required error={errors.adminFirstName}>
                <TextInput value={form.adminFirstName} onChange={(e) => set("adminFirstName", e.target.value)} />
              </Field>
              <Field label="Last name" required error={errors.adminLastName}>
                <TextInput value={form.adminLastName} onChange={(e) => set("adminLastName", e.target.value)} />
              </Field>
            </div>
            <Field label="Email" required error={errors.adminEmail}>
              <TextInput type="email" value={form.adminEmail} onChange={(e) => set("adminEmail", e.target.value)} autoComplete="username" />
            </Field>
            <Field label="Password" required error={errors.adminPassword || undefined}>
              <TextInput
                type="password"
                value={form.adminPassword}
                onChange={(e) => set("adminPassword", e.target.value)}
                autoComplete="new-password"
              />
              {!errors.adminPassword ? <span className="mt-1 block text-xs text-ink-800/40">{PASSWORD_HINT}</span> : null}
            </Field>
          </section>

          <section className="border-t border-ink-950/5 pt-6">
            <label className="flex items-start gap-2 text-sm text-ink-800/80">
              <input
                type="checkbox"
                checked={form.termsAccepted}
                onChange={(e) => set("termsAccepted", e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I accept the Arogayam Terms &amp; Conditions, Privacy Policy, Data Processing Agreement, and
                Subscription/Billing Terms.
              </span>
            </label>
            {errors.termsAccepted ? <p className="mt-1 text-xs text-accent-rose">{errors.termsAccepted}</p> : null}
          </section>

          {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600 disabled:opacity-60"
          >
            {submitting ? "Submitting…" : "Submit registration"}
          </button>

          <p className="text-center text-sm text-ink-800/60">
            Already registered?{" "}
            <Link to="/login" className="font-medium text-brand-600 hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
