import { useAuth } from "../../context/AuthContext.jsx";
import Card from "../../components/ui/Card.jsx";

export default function GenericDashboard() {
  const { session } = useAuth();
  const roles = session?.roles ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">
          {session?.hospitalName ?? "Your hospital"} · {roles.join(", ") || "Staff"}
        </p>
      </div>
      <Card>
        <p className="text-sm text-ink-800/60">
          A dashboard for your role isn't built yet - use the sidebar to get to what you need.
        </p>
      </Card>
    </div>
  );
}
