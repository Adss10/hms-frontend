import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import { listDepartments } from "../../lib/api/departments.js";

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    listDepartments()
      .then(setDepartments)
      .catch(() => setError("Couldn't load departments."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Departments</h1>
        <p className="text-sm text-ink-800/60">Departments configured for this hospital.</p>
      </div>

      <Card>
        <p className="mb-4 text-sm text-ink-800/50">
          This is a read-only view — creating, renaming, or removing departments isn't wired up on the backend yet.
        </p>

        {error ? (
          <p className="py-8 text-center text-sm text-accent-rose">{error}</p>
        ) : loading ? (
          <p className="py-8 text-center text-sm text-ink-800/40">Loading departments…</p>
        ) : departments.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-800/50">No departments configured yet.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-lg border border-ink-950/5 px-4 py-3">
                <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <Building2 size={16} />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink-950">{d.departmentName}</p>
                  {d.specialty ? <p className="text-xs text-ink-800/50">{d.specialty}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
