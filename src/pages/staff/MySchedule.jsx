import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { Building2, Check, X } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { acceptShift, declineShift, listMyShifts } from "../../lib/api/schedule.js";

const STATUS_TONE = { PENDING: "amber", ACCEPTED: "brand", DECLINED: "muted" };
const SHIFT_TONE = { Morning: "brand", Evening: "amber", Night: "muted", OnCall: "rose" };

export default function MySchedule() {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actingOn, setActingOn] = useState(null);
  const [actionError, setActionError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    listMyShifts()
      .then(setShifts)
      .catch(() => setError("Couldn't load your schedule."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function respond(shift, accept) {
    setActingOn(shift.id);
    setActionError(null);
    try {
      if (accept) await acceptShift(shift.id);
      else await declineShift(shift.id);
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || "Couldn't respond to this shift.");
    } finally {
      setActingOn(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My schedule</h1>
        <p className="text-sm text-ink-800/60">
          Shifts assigned to you, across every hospital you work at. New shifts need your acceptance before they're final.
        </p>
      </div>

      {actionError ? <p className="rounded-lg bg-accent-rose/10 px-4 py-2.5 text-sm text-accent-rose">{actionError}</p> : null}

      <Card>
        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading schedule…</p>
        ) : shifts.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No shifts scheduled.</p>
        ) : (
          <ul className="space-y-3">
            {shifts.map((shift) => (
              <li
                key={shift.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink-950/10 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                    <Building2 size={16} />
                  </span>
                  <div>
                    <p className="font-medium text-ink-950">{shift.hospitalName}</p>
                    <p className="text-xs text-ink-800/50">
                      {dayjs(shift.shiftDate).format("D MMM YYYY")} · {dayjs(shift.startTime).format("h:mm A")}–
                      {dayjs(shift.endTime).format("h:mm A")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={SHIFT_TONE[shift.shiftType] ?? "muted"}>{shift.shiftType}</Badge>
                  <Badge tone={STATUS_TONE[shift.status] ?? "muted"}>
                    {shift.status === "PENDING" ? "Pending" : shift.status === "DECLINED" ? "Declined" : "Accepted"}
                  </Badge>
                  {shift.status === "PENDING" ? (
                    <>
                      <button
                        onClick={() => respond(shift, true)}
                        disabled={actingOn === shift.id}
                        className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                      >
                        <Check size={14} /> Accept
                      </button>
                      <button
                        onClick={() => respond(shift, false)}
                        disabled={actingOn === shift.id}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted disabled:opacity-60"
                      >
                        <X size={14} /> Decline
                      </button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
