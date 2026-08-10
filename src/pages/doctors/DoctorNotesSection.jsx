import { useState } from "react";
import dayjs from "dayjs";
import { NotebookPen, Trash2 } from "lucide-react";
import Card from "../../components/ui/Card.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { TextArea } from "../../components/ui/Field.jsx";
import { doctorNotes } from "../../lib/api/doctors.js";

export default function DoctorNotesSection({ notes, doctorId, canEdit, onChange }) {
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);

  async function handleAdd(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    setSubmitting(true);
    try {
      await doctorNotes.create(doctorId, draft.trim());
      setDraft("");
      onChange?.();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    await doctorNotes.remove(doctorId, deleting.id);
    onChange?.();
  }

  return (
    <Card>
      <div className="mb-4 flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
          <NotebookPen size={16} />
        </span>
        <h3 className="font-semibold">Internal Notes</h3>
      </div>

      {canEdit ? (
        <form onSubmit={handleAdd} className="mb-4 flex gap-2">
          <TextArea rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a note visible to admin staff…" />
          <button
            type="submit"
            disabled={submitting || !draft.trim()}
            className="flex-shrink-0 self-start rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
          >
            Add
          </button>
        </form>
      ) : null}

      {notes.length === 0 ? (
        <p className="py-2 text-sm text-ink-800/50">No notes yet.</p>
      ) : (
        <ul className="space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
              <div>
                <p className="text-sm text-ink-950">{n.noteText}</p>
                <p className="mt-0.5 text-xs text-ink-800/40">{dayjs(n.createdAt).format("D MMM YYYY, h:mm A")}</p>
              </div>
              {canEdit ? (
                <button onClick={() => setDeleting(n)} aria-label="Delete note" className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose">
                  <Trash2 size={13} />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete note?" description="This can't be undone." confirmLabel="Delete" />
    </Card>
  );
}
