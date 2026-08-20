import {
  Activity,
  BarChart3,
  BedDouble,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  ListChecks,
  Pill,
  Receipt,
  ShieldCheck,
  ShieldAlert,
  Stethoscope,
  UserCog,
  Users,
} from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import { useReveal, revealClass, Reveal } from "../../lib/useReveal.js";

const CATEGORIES = [
  {
    label: "Hospital Operations",
    items: [
      { icon: Building2, name: "Hospital Management", benefit: "Configure your hospital's profile, departments, and settings from one place." },
      { icon: UserCog, name: "Staff", benefit: "Manage every staff member's role, department, and status in one directory." },
      { icon: Building2, name: "Departments", benefit: "Organize your hospital into clear operational units." },
      { icon: Stethoscope, name: "Doctor Management", benefit: "Keep doctor profiles, specializations, and availability up to date." },
      { icon: CalendarDays, name: "Scheduling", benefit: "Build and manage staff rosters without spreadsheets." },
    ],
  },
  {
    label: "Patient Care",
    items: [
      { icon: Users, name: "Patients", benefit: "A single, searchable record for every patient you treat." },
      { icon: CalendarClock, name: "Appointments", benefit: "Book, confirm, and track visits without double-booking." },
      { icon: ListChecks, name: "Queue Management", benefit: "Keep walk-ins and scheduled visits moving in order." },
      { icon: Activity, name: "Consultations", benefit: "Capture diagnosis, notes, and outcomes for every visit." },
      { icon: FileText, name: "Medical Records", benefit: "One home for a patient's complete clinical history." },
      { icon: BedDouble, name: "Admissions", benefit: "Manage ward transfers and bed assignments for admitted patients." },
    ],
  },
  {
    label: "Clinical",
    items: [
      { icon: FlaskConical, name: "Laboratory", benefit: "Track test orders from sample collection through to results." },
      { icon: Pill, name: "Pharmacy", benefit: "Manage drug stock and dispense directly against prescriptions." },
      { icon: HeartPulse, name: "Nursing", benefit: "Record vitals, nursing notes, and medication administration." },
    ],
  },
  {
    label: "Business",
    items: [
      { icon: Receipt, name: "Billing", benefit: "Generate invoices and collect payments in one workflow." },
      { icon: ShieldAlert, name: "Insurance", benefit: "Submit and track insurance claims against patient bills." },
      { icon: Boxes, name: "Inventory", benefit: "Keep hospital assets and supplies accounted for." },
      { icon: BarChart3, name: "Reports", benefit: "See your hospital's operational and financial performance at a glance." },
    ],
  },
  {
    label: "Platform",
    items: [
      { icon: Building2, name: "Multi-Hospital", benefit: "Run every hospital in your network from one Arogayam account." },
      { icon: ShieldCheck, name: "Roles & Permissions", benefit: "Give every staff member exactly the access their role needs." },
      { icon: FileText, name: "Audit", benefit: "A traceable record of who did what, and when, across your hospital." },
      { icon: CreditCard, name: "Subscription Management", benefit: "Choose a plan and manage your hospital's billing, self-service." },
    ],
  },
];

export default function Features() {
  const [heroRef, heroVisible] = useReveal();

  return (
    <div>
      <section ref={heroRef} className={`bg-surface py-16 sm:py-20 ${revealClass(heroVisible)}`}>
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold text-ink-950">Features</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-800/70">
            Everything Arogayam gives your hospital, organized by what it's actually for.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:px-6 lg:px-8">
        {CATEGORIES.map((category) => (
          <Reveal key={category.label}>
            <h2 className="font-display text-2xl font-bold text-ink-950">{category.label}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {category.items.map(({ icon: Icon, name, benefit }) => (
                <Card key={name} hover>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-600">
                    <Icon size={20} strokeWidth={2} />
                  </span>
                  <h3 className="mt-4 font-semibold text-ink-950">{name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-800/60">{benefit}</p>
                </Card>
              ))}
            </div>
          </Reveal>
        ))}
      </section>
    </div>
  );
}
