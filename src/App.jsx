import { Navigate, Route, Routes } from "react-router-dom";
import DashboardLayout from "./components/layout/DashboardLayout.jsx";
import PlatformLayout from "./components/layout/PlatformLayout.jsx";
import PublicLayout from "./components/layout/PublicLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import PermissionRoute from "./components/PermissionRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import Login from "./pages/Login.jsx";
import RegisterHospital from "./pages/RegisterHospital.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import SelectHospital from "./pages/SelectHospital.jsx";
import DashboardRouter from "./pages/dashboard/DashboardRouter.jsx";
import Home from "./pages/public/Home.jsx";
import About from "./pages/public/About.jsx";
import Features from "./pages/public/Features.jsx";
import Demo from "./pages/public/Demo.jsx";
import Pricing from "./pages/public/Pricing.jsx";
import Contact from "./pages/public/Contact.jsx";
import GetStarted from "./pages/public/GetStarted.jsx";
import PlatformDashboard from "./pages/platform/PlatformDashboard.jsx";
import HospitalsPage from "./pages/platform/HospitalsPage.jsx";
import AuditPage from "./pages/platform/AuditPage.jsx";
import PlatformUsersPage from "./pages/platform/PlatformUsersPage.jsx";
import SubscriptionsPage from "./pages/platform/SubscriptionsPage.jsx";
import PatientsPage from "./pages/patients/PatientsPage.jsx";
import PatientDetailPage from "./pages/patients/PatientDetailPage.jsx";
import DoctorsPage from "./pages/doctors/DoctorsPage.jsx";
import DoctorDetailPage from "./pages/doctors/DoctorDetailPage.jsx";
import StaffPage from "./pages/staff/StaffPage.jsx";
import StaffDetailPage from "./pages/staff/StaffDetailPage.jsx";
import RosterPage from "./pages/staff/RosterPage.jsx";
import AppointmentsPage from "./pages/appointments/AppointmentsPage.jsx";
import QueuePage from "./pages/appointments/QueuePage.jsx";
import DepartmentsPage from "./pages/departments/DepartmentsPage.jsx";
import UsersPage from "./pages/users/UsersPage.jsx";
import RolesPage from "./pages/roles/RolesPage.jsx";
import MySubscriptionPage from "./pages/subscription/MySubscriptionPage.jsx";
import MyStaffInvites from "./pages/staff/MyStaffInvites.jsx";
import MySchedule from "./pages/staff/MySchedule.jsx";

// Medical Records (Consultation + Prescription)
import MedicalRecordsPage from "./pages/records/MedicalRecordsPage.jsx";
import ConsultationDetailPage from "./pages/records/ConsultationDetailPage.jsx";

// Laboratory
import LaboratoryPage from "./pages/laboratory/LaboratoryPage.jsx";
import LabOrderDetailPage from "./pages/laboratory/LabOrderDetailPage.jsx";
import LabOrderCreatePage from "./pages/laboratory/LabOrderCreatePage.jsx";

// Pharmacy
import PharmacyPage from "./pages/pharmacy/PharmacyPage.jsx";
import DrugsPage from "./pages/pharmacy/DrugsPage.jsx";
import DrugDetailPage from "./pages/pharmacy/DrugDetailPage.jsx";
import DispensingPage from "./pages/pharmacy/DispensingPage.jsx";

// Billing
import BillingPage from "./pages/billing/BillingPage.jsx";
import InvoiceDetailPage from "./pages/billing/InvoiceDetailPage.jsx";
import InsuranceClaimDetailPage from "./pages/billing/InsuranceClaimDetailPage.jsx";

// Admission / IPD
import AdmissionsPage from "./pages/admissions/AdmissionsPage.jsx";
import WardsPage from "./pages/admissions/WardsPage.jsx";
import AdmissionDetailPage from "./pages/admissions/AdmissionDetailPage.jsx";

// Nursing
import NursingPage from "./pages/nursing/NursingPage.jsx";

// Inventory
import InventoryPage from "./pages/inventory/InventoryPage.jsx";
import ReportsPage from "./pages/reports/ReportsPage.jsx";
import OperationalReportPage from "./pages/reports/OperationalReportPage.jsx";
import FinancialReportPage from "./pages/reports/FinancialReportPage.jsx";
import ExportsPage from "./pages/reports/ExportsPage.jsx";
import InventoryItemsPage from "./pages/inventory/InventoryItemsPage.jsx";
import InventoryItemDetailPage from "./pages/inventory/InventoryItemDetailPage.jsx";
import AssetsPage from "./pages/inventory/AssetsPage.jsx";
import AssetDetailPage from "./pages/inventory/AssetDetailPage.jsx";
import InventoryIssuePage from "./pages/inventory/InventoryIssuePage.jsx";

