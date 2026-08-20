import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authApi from "../lib/auth";
import { tokenStore } from "../lib/apiClient";

const AuthContext = createContext(null);
const SESSION_META_KEY = "hms.sessionMeta";

// Small, non-sensitive slice of the session (names/ids, not permissions) so a
// hard refresh can show the right hospital/user immediately while /user/me
// confirms it in the background.
const sessionMetaStore = {
  get: () => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_META_KEY) || "null");
    } catch {
      return null;
    }
  },
  set: (meta) => localStorage.setItem(SESSION_META_KEY, JSON.stringify(meta)),
  clear: () => localStorage.removeItem(SESSION_META_KEY),
};

function toSession(loginResponse) {
  return {
    userId: loginResponse.userId,
    staffId: loginResponse.staffId,
    email: loginResponse.email,
    firstName: loginResponse.firstName,
    lastName: loginResponse.lastName,
    userType: loginResponse.userType,
    roles: loginResponse.roles ?? [],
    permissions: loginResponse.permissions ?? [],
    hospitalId: loginResponse.hospitalId ?? null,
    hospitalName: loginResponse.hospitalName ?? null,
    requiresHospitalSelection: !!loginResponse.requiresHospitalSelection,
    availableHospitals: loginResponse.availableHospitals ?? [],
  };
}

// POST /auth/select-hospital only returns the ONE hospital the caller just
// entered — it never repeats the full membership list (see
// AuthServiceImpl.buildScopedLoginResponse on the backend, which leaves
// availableHospitals unset). So the Hospital Switcher has nowhere else to
// read "what else can I switch to" from except what login originally
// reported. This snapshot is captured once (at login, or from a
// single-hospital user's own scoped session) and carried forward across
// switches and hard refreshes via sessionMetaStore. Known limitation: a
// membership granted to the user mid-session won't appear until they log
// out and back in — there is no backend endpoint yet that reports live
// membership state outside of login/select-hospital.
function toMemberships(session) {
  if (session.availableHospitals?.length) {
    return session.availableHospitals.map((h) => ({
      hospitalId: h.hospitalId,
      hospitalName: h.hospitalName,
      role: h.role ?? null,
    }));
  }
  if (session.hospitalId) {
    return [{ hospitalId: session.hospitalId, hospitalName: session.hospitalName, role: session.roles?.[0] ?? null }];
  }
  return [];
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rehydrating, setRehydrating] = useState(true);

  // On a hard refresh the token survives in localStorage but React state
  // doesn't — rebuild a minimal session from /user/me + permissions so the
  // person isn't bounced back to the login screen while their token is valid.
  useEffect(() => {
    let cancelled = false;
    async function rehydrate() {
      if (!tokenStore.get()) {
        setRehydrating(false);
        return;
      }
      const meta = sessionMetaStore.get();
      try {
        const [me, permissions] = await Promise.all([
          authApi.getCurrentUser(),
          authApi.getCurrentUserPermissions().catch(() => []),
        ]);
        if (cancelled) return;
        setSession((prev) => ({
          ...(prev ?? {}),
          userId: me.id,
          email: me.email,
          firstName: me.firstName,
          lastName: me.lastName,
          userType: me.userType,
          permissions: Array.isArray(permissions) ? permissions : prev?.permissions ?? [],
          roles: prev?.roles ?? meta?.roles ?? [],
          hospitalId: prev?.hospitalId ?? meta?.hospitalId ?? null,
          hospitalName: prev?.hospitalName ?? meta?.hospitalName ?? null,
          hospitalMemberships: prev?.hospitalMemberships ?? meta?.hospitalMemberships ?? [],
          requiresHospitalSelection: false,
        }));
      } catch {
        tokenStore.clear();
      } finally {
        if (!cancelled) setRehydrating(false);
      }
    }
    rehydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.login(email, password);
      tokenStore.set(res.token, res.refreshToken);
      const next = { ...toSession(res), hospitalMemberships: toMemberships(toSession(res)) };
      setSession(next);
      sessionMetaStore.set({
        hospitalId: next.hospitalId,
        hospitalName: next.hospitalName,
        roles: next.roles,
        hospitalMemberships: next.hospitalMemberships,
      });
      return next;
    } catch (err) {
      const message = err.response?.data?.statusMessage || "Couldn't sign in. Check your email and password.";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Switching hospitals always ends in a full page reload. There is no
  // query-cache library in this app to selectively invalidate, so the only
  // way to guarantee Hospital A's patients/appointments/dashboard data can
  // never flash on screen under Hospital B's context (Rule 6 of the
  // multi-tenant frontend spec) is to blow away every piece of in-memory
  // React/component state and re-mount the app from scratch. That reload is
  // triggered here, not left to each call site to remember — a switch that
  // forgets to reload is a tenant-isolation bug, not a UX nitpick.
  const chooseHospital = useCallback(
    async (hospitalId) => {
      setLoading(true);
      setError(null);
      try {
        const res = await authApi.selectHospital(hospitalId);
        tokenStore.set(res.token, res.refreshToken);
        const scoped = toSession(res);
        const memberships = session?.hospitalMemberships ?? toMemberships(scoped);
        sessionMetaStore.set({
          hospitalId: scoped.hospitalId,
          hospitalName: scoped.hospitalName,
          roles: scoped.roles,
          hospitalMemberships: memberships,
        });
        window.location.assign("/dashboard");
      } catch (err) {
        const message = err.response?.data?.statusMessage || "Couldn't switch hospitals. Try again.";
        setError(message);
        setLoading(false);
        throw err;
      }
    },
    [session?.hospitalMemberships]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setSession(null);
      sessionMetaStore.clear();
    }
  }, []);

  const isAuthenticated = !!tokenStore.get() && !!session && !session.requiresHospitalSelection;

  const value = useMemo(
    () => ({ session, isAuthenticated, loading, error, rehydrating, login, chooseHospital, logout, setError }),
    [session, isAuthenticated, loading, error, rehydrating, login, chooseHospital, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
