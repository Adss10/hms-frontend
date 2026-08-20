import { Link } from "react-router-dom";
import Card from "../../components/ui/Card.jsx";
import { useReveal, revealClass } from "../../lib/useReveal.js";
import {
  ArrowRight,
  BedDouble,
  BarChart3,
  Boxes,
  Building2,
  CalendarClock,
  FileText,
  FlaskConical,
  Lock,
  Pill,
  Receipt,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";

const STRENGTHS = [
  { icon: Building2, label: "Multi-Hospital Management", desc: "Run every hospital in your network from one platform." },
  { icon: Users, label: "Patient Management", desc: "A complete, searchable record for every patient you treat." },
  { icon: Stethoscope, label: "Doctor Management", desc: "Profiles, availability, and departments for your clinical staff." },
  { icon: CalendarClock, label: "Appointments", desc: "Booking, check-in, and queueing without the paper trail." },
  { icon: FileText, label: "Medical Records", desc: "Consultations, diagnoses, and prescriptions in one place." },
  { icon: FlaskConical, label: "Laboratory", desc: "Orders, sample tracking, and results, end to end." },
  { icon: Pill, label: "Pharmacy", desc: "Drug inventory and dispensing tied directly to prescriptions." },
  { icon: Boxes, label: "Inventory", desc: "Track hospital assets and stock as they move." },
  { icon: Receipt, label: "Billing", desc: "Invoices, payments, and insurance claims, handled together." },
  { icon: BedDouble, label: "Admissions", desc: "Ward and bed management for every admitted patient." },
  { icon: BarChart3, label: "Reports", desc: "Operational and financial visibility across your hospital." },
  { icon: ShieldCheck, label: "Role-Based Access", desc: "Every staff member sees exactly what their role needs." },
  { icon: Lock, label: "Hospital-Level Data Isolation", desc: "Each hospital's data stays completely separate from every other." },
];

export default function Home() {
  const [heroRef, heroVisible] = useReveal();
  const [strengthsRef, strengthsVisible] = useReveal();
  const [archRef, archVisible] = useReveal();
  const [ctaRef, ctaVisible] = useReveal();

  return (
    <div>
      {/* Hero */}
      <section ref={heroRef} className={`relative overflow-hidden bg-surface ${revealClass(heroVisible)}`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[36rem] w-[64rem] -translate-x-1/2 -translate-y-1/3 rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700">
              Powered by Global Health Matrix
            </span>
            <h1 className="mt-6 font-display text-4xl font-bold leading-tight tracking-tight text-ink-950 sm:text-5xl lg:text-6xl">
              Smart Hospital Management.
              <br />
              One Powerful Platform.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-800/70">
              Arogayam is a modern hospital management platform designed to simplify hospital operations, connect
              healthcare teams and provide a secure centralized system for managing healthcare services.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/get-started"
                className="flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600"
              >
                Get Started <ArrowRight size={16} />
              </Link>
              <Link
                to="/demo"
                className="rounded-lg border border-ink-950/10 bg-surface-card px-6 py-3.5 text-sm font-semibold text-ink-950 transition hover:border-ink-950/20"
              >
                Explore Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Why Arogayam */}
      <section ref={strengthsRef} className={`mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 ${revealClass(strengthsVisible)}`}>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold text-ink-950">Why Arogayam?</h2>
          <p className="mt-3 text-ink-800/70">Everything a hospital needs to run day-to-day operations, in one system.</p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STRENGTHS.map(({ icon: Icon, label, desc }) => (
            <Card key={label} hover>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-600">
                <Icon size={20} strokeWidth={2} />
              </span>
              <h3 className="mt-4 font-semibold text-ink-950">{label}</h3>
              <p className="mt-1.5 text-sm text-ink-800/60">{desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Multi-hospital architecture */}
      <section ref={archRef} className={`bg-ink-950 py-20 text-white ${revealClass(archVisible)}`}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-3xl font-bold">Built for more than one hospital</h2>
              <p className="mt-4 leading-relaxed text-white/70">
                Manage multiple hospitals through one powerful platform while keeping each hospital's data securely
                separated. Every hospital gets its own patients, staff, and records — visible only to that hospital,
                never mixed with another.
              </p>
            </div>

            <div className="rounded-xl2 bg-white/5 p-8">
              <div className="flex flex-col items-center gap-4">
                <div className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-pop">
                  Arogayam
                </div>
                <div className="h-6 w-px bg-white/20" />
                <div className="grid w-full grid-cols-3 gap-3">
                  {["Hospital A", "Hospital B", "Hospital C"].map((h) => (
                    <div key={h} className="flex flex-col items-center gap-2">
                      <div className="w-full rounded-lg border border-white/15 bg-white/5 px-2 py-2.5 text-center text-xs font-medium text-white/90 sm:text-sm">
                        {h}
                      </div>
                      <div className="h-4 w-px bg-white/20" />
                      <div className="w-full rounded-lg bg-white/10 px-2 py-2 text-center text-[11px] text-white/50 sm:text-xs">
                        Own Data
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section ref={ctaRef} className={`mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8 ${revealClass(ctaVisible)}`}>
        <h2 className="font-display text-3xl font-bold text-ink-950">Ready to bring your hospital onto Arogayam?</h2>
        <p className="mx-auto mt-3 max-w-xl text-ink-800/70">
          Register your hospital and get started — a Platform Admin will review your registration shortly.
        </p>
        <div className="mt-8">
          <Link
            to="/get-started"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600"
          >
            Get Started <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
