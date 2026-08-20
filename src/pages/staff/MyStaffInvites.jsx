import { useEffect, useState } from "react";
import { Building2, Check, X } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import { acceptStaffInvite, declineStaffInvite, listMyStaffInvites } from "../../lib/api/staff.js";

export default function MyStaffInvites() {
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actingOn, setActingOn] = useState(null);
  const [actionError, setActionError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    listMyStaffInvites()
      .then(setInvites)
      .catch(() => setError("Couldn't load your invites."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function respond(invite, accept) {
    setActingOn(invite.id);
    setActionError(null);
    try {
      if (accept) await acceptStaffInvite(invite.id);
      else await declineStaffInvite(invite.id);
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't respond to this invite.");
    } finally {
      setActingOn(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Staff invites</h1>
        <p className="text-sm text-ink-800/60">
          Hospitals that want to add your account as staff will show up here — nothing takes effect until you accept.
        </p>
      </div>

      {actionError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{actionError}</p> : null}

      <Card>
        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading invites…</p>
        ) : invites.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No pending invites.</p>
        ) : (
          <ul className="space-y-3">
            {invites.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink-950/10 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                    <Building2 size={16} />
                  </span>
                  <div>
                    <p className="font-medium text-ink-950">{invite.hospitalName}</p>
                    <p className="text-xs text-ink-800/50">
                      {invite.departmentName} · {invite.designationName}
                      {invite.roleNames?.length ? ` · ${invite.roleNames.join(", ")}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => respond(invite, true)}
                    disabled={actingOn === invite.id}
                    className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                  >
                    <Check size={14} /> Accept
                  </button>
                  <button
                    onClick={() => respond(invite, false)}
                    disabled={actingOn === invite.id}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted disabled:opacity-60"
                  >
                    <X size={14} /> Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
