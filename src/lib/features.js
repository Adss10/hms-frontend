// Mirrors ghm.hms — the feature catalogue seeded in V49__create_feature_
// catalogue.sql, keyed by the same feature_code every plan_feature row
// and GET /subscription/me's `features` array use. CORE isn't listed
// here — it's never gated (see EntitlementServiceImpl), so nothing in
// the frontend ever needs to check for it.
export const FEATURES = {
  PATIENTS: "PATIENTS",
  APPOINTMENTS: "APPOINTMENTS",
  STAFF_MGMT: "STAFF_MGMT",
  CONSULTATION: "CONSULTATION",
  CONSENT: "CONSENT",
  FEEDBACK: "FEEDBACK",
  BILLING: "BILLING",
  REPORTS: "REPORTS",
  LABORATORY: "LABORATORY",
  PHARMACY: "PHARMACY",
  RADIOLOGY: "RADIOLOGY",
  ADMISSIONS: "ADMISSIONS",
  NURSING: "NURSING",
  INVENTORY: "INVENTORY",
  EMERGENCY: "EMERGENCY",
  INSURANCE: "INSURANCE",
};

// Human-readable labels for MySubscriptionPage's feature list — not every
// FEATURES entry has a nav item (CONSENT/FEEDBACK/RADIOLOGY/EMERGENCY
// aren't wired to any page yet), so this can't just reuse navigation.js.
export const FEATURE_LABELS = {
  PATIENTS: "Patients",
  APPOINTMENTS: "Appointments",
  STAFF_MGMT: "Staff Management",
  CONSULTATION: "Medical Records",
  CONSENT: "Consent",
  FEEDBACK: "Feedback",
  BILLING: "Billing",
  REPORTS: "Reports",
  LABORATORY: "Laboratory",
  PHARMACY: "Pharmacy",
  RADIOLOGY: "Radiology",
  ADMISSIONS: "Admissions",
  NURSING: "Nursing",
  INVENTORY: "Inventory",
  EMERGENCY: "Emergency",
  INSURANCE: "Insurance Claims",
};
