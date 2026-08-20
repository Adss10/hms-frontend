import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Card from "./Card.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import SubResourceFormModal from "./SubResourceFormModal.jsx";

export default function SubResourceSection({
  title,
  icon: Icon,
  emptyLabel,
  items,
  fields,
  renderItem,
  api,
  entityId,
  canEdit,
  // Some sub-resources don't support the full create/edit/delete set (e.g.
  // a signed consent form is immutable - create+delete only, no edit; plain
  // feedback is create-only). These three default to `canEdit` so every
  // existing full-CRUD call site is unaffected.
  canAdd = canEdit,
  canEditItem = canEdit,
  canDeleteItem = canEdit,
  onChange,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function handleSubmit(payload) {
    if (editing) {
      await api.update(entityId, editing.id, payload);
    } else {
      await api.create(entityId, payload);
    }
    onChange?.();
  }

  async function handleDelete() {
    await api.remove(entityId, deleting.id);
    onChange?.();
  }

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon ? (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
              <Icon size={16} />
            </span>
          ) : null}
          <h3 className="font-semibold">{title}</h3>
        </div>
        {canAdd ? (
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            <Plus size={15} /> Add
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-sm text-ink-800/50">{emptyLabel}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const { primary, secondary, extra } = renderItem(item);
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 border-b border-ink-950/5 pb-3 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-950">{primary}</p>
                  {secondary ? <p className="text-xs text-ink-800/50">{secondary}</p> : null}
                  {extra ? <div className="mt-1">{extra}</div> : null}
                </div>
                {canEditItem || canDeleteItem ? (
                  <div className="flex flex-shrink-0 gap-1">
                    {canEditItem ? (
                      <button
                        onClick={() => {
                          setEditing(item);
                          setFormOpen(true);
                        }}
                        aria-label="Edit"
                        className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-surface-muted hover:text-ink-800"
                      >
                        <Pencil size={13} />
                      </button>
                    ) : null}
                    {canDeleteItem ? (
                      <button
                        onClick={() => setDeleting(item)}
                        aria-label="Delete"
                        className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose"
                      >
                        <Trash2 size={13} />
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <SubResourceFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${title.toLowerCase().replace(/s$/, "")}` : `Add ${title.toLowerCase().replace(/s$/, "")}`}
        fields={fields}
        record={editing}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={`Remove this entry?`}
        description="This can't be undone."
        confirmLabel="Remove"
      />
    </Card>
  );
}
