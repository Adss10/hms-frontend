import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CalendarClock,
  FlaskConical,
  LayoutDashboard,
  Pill,
  Receipt,
  Stethoscope,
  Users,
} from "lucide-react";
import { useReveal, revealClass } from "../../lib/useReveal.js";

// Illustrative previews only - no real screenshots or real patient data.
// Each card is a stylized mock built from the same design system the real
// app uses (StatCard/Card visual language), labeled clearly as a preview.
const PREVIEWS = [
  {
    icon: LayoutDashboard,
    name: "Dashboard",
    stats: [
      { label: "Appointments today", value: "12" },
      { label: "Active staff", value: "48" },
    ],
  },
  {
    icon: Users,
    name: "Patients",
    rows: ["A. Sharma · MRN2026001", "R. Iyer · MRN2026002", "K. Nair · MRN2026003"],
  },
  {
    icon: Stethoscope,
    name: "Doctors",
    rows: ["Dr. Mehta · Cardiology", "Dr. Kapoor · Pediatrics", "Dr. Rao · Orthopedics"],
  },
  {
    icon: CalendarClock,
    name: "Appointments",
    rows: ["9:30 AM · Confirmed", "10:15 AM · Checked in", "11:00 AM · Scheduled"],
  },
  {
    icon: FlaskConical,
    name: "Laboratory",
    rows: ["CBC · Sample collected", "Lipid Profile · Pending", "X-Ray Chest · Completed"],
  },
  {
    icon: Pill,
    name: "Pharmacy",
    stats: [
      { label: "Prescriptions today", value: "31" },
      { label: "Low-stock drugs", value: "4" },
    ],
  },
  {
    icon: Boxes,
    name: "Inventory",
    rows: ["Surgical Gloves · 240 units", "IV Sets · 86 units", "Oxygen Cylinders · 12 units"],
  },
  {
    icon: Receipt,
    name: "Billing",
    stats: [
      { label: "Invoices this month", value: "156" },
      { label: "Outstanding", value: "₹42,300" },
    ],
  },
  {
    icon: BarChart3,
    name: "Reports",
    stats: [
      { label: "Bed occupancy", value: "78%" },
      { label: "Avg. wait time", value: "14 min" },
    ],
  },
];

function PreviewCard({ icon: Icon, name, stats, rows }) {
  return (
    <div className="overflow-hidden rounded-xl2 bg-surface-card shadow-card transition hover:shadow-pop">
      <div className="flex items-center gap-2.5 border-b border-ink-950/5 bg-surface-muted/60 px-4 py-3">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500 text-white">
          <Icon size={15} />
        </span>
        <span className="text-sm font-semibold text-ink-950">{name}</span>
      </div>
      <div className="space-y-2.5 p-4">
        {stats
          ? stats.map((s) => (
              <div key={s.label} className="flex items-center justify-between rounded-lg bg-surface-muted/60 px-3 py-2.5">
                <span className="text-xs text-ink-800/60">{s.label}</span>
                <span className="font-display text-sm font-bold text-ink-950">{s.value}</span>
              </div>
            ))
          : rows.map((r) => (
              <div key={r} className="rounded-lg bg-surface-muted/60 px-3 py-2.5 text-xs text-ink-800/70">
                {r}
              </div>
            ))}
      </div>
    </div>
  );
}

export default function Demo() {
  const [heroRef, heroVisible] = useReveal();
  const [gridRef, gridVisible] = useReveal();
  const [ctaRef, ctaVisible] = useReveal();

  return (
    <div>
      <section ref={heroRef} className={`bg-surface py-16 sm:py-20 ${revealClass(heroVisible)}`}>
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold text-ink-950">See Arogayam in Action</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-800/70">
            A preview of what your team works in every day. All data below is illustrative — no real patient
            information is shown.
          </p>
        </div>
      </section>

      <section ref={gridRef} className={`mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8 ${revealClass(gridVisible)}`}>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PREVIEWS.map((p) => (
            <PreviewCard key={p.name} {...p} />
          ))}
        </div>
      </section>

      <section ref={ctaRef} className={`mx-auto max-w-7xl px-4 pb-20 text-center sm:px-6 lg:px-8 ${revealClass(ctaVisible)}`}>
        <Link
          to="/get-started"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600"
        >
          Explore Arogayam <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}
