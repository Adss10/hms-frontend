import { useState } from "react";
import { CheckCircle2, Mail } from "lucide-react";
import Field, { TextArea, TextInput } from "../../components/ui/Field.jsx";

const EMPTY_FORM = { name: "", email: "", message: "" };

// No contact-handling backend exists yet - this form validates locally and
// shows a confirmation state, but doesn't actually deliver the message
// anywhere. Wire it up to a real endpoint (or a mailto:) before relying on
// it for real inbound contact.
export default function Contact() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Name is required.";
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email.";
    if (!form.message.trim()) next.message = "Message is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitted(true);
  }

  return (
    <div>
      <section className="bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold text-ink-950">Contact Us</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-800/70">
            Have a question about Arogayam, or want to talk about a custom plan? Send us a message.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-xl2 bg-surface-card p-8 shadow-card">
          {submitted ? (
            <div className="py-6 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
                <CheckCircle2 size={24} />
              </span>
              <h2 className="mt-4 text-lg font-bold text-ink-950">Thanks — we'll be in touch</h2>
              <p className="mt-1.5 text-sm text-ink-800/60">We've received your message and will respond soon.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Name" required error={errors.name}>
                <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field label="Email" required error={errors.email}>
                <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
              <Field label="Message" required error={errors.message}>
                <TextArea rows={5} value={form.message} onChange={(e) => set("message", e.target.value)} />
              </Field>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600"
              >
                <Mail size={16} /> Send Message
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
