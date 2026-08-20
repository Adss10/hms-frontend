import { useMemo } from "react";
import { useEntitlementsContext } from "../context/EntitlementsContext.jsx";

// Central place for "is feature X included in this hospital's plan" logic,
// mirroring usePermissions.js's shape exactly (see PermissionGate.jsx for
// the entitlements equivalent, FeatureGate.jsx).
export function useEntitlements() {
  const { entitlements, loading, error, reload } = useEntitlementsContext();
  const features = entitlements?.features ?? [];

  return useMemo(
    () => ({
      entitlements,
      loading,
      error,
      reload,
      hasFeature: (feature) => !feature || features.includes(feature),
      accessLevel: entitlements?.accessLevel ?? null,
      isReadOnly: entitlements?.accessLevel === "READ_ONLY" || entitlements?.accessLevel === "NO_SUBSCRIPTION",
      billingBanner: entitlements?.billingBanner ?? null,
    }),
    [entitlements, loading, error, reload, features]
  );
}
