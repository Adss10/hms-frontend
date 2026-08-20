import { useEntitlements } from "../lib/useEntitlements.js";

// Hides children a hospital's current plan doesn't include. Same UX-only
// caveat as PermissionGate.jsx — the API is the real boundary
// (EntitlementAspect, backend). Distinct from PermissionGate: this is
// about what the PLAN includes, not what the user's ROLE allows — the two
// checks are independent and both apply.
//
// Usage:
//   <FeatureGate feature={FEATURES.LABORATORY}><LabWidget /></FeatureGate>
export default function FeatureGate({ feature, fallback = null, children }) {
  const { hasFeature } = useEntitlements();
  return hasFeature(feature) ? children : fallback;
}
