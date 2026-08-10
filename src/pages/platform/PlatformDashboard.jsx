import { useAuth } from "../../context/AuthContext.jsx";
import Card from "../../components/ui/Card.jsx";

// Deliberately not wired to GET /hospital yet for summary counts: that
// endpoint is gated by @RequirePermission(HOSPITAL_READ) on the backend,
// and a Platform Admin has no Staff row and therefore no permissions array
// at all (see AuthServiceImpl.issuePlatformAdminTokens) - so today that call
// would always 403 for the very user this page is for. Flagged to fix on
// the backend before building this out with real hospital/subscription data.
export default function PlatformDashboard() {
  const { session } = useAuth();

  return (
    <div className="space-y-1">
      <h1 className="text-2xl font-bold">Welcome, {session?.firstName ?? "Platform Admin"}</h1>
      <p className="mb-4 text-sm text-ink-800/60">Platform-wide tenant management, separate from any hospital's data.</p>

      <Card className="mt-4">
        <p className="text-sm text-ink-800/60">
          Hospital, subscription, and platform-user management aren't built yet — this shell (separate layout,
          separate navigation, separate auth boundary from hospital admins) is ready for them.
        </p>
      </Card>
    </div>
  );
}
