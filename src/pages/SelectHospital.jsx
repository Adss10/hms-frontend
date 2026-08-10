import { useNavigate } from "react-router-dom";
import { Building2 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function SelectHospital() {
  const { session, chooseHospital, loading, error } = useAuth();
  const navigate = useNavigate();

  if (!session?.availableHospitals?.length) {
    navigate("/login", { replace: true });
    return null;
  }

  async function handleSelect(hospitalId) {
    try {
      // chooseHospital does a full page navigation/reload itself on success
      // (see AuthContext) so control never really returns here on the happy
      // path — only the error case matters.
      await chooseHospital(hospitalId);
    } catch {
      // error surfaced via useAuth().error
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4">
      <div className="w-full max-w-md">
        <h1 className="mb-1 text-center text-xl font-bold">Select a hospital</h1>
        <p className="mb-6 text-center text-sm text-ink-800/60">
          You're assigned to more than one hospital. Choose which one to manage.
        </p>

        <div className="space-y-3">
          {session.availableHospitals.map((h) => (
            <button
              key={h.hospitalId}
              disabled={loading}
              onClick={() => handleSelect(h.hospitalId)}
              className="flex w-full items-center gap-3 rounded-xl2 bg-surface-card p-4 text-left shadow-card transition hover:shadow-pop disabled:opacity-60"
            >
              <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <Building2 size={20} />
              </span>
              <span>
                <span className="block font-semibold">{h.hospitalName}</span>
                {h.role ? <span className="block text-xs text-ink-800/50">{h.role}</span> : null}
              </span>
            </button>
          ))}
        </div>

        {error ? <p className="mt-4 text-center text-sm text-accent-rose">{error}</p> : null}
      </div>
    </div>
  );
}
