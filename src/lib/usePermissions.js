import { useMemo } from "react";
import { useAuth } from "../context/AuthContext.jsx";

// Central place for "does the current user have permission X" logic, so no
// component has to reach into session.permissions / session.roles directly
// or hardcode a role name (see PermissionGate.jsx for the component form).
export function usePermissions() {
  const { session } = useAuth();
  const permissions = session?.permissions ?? [];

  return useMemo(
    () => ({
      permissions,
      has: (permission) => !permission || permissions.includes(permission),
      hasAny: (list) => !list?.length || list.some((p) => permissions.includes(p)),
      hasAll: (list) => !list?.length || list.every((p) => permissions.includes(p)),
      isPlatformAdmin: session?.userType === "PlatformAdmin",
    }),
    [permissions, session?.userType]
  );
}
