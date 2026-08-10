import {
  LayoutDashboard,
  Users,
  Stethoscope,
  UserCog,
  Building2,
  CalendarClock,
  ListChecks,
  Activity,
  FlaskConical,
  Pill,
  Receipt,
  BedDouble,
  HeartPulse,
  Boxes,
  UserCircle,
  ShieldCheck,
} from "lucide-react";
import { PERMISSIONS } from "../lib/permissions.js";

// Every item's `permission`/`anyOf` must correspond to a real backend
// @RequirePermission on the page it links to — this list only decides what's
// *shown*, the API is what actually enforces access (see PermissionGate.jsx).
// Items with neither field are shown to every authenticated hospital user
// (e.g. Dashboard, Departments — the latter has no permission gate on the
// backend controller today).
export const NAV_GROUPS = [
  {
    label: null,
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Operations",
    items: [
      { to: "/patients", label: "Patients", icon: Users, permission: PERMISSIONS.PATIENT_READ },
      { to: "/doctors", label: "Doctors", icon: Stethoscope, permission: PERMISSIONS.DOCTOR_READ },
      { to: "/staff", label: "Staff", icon: UserCog, permission: PERMISSIONS.STAFF_READ },
      { to: "/departments", label: "Departments", icon: Building2 },
      {
        to: "/appointments",
        label: "Appointments",
        icon: CalendarClock,
        anyOf: [PERMISSIONS.APPOINTMENT_VIEW_ALL, PERMISSIONS.APPOINTMENT_VIEW_OWN],
      },
      { to: "/queue", label: "Queue", icon: ListChecks, permission: PERMISSIONS.QUEUE_VIEW },
    ],
  },
  {
    label: "Clinical",
    items: [
      {
        to: "/records",
        label: "Medical Records",
        icon: Activity,
        anyOf: [PERMISSIONS.CONSULTATION_READ, PERMISSIONS.PRESCRIPTION_READ],
      },
      {
        to: "/laboratory",
        label: "Laboratory",
        icon: FlaskConical,
        anyOf: [PERMISSIONS.LAB_TEST_READ, PERMISSIONS.LAB_ORDER_READ],
      },
      {
        to: "/pharmacy",
        label: "Pharmacy",
        icon: Pill,
        anyOf: [PERMISSIONS.DRUG_READ, PERMISSIONS.PHARMACY_READ],
      },
      { to: "/nursing", label: "Nursing", icon: HeartPulse, anyOf: [PERMISSIONS.VITALS_READ, PERMISSIONS.NURSING_NOTE_READ, PERMISSIONS.MEDICATION_ADMIN_READ] },
    ],
  },
  {
    label: "Business",
    items: [
      { to: "/billing", label: "Billing", icon: Receipt, permission: PERMISSIONS.BILLING_READ },
      { to: "/admissions", label: "Admissions", icon: BedDouble, permission: PERMISSIONS.ADMISSION_READ },
      { to: "/inventory", label: "Inventory", icon: Boxes, anyOf: [PERMISSIONS.INVENTORY_ITEM_READ, PERMISSIONS.ASSET_READ] },
    ],
  },
  {
    label: "Administration",
    items: [
      { to: "/users", label: "Users", icon: UserCircle, permission: PERMISSIONS.USER_READ },
      { to: "/roles", label: "Roles & Permissions", icon: ShieldCheck, permission: PERMISSIONS.ROLE_READ },
    ],
  },
];
