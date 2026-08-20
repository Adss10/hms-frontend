import {
  LayoutDashboard,
  Users,
  Stethoscope,
  UserCog,
  Building2,
  CalendarClock,
  CalendarDays,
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
  BarChart3,
  CreditCard,
} from "lucide-react";
import { PERMISSIONS } from "../lib/permissions.js";
import { FEATURES } from "../lib/features.js";

// Every item's `permission`/`anyOf` must correspond to a real backend
// @RequirePermission on the page it links to — this list only decides what's
// *shown*, the API is what actually enforces access (see PermissionGate.jsx).
// Items with neither field are shown to every authenticated hospital user
// (e.g. Dashboard).
//
// `feature` is a second, independent gate — which plan feature this page
// maps to (see V49__create_feature_catalogue.sql). Unlike `permission`/
// `anyOf`, a feature-gated item is never hidden by Sidebar.jsx — it's
// rendered locked with an upgrade affordance instead, since "you can't see
// this because your ROLE doesn't allow it" and "your PLAN doesn't include
// this" are different situations that call for different UI. Items with
// no `feature` map to CORE (never gated) — Departments/Users/Roles.
export const NAV_GROUPS = [
  {
    label: null,
    items: [{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Operations",
    items: [
      { to: "/patients", label: "Patients", icon: Users, permission: PERMISSIONS.PATIENT_READ, feature: FEATURES.PATIENTS },
      { to: "/doctors", label: "Doctors", icon: Stethoscope, permission: PERMISSIONS.DOCTOR_READ, feature: FEATURES.STAFF_MGMT },
      { to: "/staff", label: "Staff", icon: UserCog, permission: PERMISSIONS.STAFF_READ, feature: FEATURES.STAFF_MGMT },
      { to: "/roster", label: "Roster", icon: CalendarDays, permission: PERMISSIONS.SCHEDULE_VIEW_ALL, feature: FEATURES.STAFF_MGMT },
      {
        to: "/departments",
        label: "Departments",
        icon: Building2,
        anyOf: [PERMISSIONS.DEPARTMENT_CREATE, PERMISSIONS.DEPARTMENT_UPDATE, PERMISSIONS.DEPARTMENT_DELETE],
      },
      {
        to: "/appointments",
        label: "Appointments",
        icon: CalendarClock,
        anyOf: [PERMISSIONS.APPOINTMENT_VIEW_ALL, PERMISSIONS.APPOINTMENT_VIEW_OWN],
        feature: FEATURES.APPOINTMENTS,
      },
      { to: "/queue", label: "Queue", icon: ListChecks, permission: PERMISSIONS.QUEUE_VIEW, feature: FEATURES.APPOINTMENTS },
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
        feature: FEATURES.CONSULTATION,
      },
      {
        to: "/laboratory",
        label: "Laboratory",
        icon: FlaskConical,
        anyOf: [PERMISSIONS.LAB_TEST_READ, PERMISSIONS.LAB_ORDER_READ],
        feature: FEATURES.LABORATORY,
      },
      {
        to: "/pharmacy",
        label: "Pharmacy",
        icon: Pill,
        anyOf: [PERMISSIONS.DRUG_READ, PERMISSIONS.PHARMACY_READ],
        feature: FEATURES.PHARMACY,
      },
      {
        to: "/nursing",
        label: "Nursing",
        icon: HeartPulse,
        anyOf: [PERMISSIONS.VITALS_READ, PERMISSIONS.NURSING_NOTE_READ, PERMISSIONS.MEDICATION_ADMIN_READ],
        feature: FEATURES.NURSING,
      },
    ],
  },
  {
    label: "Business",
    items: [
      { to: "/billing", label: "Billing", icon: Receipt, permission: PERMISSIONS.BILLING_READ, feature: FEATURES.BILLING },
      { to: "/admissions", label: "Admissions", icon: BedDouble, permission: PERMISSIONS.ADMISSION_READ, feature: FEATURES.ADMISSIONS },
      {
        to: "/inventory",
        label: "Inventory",
        icon: Boxes,
        anyOf: [PERMISSIONS.INVENTORY_ITEM_READ, PERMISSIONS.ASSET_READ],
        feature: FEATURES.INVENTORY,
      },
      { to: "/reports", label: "Reports", icon: BarChart3, permission: PERMISSIONS.REPORTS_VIEW, feature: FEATURES.REPORTS },
    ],
  },
  {
    label: "Administration",
    items: [
      { to: "/users", label: "Users", icon: UserCircle, permission: PERMISSIONS.USER_READ },
      { to: "/roles", label: "Roles & Permissions", icon: ShieldCheck, permission: PERMISSIONS.ROLE_READ },
      // No permission/feature gate - every hospital user can see their own plan and billing status.
      { to: "/subscription", label: "Subscription", icon: CreditCard },
    ],
  },
];
