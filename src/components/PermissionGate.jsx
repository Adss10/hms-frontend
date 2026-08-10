import { usePermissions } from "../lib/usePermissions.js";

// Hides children the user isn't authorized to act on. This is a UX
// convenience only — the API is the real security boundary, and every
// endpoint this gates must independently enforce the same permission with
// @RequirePermission on the backend. Never rely on this component alone to
// protect anything.
//
// Usage:
//   <PermissionGate permission="PATIENT_DELETE"><DeleteButton /></PermissionGate>
//   <PermissionGate anyOf={["APPOINTMENT_VIEW_ALL", "APPOINTMENT_VIEW_OWN"]}>...</PermissionGate>
//   <PermissionGate allOf={["BILLING_READ", "BILLING_PAYMENT_COLLECT"]}>...</PermissionGate>
export default function PermissionGate({ permission, anyOf, allOf, fallback = null, children }) {
  const { has, hasAny, hasAll } = usePermissions();

  const allowed =
    (!permission || has(permission)) &&
    (!anyOf || hasAny(anyOf)) &&
    (!allOf || hasAll(allOf));

  return allowed ? children : fallback;
}
