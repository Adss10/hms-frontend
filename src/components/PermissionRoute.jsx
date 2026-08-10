import Forbidden from "../pages/Forbidden.jsx";
import { usePermissions } from "../lib/usePermissions.js";

// Route-level counterpart to PermissionGate — wrap a route's element so
// navigating to a URL directly (not just clicking a hidden nav link) still
// shows a clear 403 instead of a broken/empty page. Same caveat as
// PermissionGate: this is UX, not security — the API call the page makes is
// what actually gets rejected if this check is ever wrong or bypassed.
export default function PermissionRoute({ permission, anyOf, children }) {
  const { has, hasAny } = usePermissions();

  const allowed = (!permission || has(permission)) && (!anyOf || hasAny(anyOf));

  return allowed ? children : <Forbidden />;
}
