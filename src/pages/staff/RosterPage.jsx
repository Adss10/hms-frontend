import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { Select } from "../../components/ui/Field.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import SubResourceFormModal from "../../components/ui/SubResourceFormModal.jsx";
import { getRoster } from "../../lib/api/schedule.js";
import { listDepartments } from "../../lib/api/departments.js";
import { listAllDesignations } from "../../lib/api/designations.js";
import { listAllStaffForBreakdown, staffSchedule } from "../../lib/api/staff.js";
import { useAuth } from "../../context/AuthContext.jsx";

const PAGE_SIZE = 20;
const SHIFT_TONE = { Morning: "brand", Evening: "amber", Night: "muted", OnCall: "rose" };
const SHIFT_STATUS_TONE = { PENDING: "amber", ACCEPTED: "brand", DECLINED: "muted" };
const SHIFT_TYPES = ["Morning", "Evening", "Night", "OnCall"];

export default function RosterPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const can = (perm) => session?.permissions?.includes(perm);

  const [filters, setFilters] = useState({
    fromDate: dayjs().format("YYYY-MM-DD"),
    toDate: dayjs().add(6, "day").format("YYYY-MM-DD"),
    shiftType: "",
    departmentId: "",
    designationId: "",
  });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [staffOptions, setStaffOptions] = useState([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    listDepartments().then(setDepartments).catch(() => setDepartments([]));
    listAllDesignations().then(setDesignations).catch(() => setDesignations([]));
    listAllStaffForBreakdown().then(setStaffOptions).catch(() => setStaffOptions([]));
  }, []);

  const params = useMemo(() => {
    const p = { page, size: PAGE_SIZE };
    if (filters.fromDate) p.fromDate = filters.fromDate;
    if (filters.toDate) p.toDate = filters.toDate;
    if (filters.shiftType) p.shiftType = filters.shiftType;
    if (filters.departmentId) p.departmentId = filters.departmentId;
    if (filters.designationId) p.designationId = filters.designationId;
    return p;
  }, [filters, page]);

  function load() {
    setLoading(true);
    setError(null);
    getRoster(params)
      .then(setData)
      .catch(() => setError("Couldn't load the roster. Confirm the backend is reachable."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [params]);

  const staffFieldOptions = useMemo(() => staffOptions.map((s) => String(s.id)), [staffOptions]);
  const staffFieldLabels = useMemo(
    () =>
      Object.fromEntries(
        staffOptions.map((s) => [
          String(s.id),
          `${s.firstName} ${s.lastName}${s.designationName ? ` · ${s.designationName}` : ""}`,
        ])
      ),
    [staffOptions]
  );

  // Staff member is only pickable when adding a new shift - editing keeps
  // the existing row's staffId (the backend takes it from the URL path,
  // not the request body, so it isn't reassignable via update anyway).
  // Start/end are plain time inputs - the shift date is entered once, in
  // the single "Shift date" field above them, not repeated inside each
  // (a datetime-local input carries its own date picker too, which used to
  // show the date three times in one form). fromRecord slices the "HH:mm"
  // out of the full ISO datetime the backend returns, for edit pre-fill.
  const timeFromRecord = (key) => (record) => record[key]?.slice(11, 16);
  const formFields = editing
    ? [
        { name: "shiftDate", label: "Shift date", type: "date", required: true },
        { name: "shiftType", label: "Shift type", type: "select", required: true, options: SHIFT_TYPES },
        { name: "startTime", label: "Start time", type: "time", required: true, fromRecord: timeFromRecord("startTime") },
        { name: "endTime", label: "End time", type: "time", required: true, fromRecord: timeFromRecord("endTime") },
      ]
    : [
        {
          name: "staffId",
          label: "Staff member",
          type: "select",
          required: true,
          options: staffFieldOptions,
          optionLabels: staffFieldLabels,
        },
        { name: "shiftDate", label: "Shift date", type: "date", required: true },
        { name: "shiftType", label: "Shift type", type: "select", required: true, options: SHIFT_TYPES },
        { name: "startTime", label: "Start time", type: "time", required: true },
        { name: "endTime", label: "End time", type: "time", required: true },
      ];

  // Recombines the single shiftDate with each plain "HH:mm" time into the
  // full LocalDateTime string StaffScheduleRequestDTO expects.
  function combineShiftDateTime({ shiftDate, startTime, endTime, ...rest }) {
    return { ...rest, shiftDate, startTime: `${shiftDate}T${startTime}:00`, endTime: `${shiftDate}T${endTime}:00` };
  }

  async function handleFormSubmit(payload) {
    if (editing) {
      const { staffId, ...body } = payload;
      await staffSchedule.update(editing.staffId, editing.id, combineShiftDateTime(body));
    } else {
      const { staffId, ...body } = payload;
      await staffSchedule.create(staffId, combineShiftDateTime(body));
    }
    load();
  }

  async function handleDelete() {
    await staffSchedule.remove(deleting.staffId, deleting.id);
    load();
  }

  function updateFilter(key, value) {
    setPage(0);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Roster</h1>
          <p className="text-sm text-ink-800/60">Who's on shift, hospital-wide.</p>
        </div>
        {can("SCHEDULE_CREATE") ? (
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600"
          >
            <Plus size={15} /> Add shift
          </button>
        ) : null}
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => updateFilter("fromDate", e.target.value)}
            className="w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => updateFilter("toDate", e.target.value)}
            className="w-full rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
          <Select value={filters.shiftType} onChange={(e) => updateFilter("shiftType", e.target.value)}>
            <option value="">All shift types</option>
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
            <option value="Night">Night</option>
            <option value="OnCall">On call</option>
          </Select>
          <Select value={filters.departmentId} onChange={(e) => updateFilter("departmentId", e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.departmentName}
              </option>
            ))}
          </Select>
          <Select value={filters.designationId} onChange={(e) => updateFilter("designationId", e.target.value)}>
            <option value="">All designations</option>
            {designations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading roster…</p>
        ) : data.content.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No shifts match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-950/5 text-xs uppercase tracking-wide text-ink-800/40">
                  <th className="py-2 pr-4 font-medium">Staff</th>
                  <th className="py-2 pr-4 font-medium">Designation</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Shift</th>
                  <th className="py-2 pr-4 font-medium">Time</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((s) => (
                  <tr key={s.id} className="border-b border-ink-950/5 last:border-0 hover:bg-surface-muted/50">
                    <td className="py-3 pr-4">
                      <button onClick={() => navigate(`/staff/${s.staffId}`)} className="font-medium text-brand-600 hover:underline">
                        {s.staffName}
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">{s.designation ?? "—"}</td>
                    <td className="py-3 pr-4 text-ink-800/70">{dayjs(s.shiftDate).format("ddd, D MMM YYYY")}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={SHIFT_TONE[s.shiftType] ?? "muted"}>{s.shiftType}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-ink-800/70">
                      {dayjs(s.startTime).format("h:mm A")} – {dayjs(s.endTime).format("h:mm A")}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={SHIFT_STATUS_TONE[s.status] ?? "muted"}>
                        {s.status === "PENDING" ? "Pending" : s.status === "DECLINED" ? "Declined" : "Accepted"}
                      </Badge>
                    </td>
                    <td className="py-3 pr-2 text-right">
                      <div className="flex justify-end gap-1">
                        {can("SCHEDULE_UPDATE") ? (
                          <button
                            onClick={() => {
                              setEditing(s);
                              setFormOpen(true);
                            }}
                            aria-label="Edit"
                            className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-surface-muted hover:text-ink-800"
                          >
                            <Pencil size={13} />
                          </button>
                        ) : null}
                        {can("SCHEDULE_DELETE") ? (
                          <button
                            onClick={() => setDeleting(s)}
                            aria-label="Delete"
                            className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose"
                          >
                            <Trash2 size={13} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && data.totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm text-ink-800/60">
            <span>
              Page {page + 1} of {data.totalPages} · {data.totalElements} shifts
            </span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Previous
              </button>
              <button onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))} disabled={page >= data.totalPages - 1} className="rounded-lg px-3 py-1.5 font-medium hover:bg-surface-muted disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <SubResourceFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit shift" : "Add shift"}
        fields={formFields}
        record={editing}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Remove this shift?"
        description="This can't be undone."
        confirmLabel="Remove"
      />
    </div>
  );
}
