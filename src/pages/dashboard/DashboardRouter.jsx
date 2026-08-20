import { useAuth } from "../../context/AuthContext.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import DoctorDashboard from "./DoctorDashboard.jsx";
import ReceptionistDashboard from "./ReceptionistDashboard.jsx";
import NurseDashboard from "./NurseDashboard.jsx";
import PharmacistDashboard from "./PharmacistDashboard.jsx";
import LabTechnicianDashboard from "./LabTechnicianDashboard.jsx";
import RadiologistDashboard from "./RadiologistDashboard.jsx";
import BillingDashboard from "./BillingDashboard.jsx";
import GenericDashboard from "./GenericDashboard.jsx";

// A user's `roles` can contain more than one role name - priority order
// picks the most specific dashboard first. Admin/Super Admin land on the
// hospital-wide Admin view. Every operational role now has a real
// dashboard; GenericDashboard is only reached by a role with no dashboard
// built for it at all. Platform Admin never reaches this component at all -
// ProtectedRoute redirects that session to /platform's own
// PlatformDashboard before the "/dashboard" route (and this router) ever renders.
export default function DashboardRouter() {
  const { session } = useAuth();
  const roles = session?.roles ?? [];

  if (roles.includes("Doctor")) return <DoctorDashboard />;
  if (roles.includes("Receptionist")) return <ReceptionistDashboard />;
  if (roles.includes("Nurse")) return <NurseDashboard />;
  if (roles.includes("Pharmacist")) return <PharmacistDashboard />;
  if (roles.includes("LabTechnician")) return <LabTechnicianDashboard />;
  if (roles.includes("Radiologist")) return <RadiologistDashboard />;
  if (roles.includes("Billing")) return <BillingDashboard />;
  if (roles.some((r) => ["Admin", "Super Admin"].includes(r))) return <AdminDashboard />;
  return <GenericDashboard />;
}
