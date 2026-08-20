import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

// variant="hospital" (default) protects the hospital-operations shell;
// variant="platform" protects the platform-operator shell. The two are
// deliberately separate security/navigation boundaries (spec §8/§68) - a
// Platform Admin has no Staff row or hospital-scoped permissions at all, and
// a hospital user (however senior) has no platform-level authorization, so
// each variant redirects the other away rather than rendering a shared
// layout with hidden pieces.
export default function ProtectedRoute({ children, variant = "hospital" }) {
  const { isAuthenticated, rehydrating, session } = useAuth();

  if (rehydrating) {
    return (
      <div className="grid h-screen place-items-center bg-surface text-ink-800">
        <p className="text-sm font-medium">Loading your workspace…</p>
      </div>
    );
  }

  const isPlatformAdmin = session?.userType === "PlatformAdmin";

  if (variant === "platform") {
    if (!isAuthenticated) {
      return <Navigate to="/login" replace />;
    }
    if (!isPlatformAdmin) {
      return <Navigate to="/dashboard" replace />;
    }
    return children;
  }

  if (session?.requiresHospitalSelection) {
    return <Navigate to="/select-hospital" replace />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isPlatformAdmin) {
    return <Navigate to="/platform" replace />;
  }

  return children;
}
