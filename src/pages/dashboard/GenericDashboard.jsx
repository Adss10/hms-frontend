import { useAuth } from "../../context/AuthContext.jsx";
import Card from "../../components/ui/Card.jsx";

// Pharmacist/Lab Technician/Radiologist/Billing don't have a dedicated
// dashboard because their domains aren't built on the backend yet - there's
// no prescription, lab-order, imaging-order, or billing/invoice API to read
// from (billing has DB tables from an early migration, but no controller
// exposes them). Showing invented numbers here would be worse than showing
// nothing, so this states the gap plainly instead.
const ROLE_NOTES = {
  Pharmacist: "There's no pharmacy/prescription module on the backend yet, so there's nothing real to show here.",
  LabTechnician: "There's no lab-order module on the backend yet, so there's nothing real to show here.",
  Radiologist: "There's no imaging/radiology module on the backend yet, so there's nothing real to show here.",
  Billing: "Billing has database tables (invoices, payments, insurance claims) but no API exposes them yet, so there's nothing real to show here.",
};

export default function GenericDashboard() {
  const { session } = useAuth();
  const roles = session?.roles ?? [];
  const note = roles.map((r) => ROLE_NOTES[r]).find(Boolean);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">
          {session?.hospitalName ?? "Your hospital"} · {roles.join(", ") || "Staff"}
        </p>
      </div>
      <Card>
        <p className="text-sm text-ink-800/60">
          {note ?? "A dashboard for your role isn't built yet - use the sidebar to get to what you need."}
        </p>
      </Card>
    </div>
  );
}
