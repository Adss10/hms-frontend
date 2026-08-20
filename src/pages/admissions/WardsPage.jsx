import { useCallback, useEffect, useState } from "react";
import { BedDouble, Pencil, Plus, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { deleteBed, deleteWard, listBeds, listWards, updateBedStatus } from "../../lib/api/admissions.js";
import WardFormModal from "./WardFormModal.jsx";
import BedFormModal from "./BedFormModal.jsx";

// Statuses a bed can be moved to by hand. "Occupied" is derived server-side by
// admitting/transferring a patient into the bed and is rejected outright by
// PATCH /ward/{wardId}/bed/{bedId}/status (see admissions.js notes).
const MANUAL_STATUSES = ["Available", "Maintenance", "Reserved"];
const STATUS_TONE = { Available: "brand", Occupied: "rose", Maintenance: "amber", Reserved: "coral" };

export default function WardsPage() {
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Beds keyed by wardId: { beds, loading, error }.
  const [bedsByWard, setBedsByWard] = useState({});

  const [wardFormTarget, setWardFormTarget] = useState(null); // null closed, {} create, ward edit
  const [wardDeleteTarget, setWardDeleteTarget] = useState(null);
  const [bedFormWard, setBedFormWard] = useState(null); // ward object bed is being added to
  const [bedDeleteTarget, setBedDeleteTarget] = useState(null); // { ward, bed }
  const [bedStatusError, setBedStatusError] = useState(null);

  const loadBeds = useCallback((wardId) => {
    setBedsByWard((prev) => ({
      ...prev,
      [wardId]: { beds: prev[wardId]?.beds ?? [], loading: true, error: null },
    }));
    listBeds(wardId)
      .then((beds) => {
        setBedsByWard((prev) => ({ ...prev, [wardId]: { beds, loading: false, error: null } }));
      })
      .catch(() => {
        setBedsByWard((prev) => ({
          ...prev,
          [wardId]: { beds: prev[wardId]?.beds ?? [], loading: false, error: "Couldn't load beds for this ward." },
        }));
      });
  }, []);

  const loadWards = useCallback(() => {
    setLoading(true);
    setError(null);
    listWards()
      .then((list) => {
        setWards(list);
        list.forEach((w) => loadBeds(w.id));
      })
      .catch(() => setError("Couldn't load wards. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }, [loadBeds]);

  useEffect(() => {
    loadWards();
  }, [loadWards]);

  async function handleDeleteWard() {
    await deleteWard(wardDeleteTarget.id);
    loadWards();
  }

  async function handleDeleteBed() {
    const { ward, bed } = bedDeleteTarget;
    await deleteBed(ward.id, bed.id);
    loadBeds(ward.id);
  }

  async function handleStatusChange(ward, bed, status) {
    setBedStatusError(null);
    try {
      await updateBedStatus(ward.id, bed.id, status);
      loadBeds(ward.id);
    } catch (err) {
      setBedStatusError(err.response?.data?.message || "Couldn't update this bed's status.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Wards &amp; Beds</h1>
          <p className="text-sm text-ink-800/60">Manage wards and the beds within them.</p>
        </div>
        {can("WARD_CREATE") ? (
          <button
            onClick={() => setWardFormTarget({})}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-pop hover:bg-brand-600"
          >
            <Plus size={16} /> Add ward
          </button>
        ) : null}
      </div>

      {bedStatusError ? <p className="text-sm text-accent-rose">{bedStatusError}</p> : null}

      {error ? (
        <Card>
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        </Card>
      ) : loading ? (
        <Card>
          <p className="py-8 text-center text-sm text-ink-800/40">Loading wards…</p>
        </Card>
      ) : wards.length === 0 ? (
        <Card>
          <p className="py-8 text-center text-sm text-ink-800/50">No wards have been set up yet.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {wards.map((ward) => {
            const bedState = bedsByWard[ward.id] ?? { beds: [], loading: true, error: null };
            return (
              <Card key={ward.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                      <BedDouble size={18} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{ward.name}</h3>
                        <Badge tone="muted">{ward.wardType}</Badge>
                        {!ward.isActive ? <Badge tone="rose">Inactive</Badge> : null}
                      </div>
                      <p className="mt-0.5 text-xs text-ink-800/50">
                        {ward.floorNumber != null ? `Floor ${ward.floorNumber}` : "Floor not set"} ·{" "}
                        {bedState.beds.length} bed{bedState.beds.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {can("BED_CREATE") ? (
                      <button
                        onClick={() => setBedFormWard(ward)}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
                      >
                        <Plus size={14} /> Add bed
                      </button>
                    ) : null}
                    {can("WARD_UPDATE") ? (
                      <button
                        onClick={() => setWardFormTarget(ward)}
                        aria-label="Edit ward"
                        className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted hover:text-ink-800"
                      >
                        <Pencil size={15} />
                      </button>
                    ) : null}
                    {can("WARD_DELETE") ? (
                      <button
                        onClick={() => setWardDeleteTarget(ward)}
                        aria-label="Delete ward"
                        className="grid h-8 w-8 place-items-center rounded-lg text-ink-800/50 hover:bg-accent-rose/10 hover:text-accent-rose"
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 border-t border-ink-950/5 pt-4">
                  {bedState.error ? (
                    <p className="text-sm text-accent-rose">{bedState.error}</p>
                  ) : bedState.loading ? (
                    <p className="text-sm text-ink-800/40">Loading beds…</p>
                  ) : bedState.beds.length === 0 ? (
                    <p className="text-sm text-ink-800/50">No beds in this ward yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {bedState.beds.map((bed) => {
                        const canChangeStatus = can("BED_UPDATE") && bed.status !== "Occupied";
                        const canDeleteBed = can("BED_DELETE") && bed.status !== "Occupied";
                        return (
                          <div
                            key={bed.id}
                            className="flex min-w-[9rem] flex-col gap-1.5 rounded-lg border border-ink-950/10 bg-surface px-3 py-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold">{bed.bedNumber}</span>
                              {canDeleteBed ? (
                                <button
                                  onClick={() => setBedDeleteTarget({ ward, bed })}
                                  aria-label={`Delete bed ${bed.bedNumber}`}
                                  className="text-ink-800/30 hover:text-accent-rose"
                                >
                                  <Trash2 size={13} />
                                </button>
                              ) : null}
                            </div>
                            {canChangeStatus ? (
                              <Select
                                value={bed.status}
                                onChange={(e) => handleStatusChange(ward, bed, e.target.value)}
                                className="!py-1 text-xs"
                              >
                                {MANUAL_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </Select>
                            ) : (
                              <Badge tone={STATUS_TONE[bed.status] ?? "muted"}>{bed.status}</Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <WardFormModal
        open={!!wardFormTarget}
        ward={wardFormTarget && wardFormTarget.id ? wardFormTarget : null}
        onClose={() => setWardFormTarget(null)}
        onSaved={loadWards}
      />

      <BedFormModal
        open={!!bedFormWard}
        wardId={bedFormWard?.id}
        wardName={bedFormWard?.name}
        onClose={() => setBedFormWard(null)}
        onSaved={() => loadBeds(bedFormWard.id)}
      />

      <ConfirmDialog
        open={!!wardDeleteTarget}
        onClose={() => setWardDeleteTarget(null)}
        onConfirm={handleDeleteWard}
        title="Delete ward?"
        description={wardDeleteTarget ? `This permanently removes ${wardDeleteTarget.name} and cannot be undone.` : ""}
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={!!bedDeleteTarget}
        onClose={() => setBedDeleteTarget(null)}
        onConfirm={handleDeleteBed}
        title="Delete bed?"
        description={bedDeleteTarget ? `This permanently removes bed ${bedDeleteTarget.bed.bedNumber}. Beds with admission history can't be deleted.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
