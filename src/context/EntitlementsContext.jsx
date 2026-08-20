import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { getMyEntitlements } from "../lib/api/subscription.js";

const EntitlementsContext = createContext(null);

// Nested inside AuthProvider (see main.jsx) - refetches GET /subscription/me
// whenever the logged-in hospital changes (login, hospital switch). No
// localStorage persistence like AuthContext's session snapshot - this is
// cheap to refetch and can go stale in ways that matter (a platform admin
// suspending the hospital mid-session), so always hitting the network on
// mount is the right default here, not an optimization to skip.
export function EntitlementsProvider({ children }) {
  const { session, isAuthenticated } = useAuth();
  const [entitlements, setEntitlements] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const reload = useCallback(() => {
    if (!isAuthenticated || !session?.hospitalId) {
      setEntitlements(null);
      return;
    }
    setLoading(true);
    setError(null);
    getMyEntitlements()
      .then(setEntitlements)
      .catch(() => setError("Couldn't load subscription details."))
      .finally(() => setLoading(false));
  }, [isAuthenticated, session?.hospitalId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(
    () => ({ entitlements, loading, error, reload }),
    [entitlements, loading, error, reload]
  );

  return <EntitlementsContext.Provider value={value}>{children}</EntitlementsContext.Provider>;
}

export function useEntitlementsContext() {
  const ctx = useContext(EntitlementsContext);
  if (!ctx) throw new Error("useEntitlementsContext must be used within an EntitlementsProvider");
  return ctx;
}
