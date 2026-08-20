import Forbidden from "../pages/Forbidden.jsx";
import FeatureLocked from "../pages/FeatureLocked.jsx";
import { usePermissions } from "../lib/usePermissions.js";
import { useEntitlements } from "../lib/useEntitlements.js";

// Route-level counterpart to PermissionGate/FeatureGate — wrap a route's
// element so navigating to a URL directly (not just clicking a hidden/
// locked nav link) still shows a clear reason instead of a broken/empty
// page. Same caveat as PermissionGate: this is UX, not security — the API
// call the page makes is what actually gets rejected if this check is
// ever wrong or bypassed.
//
// feature is checked BEFORE permission, matching the backend's own order
// (EntitlementAspect @Order(1) runs before PermissionAspect @Order(2)) -
// a hospital locked out by plan should see "upgrade your plan", not the
// actively-wrong "ask your admin" message, even if they'd also fail the
// permission check.
export default function PermissionRoute({ permission, anyOf, feature, children }) {
  const { has, hasAny } = usePermissions();
  const { hasFeature } = useEntitlements();

  if (feature && !hasFeature(feature)) return <FeatureLocked />;

  const allowed = (!permission || has(permission)) && (!anyOf || hasAny(anyOf));
  return allowed ? children : <Forbidden />;
}
