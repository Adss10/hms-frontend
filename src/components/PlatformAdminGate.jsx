import { usePermissions } from "../lib/usePermissions.js";

// Platform Admin has no Staff row and no permissions array to check (see
// AuthServiceImpl.issuePlatformAdminTokens on the backend) — its
// authorization is a distinct userType check, not a permission lookup.
// Kept as its own gate rather than folded into PermissionGate so that
// distinction stays visible at every call site.
export default function PlatformAdminGate({ fallback = null, children }) {
  const { isPlatformAdmin } = usePermissions();
  return isPlatformAdmin ? children : fallback;
}
