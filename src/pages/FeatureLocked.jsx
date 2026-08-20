import { Lock } from "lucide-react";
import Card from "../components/ui/Card.jsx";

// Route-level counterpart to Forbidden.jsx, but for a plan-gated feature
// rather than a role-gated one — the two are different problems with
// different fixes (upgrade the plan vs. ask an admin for a permission),
// so they get different pages instead of one message trying to cover
// both. See PermissionRoute.jsx's `feature` prop.
export default function FeatureLocked() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Card className="max-w-sm text-center">
        <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
          <Lock size={22} />
        </span>
        <h1 className="text-lg font-bold">Not included in your plan</h1>
        <p className="mt-1 text-sm text-ink-800/60">
          This feature isn't part of your hospital's current plan. Upgrade your plan to unlock it, or contact your
          platform administrator.
        </p>
      </Card>
    </div>
  );
}
