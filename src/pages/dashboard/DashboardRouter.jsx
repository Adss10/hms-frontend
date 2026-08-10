import { useAuth } from "../../context/AuthContext.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import DoctorDashboard from "./DoctorDashboard.jsx";
import ReceptionistDashboard from "./ReceptionistDashboard.jsx";
import NurseDashboard from "./NurseDashboard.jsx";
import GenericDashboard from "./GenericDashboard.jsx";

// A user's `roles` can contain more than one role name - priority order
// picks the most specific dashboard first. Admin/Super Admin land on the
// hospital-wide Admin view; Pharmacist/LabTechnician/Radiologist/Billing
// fall back to GenericDashboard, which explains why (see its ROLE_NOTES)
// rather than showing fabricated numbers. Platform Admin never reaches this
// component at all - ProtectedRoute redirects that session to /platform's
// own PlatformDashboard before the "/" route (and this router) ever renders.
export default function DashboardRouter() {
  const { session } = useAuth();
  const roles = session?.roles ?? [];

  if (roles.includes("Doctor")) return <DoctorDashboard />;
  if (roles.includes("Receptionist")) return <ReceptionistDashboard />;
  if (roles.includes("Nurse")) return <NurseDashboard />;
  if (roles.some((r) => ["Admin", "Super Admin"].includes(r))) return <AdminDashboard />;
  return <GenericDashboard />;
}
