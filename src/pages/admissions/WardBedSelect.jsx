import { useEffect, useState } from "react";
import { Select } from "../../components/ui/Field.jsx";
import { listBeds, listWards } from "../../lib/api/admissions.js";

// Cascading ward -> available-bed picker, reused by the New Admission form and
// the Transfer Bed action. Only ever surfaces beds with status === "Available"
// — AdmissionCreateRequestDTO/AdmissionTransferBedRequestDTO both just take a
// bedId, and the backend derives Occupied itself once the bed is picked (see
// admissions.js notes on BedStatus).
export default function WardBedSelect({ wardId, bedId, onWardChange, onBedChange, wardLabel = "Ward", bedLabel = "Bed" }) {
  const [wards, setWards] = useState([]);
  const [wardsLoading, setWardsLoading] = useState(true);
  const [wardsError, setWardsError] = useState(null);
  const [beds, setBeds] = useState([]);
  const [bedsLoading, setBedsLoading] = useState(false);
  const [bedsError, setBedsError] = useState(null);

  useEffect(() => {
    listWards()
      .then(setWards)
      .catch(() => setWardsError("Couldn't load wards."))
      .finally(() => setWardsLoading(false));
  }, []);

  useEffect(() => {
    if (!wardId) {
      setBeds([]);
      return;
    }
    setBedsLoading(true);
    setBedsError(null);
    listBeds(wardId)
      .then((list) => setBeds(list.filter((b) => b.status === "Available")))
      .catch(() => setBedsError("Couldn't load beds for this ward."))
      .finally(() => setBedsLoading(false));
  }, [wardId]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <span className="mb-1 block text-sm font-medium text-ink-800">
          {wardLabel} <span className="text-accent-rose">*</span>
        </span>
        <Select
          value={wardId ?? ""}
          onChange={(e) => onWardChange(e.target.value ? Number(e.target.value) : null)}
          disabled={wardsLoading}
        >
          <option value="">{wardsLoading ? "Loading wards…" : "Select a ward…"}</option>
          {wards.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </Select>
        {wardsError ? <span className="mt-1 block text-xs text-accent-rose">{wardsError}</span> : null}
      </div>
      <div>
        <span className="mb-1 block text-sm font-medium text-ink-800">
          {bedLabel} <span className="text-accent-rose">*</span>
        </span>
        <Select
          value={bedId ?? ""}
          onChange={(e) => onBedChange(e.target.value ? Number(e.target.value) : null)}
          disabled={!wardId || bedsLoading}
        >
          <option value="">
            {!wardId
              ? "Pick a ward first"
              : bedsLoading
                ? "Loading beds…"
                : beds.length === 0
                  ? "No available beds"
                  : "Select a bed…"}
          </option>
          {beds.map((b) => (
            <option key={b.id} value={b.id}>
              {b.bedNumber}
            </option>
          ))}
        </Select>
        {bedsError ? <span className="mt-1 block text-xs text-accent-rose">{bedsError}</span> : null}
      </div>
    </div>
  );
}