import { PERMISSIONS } from "./lib/permissions.js";
import { FEATURES } from "./lib/features.js";

// Unknown URL: send a logged-in user back to their dashboard, an anonymous
// visitor to the public home page - the old behavior (always "/") stopped
// making sense once "/" became the marketing site instead of the dashboard.
// Must wait for rehydrating like ProtectedRoute does - a hard page load
// (typed URL, bookmark) starts isAuthenticated at false until the token in
// localStorage is checked, so deciding before that finishes would bounce a
// genuinely logged-in user to the public site instead of their dashboard.
function CatchAllRedirect() {
  const { isAuthenticated, rehydrating } = useAuth();
  if (rehydrating) return null;
  return <Navigate to={isAuthenticated ? "/dashboard" : "/"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/features" element={<Features />} />
        <Route path="/demo" element={<Demo />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/get-started" element={<GetStarted />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register-hospital" element={<RegisterHospital />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/select-hospital" element={<SelectHospital />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardRouter />} />

        <Route
          path="/patients"
          element={
            <PermissionRoute permission={PERMISSIONS.PATIENT_READ} feature={FEATURES.PATIENTS}>
              <PatientsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/patients/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.PATIENT_READ} feature={FEATURES.PATIENTS}>
              <PatientDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/doctors"
          element={
            <PermissionRoute permission={PERMISSIONS.DOCTOR_READ} feature={FEATURES.STAFF_MGMT}>
              <DoctorsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/doctors/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.DOCTOR_READ} feature={FEATURES.STAFF_MGMT}>
              <DoctorDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/staff"
          element={
            <PermissionRoute permission={PERMISSIONS.STAFF_READ} feature={FEATURES.STAFF_MGMT}>
              <StaffPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/staff/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.STAFF_READ} feature={FEATURES.STAFF_MGMT}>
              <StaffDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/roster"
          element={
            <PermissionRoute permission={PERMISSIONS.SCHEDULE_VIEW_ALL} feature={FEATURES.STAFF_MGMT}>
              <RosterPage />
            </PermissionRoute>
          }
        />
        {/* Department has no @RequirePermission on the backend today - see navigation.js */}
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route
          path="/appointments"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.APPOINTMENT_VIEW_ALL, PERMISSIONS.APPOINTMENT_VIEW_OWN]} feature={FEATURES.APPOINTMENTS}>
              <AppointmentsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/queue"
          element={
            <PermissionRoute permission={PERMISSIONS.QUEUE_VIEW} feature={FEATURES.APPOINTMENTS}>
              <QueuePage />
            </PermissionRoute>
          }
        />

        {/* Medical Records (Consultation + Prescription) */}
        <Route
          path="/records"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.CONSULTATION_READ, PERMISSIONS.PRESCRIPTION_READ]} feature={FEATURES.CONSULTATION}>
              <MedicalRecordsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/consultations/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.CONSULTATION_READ} feature={FEATURES.CONSULTATION}>
              <ConsultationDetailPage />
            </PermissionRoute>
          }
        />

        {/* Laboratory */}
        <Route
          path="/laboratory"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.LAB_TEST_READ, PERMISSIONS.LAB_ORDER_READ]} feature={FEATURES.LABORATORY}>
              <LaboratoryPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/lab-orders/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.LAB_ORDER_READ} feature={FEATURES.LABORATORY}>
              <LabOrderDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/consultations/:consultationId/lab-orders/new"
          element={
            <PermissionRoute permission={PERMISSIONS.LAB_ORDER_CREATE} feature={FEATURES.LABORATORY}>
              <LabOrderCreatePage />
            </PermissionRoute>
          }
        />

        {/* Pharmacy */}
        <Route
          path="/pharmacy"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.DRUG_READ, PERMISSIONS.PHARMACY_READ]} feature={FEATURES.PHARMACY}>
              <PharmacyPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/pharmacy/drugs"
          element={
            <PermissionRoute permission={PERMISSIONS.DRUG_READ} feature={FEATURES.PHARMACY}>
              <DrugsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/pharmacy/drugs/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.DRUG_READ} feature={FEATURES.PHARMACY}>
              <DrugDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/pharmacy/dispensing/:prescriptionId"
          element={
            <PermissionRoute permission={PERMISSIONS.PHARMACY_READ} feature={FEATURES.PHARMACY}>
              <DispensingPage />
            </PermissionRoute>
          }
        />

        {/* Nursing (VitalsRead etc. all also feed AdmissionNursingSection, embedded in AdmissionDetailPage below) */}
        <Route
          path="/nursing"
          element={
            <PermissionRoute
              anyOf={[PERMISSIONS.VITALS_READ, PERMISSIONS.NURSING_NOTE_READ, PERMISSIONS.MEDICATION_ADMIN_READ]}
              feature={FEATURES.NURSING}
            >
              <NursingPage />
            </PermissionRoute>
          }
        />

        {/* Billing */}
        <Route
          path="/billing"
          element={
            <PermissionRoute permission={PERMISSIONS.BILLING_READ} feature={FEATURES.BILLING}>
              <BillingPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/billing/invoices/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.BILLING_READ} feature={FEATURES.BILLING}>
              <InvoiceDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/billing/claims/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.INSURANCE_CLAIM_READ} feature={FEATURES.INSURANCE}>
              <InsuranceClaimDetailPage />
            </PermissionRoute>
          }
        />

        {/* Admission / IPD */}
        <Route
          path="/admissions"
          element={
            <PermissionRoute permission={PERMISSIONS.ADMISSION_READ} feature={FEATURES.ADMISSIONS}>
              <AdmissionsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/admissions/wards"
          element={
            <PermissionRoute permission={PERMISSIONS.WARD_READ} feature={FEATURES.ADMISSIONS}>
              <WardsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/admissions/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.ADMISSION_READ} feature={FEATURES.ADMISSIONS}>
              <AdmissionDetailPage />
            </PermissionRoute>
          }
        />

        {/* Inventory */}
        <Route
          path="/inventory"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.INVENTORY_ITEM_READ, PERMISSIONS.ASSET_READ]} feature={FEATURES.INVENTORY}>
              <InventoryPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/items"
          element={
            <PermissionRoute permission={PERMISSIONS.INVENTORY_ITEM_READ} feature={FEATURES.INVENTORY}>
              <InventoryItemsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/items/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.INVENTORY_ITEM_READ} feature={FEATURES.INVENTORY}>
              <InventoryItemDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/assets"
          element={
            <PermissionRoute permission={PERMISSIONS.ASSET_READ} feature={FEATURES.INVENTORY}>
              <AssetsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/assets/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.ASSET_READ} feature={FEATURES.INVENTORY}>
              <AssetDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/issuance"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.INVENTORY_ISSUE, PERMISSIONS.INVENTORY_VIEW_HISTORY]} feature={FEATURES.INVENTORY}>
              <InventoryIssuePage />
            </PermissionRoute>
          }
        />

        {/* Reports */}
        <Route
          path="/reports"
          element={
            <PermissionRoute permission={PERMISSIONS.REPORTS_VIEW} feature={FEATURES.REPORTS}>
              <ReportsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/reports/operational"
          element={
            <PermissionRoute permission={PERMISSIONS.REPORTS_VIEW} feature={FEATURES.REPORTS}>
              <OperationalReportPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/reports/financial"
          element={
            <PermissionRoute permission={PERMISSIONS.REPORTS_VIEW} feature={FEATURES.REPORTS}>
              <FinancialReportPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/reports/exports"
          element={
            <PermissionRoute permission={PERMISSIONS.REPORTS_EXPORT} feature={FEATURES.REPORTS}>
              <ExportsPage />
            </PermissionRoute>
          }
        />

        <Route
          path="/users"
          element={
            <PermissionRoute permission={PERMISSIONS.USER_READ}>
              <UsersPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/roles"
          element={
            <PermissionRoute permission={PERMISSIONS.ROLE_READ}>
              <RolesPage />
            </PermissionRoute>
          }
        />
        {/* No permission/feature gate - reachable at every access level, mirrors GET /subscription/me */}
        <Route path="/subscription" element={<MySubscriptionPage />} />
        {/* No permission/feature gate - self-service, mirrors GET /staff/invites/me */}
        <Route path="/staff-invites" element={<MyStaffInvites />} />
        {/* No permission/feature gate - self-service, mirrors GET /schedule/me */}
        <Route path="/my-schedule" element={<MySchedule />} />
      </Route>

      <Route
        element={
          <ProtectedRoute variant="platform">
            <PlatformLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/platform" element={<PlatformDashboard />} />
        <Route path="/platform/hospitals" element={<HospitalsPage />} />
        <Route path="/platform/subscriptions" element={<SubscriptionsPage />} />
        <Route path="/platform/users" element={<PlatformUsersPage />} />
        <Route path="/platform/audit" element={<AuditPage />} />
      </Route>

      <Route path="*" element={<CatchAllRedirect />} />
    </Routes>
  );
}
