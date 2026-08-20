import { useNavigate } from "react-router-dom";
import { Activity, DollarSign, Download } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { PERMISSIONS } from "../../lib/permissions.js";

// Landing hub for the Reports module - mirrors InventoryPage.jsx's
// card-hub style rather than inventing a tab-switcher, since that's the
// established pattern for this frontend's multi-section features.
export default function ReportsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const sections = [
    {
      to: "/reports/operational",
      icon: Activity,
      title: "Operational",
      description: "Appointment volume, bed occupancy, staff utilization, and patient registration trends.",
      visible: can(PERMISSIONS.REPORTS_VIEW),
    },
    {
      to: "/reports/financial",
      icon: DollarSign,
      title: "Financial",
      description: "Revenue over time, payment method breakdown, outstanding balance, and collections.",
      visible: can(PERMISSIONS.REPORTS_VIEW),
    },
    {
      to: "/reports/exports",
      icon: Download,
      title: "Exports",
      description: "Download raw patient, appointment, prescription, lab order, or invoice data as CSV.",
      visible: can(PERMISSIONS.REPORTS_EXPORT),
    },
  ].filter((s) => s.visible);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-ink-800/60">Operational and financial dashboards, plus raw data exports.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {sections.map((s) => (
          <button key={s.to} onClick={() => navigate(s.to)} className="text-left">
            <Card className="flex h-full items-start gap-3 transition hover:shadow-pop">
              <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                <s.icon size={20} />
              </span>
              <div>
                <p className="font-semibold text-ink-950">{s.title}</p>
                <p className="mt-0.5 text-sm text-ink-800/60">{s.description}</p>
              </div>
            </Card>
          </button>
        ))}
      </div>
    </div>
  );
}
