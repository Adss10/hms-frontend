import { Navigate, Route, Routes } from "react-router-dom";
import DashboardLayout from "./components/layout/DashboardLayout.jsx";
import PlatformLayout from "./components/layout/PlatformLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import PermissionRoute from "./components/PermissionRoute.jsx";
import Login from "./pages/Login.jsx";
import SelectHospital from "./pages/SelectHospital.jsx";
import DashboardRouter from "./pages/dashboard/DashboardRouter.jsx";
import PlatformDashboard from "./pages/platform/PlatformDashboard.jsx";
import ComingSoon from "./pages/ComingSoon.jsx";
import PatientsPage from "./pages/patients/PatientsPage.jsx";
import PatientDetailPage from "./pages/patients/PatientDetailPage.jsx";
import DoctorsPage from "./pages/doctors/DoctorsPage.jsx";
import DoctorDetailPage from "./pages/doctors/DoctorDetailPage.jsx";
import StaffPage from "./pages/staff/StaffPage.jsx";
import StaffDetailPage from "./pages/staff/StaffDetailPage.jsx";
import AppointmentsPage from "./pages/appointments/AppointmentsPage.jsx";
import QueuePage from "./pages/appointments/QueuePage.jsx";
import DepartmentsPage from "./pages/departments/DepartmentsPage.jsx";
import UsersPage from "./pages/users/UsersPage.jsx";
import RolesPage from "./pages/roles/RolesPage.jsx";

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

// Admission / IPD
import AdmissionsPage from "./pages/admissions/AdmissionsPage.jsx";
import WardsPage from "./pages/admissions/WardsPage.jsx";
import AdmissionDetailPage from "./pages/admissions/AdmissionDetailPage.jsx";

// Nursing
import NursingPage from "./pages/nursing/NursingPage.jsx";

// Inventory
import InventoryPage from "./pages/inventory/InventoryPage.jsx";
import InventoryItemsPage from "./pages/inventory/InventoryItemsPage.jsx";
import InventoryItemDetailPage from "./pages/inventory/InventoryItemDetailPage.jsx";
import AssetsPage from "./pages/inventory/AssetsPage.jsx";
import AssetDetailPage from "./pages/inventory/AssetDetailPage.jsx";
import InventoryIssuePage from "./pages/inventory/InventoryIssuePage.jsx";

import { PERMISSIONS } from "./lib/permissions.js";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/select-hospital" element={<SelectHospital />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardRouter />} />

        <Route
          path="/patients"
          element={
            <PermissionRoute permission={PERMISSIONS.PATIENT_READ}>
              <PatientsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/patients/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.PATIENT_READ}>
              <PatientDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/doctors"
          element={
            <PermissionRoute permission={PERMISSIONS.DOCTOR_READ}>
              <DoctorsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/doctors/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.DOCTOR_READ}>
              <DoctorDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/staff"
          element={
            <PermissionRoute permission={PERMISSIONS.STAFF_READ}>
              <StaffPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/staff/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.STAFF_READ}>
              <StaffDetailPage />
            </PermissionRoute>
          }
        />
        {/* Department has no @RequirePermission on the backend today - see navigation.js */}
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route
          path="/appointments"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.APPOINTMENT_VIEW_ALL, PERMISSIONS.APPOINTMENT_VIEW_OWN]}>
              <AppointmentsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/queue"
          element={
            <PermissionRoute permission={PERMISSIONS.QUEUE_VIEW}>
              <QueuePage />
            </PermissionRoute>
          }
        />

        {/* Medical Records (Consultation + Prescription) */}
        <Route
          path="/records"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.CONSULTATION_READ, PERMISSIONS.PRESCRIPTION_READ]}>
              <MedicalRecordsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/consultations/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.CONSULTATION_READ}>
              <ConsultationDetailPage />
            </PermissionRoute>
          }
        />

        {/* Laboratory */}
        <Route
          path="/laboratory"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.LAB_TEST_READ, PERMISSIONS.LAB_ORDER_READ]}>
              <LaboratoryPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/lab-orders/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.LAB_ORDER_READ}>
              <LabOrderDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/consultations/:consultationId/lab-orders/new"
          element={
            <PermissionRoute permission={PERMISSIONS.LAB_ORDER_CREATE}>
              <LabOrderCreatePage />
            </PermissionRoute>
          }
        />

        {/* Pharmacy */}
        <Route
          path="/pharmacy"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.DRUG_READ, PERMISSIONS.PHARMACY_READ]}>
              <PharmacyPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/pharmacy/drugs"
          element={
            <PermissionRoute permission={PERMISSIONS.DRUG_READ}>
              <DrugsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/pharmacy/drugs/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.DRUG_READ}>
              <DrugDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/pharmacy/dispensing/:prescriptionId"
          element={
            <PermissionRoute permission={PERMISSIONS.PHARMACY_READ}>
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
            >
              <NursingPage />
            </PermissionRoute>
          }
        />

        {/* Billing */}
        <Route
          path="/billing"
          element={
            <PermissionRoute permission={PERMISSIONS.BILLING_READ}>
              <BillingPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/billing/invoices/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.BILLING_READ}>
              <InvoiceDetailPage />
            </PermissionRoute>
          }
        />

        {/* Admission / IPD */}
        <Route
          path="/admissions"
          element={
            <PermissionRoute permission={PERMISSIONS.ADMISSION_READ}>
              <AdmissionsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/admissions/wards"
          element={
            <PermissionRoute permission={PERMISSIONS.WARD_READ}>
              <WardsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/admissions/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.ADMISSION_READ}>
              <AdmissionDetailPage />
            </PermissionRoute>
          }
        />

        {/* Inventory */}
        <Route
          path="/inventory"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.INVENTORY_ITEM_READ, PERMISSIONS.ASSET_READ]}>
              <InventoryPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/items"
          element={
            <PermissionRoute permission={PERMISSIONS.INVENTORY_ITEM_READ}>
              <InventoryItemsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/items/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.INVENTORY_ITEM_READ}>
              <InventoryItemDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/assets"
          element={
            <PermissionRoute permission={PERMISSIONS.ASSET_READ}>
              <AssetsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/assets/:id"
          element={
            <PermissionRoute permission={PERMISSIONS.ASSET_READ}>
              <AssetDetailPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/inventory/issuance"
          element={
            <PermissionRoute anyOf={[PERMISSIONS.INVENTORY_ISSUE, PERMISSIONS.INVENTORY_VIEW_HISTORY]}>
              <InventoryIssuePage />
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
      </Route>

      <Route
        element={
          <ProtectedRoute variant="platform">
            <PlatformLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/platform" element={<PlatformDashboard />} />
        <Route
          path="/platform/hospitals"
          element={<ComingSoon title="Hospitals" description="Create, suspend, and manage tenant hospitals." />}
        />
        <Route
          path="/platform/subscriptions"
          element={<ComingSoon title="Subscriptions" description="Plans, subscriptions, and usage limits per hospital." />}
        />
        <Route
          path="/platform/users"
          element={<ComingSoon title="Platform Users" description="Platform-level operator accounts." />}
        />
        <Route
          path="/platform/audit"
          element={<ComingSoon title="Platform Audit" description="Cross-hospital platform activity log." />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
