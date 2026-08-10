import { ShieldAlert } from "lucide-react";
import Card from "../components/ui/Card.jsx";

export default function Forbidden() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Card className="max-w-sm text-center">
        <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-accent-rose/10 text-accent-rose">
          <ShieldAlert size={22} />
        </span>
        <h1 className="text-lg font-bold">You don't have permission</h1>
        <p className="mt-1 text-sm text-ink-800/60">
          Your role doesn't include access to this page in the current hospital. Contact your hospital administrator
          if you believe this is a mistake.
        </p>
      </Card>
    </div>
  );
}
