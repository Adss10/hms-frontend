import { useRef, useState } from "react";
import dayjs from "dayjs";
import { Download, FileText, Trash2, Upload } from "lucide-react";
import Card from "./Card.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";

function formatSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// `documentsApi` is one of patientDocuments / doctorDocuments / staffDocuments —
// all three share the same { list, upload, download, remove } shape.
export default function DocumentsSection({ documents, entityId, documentsApi, canEdit, onChange }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      await documentsApi.upload(entityId, file, file.name);
      onChange?.();
    } catch (err) {
      setUploadError(err.response?.data?.message || "Couldn't upload this file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(doc) {
    await documentsApi.download(entityId, doc.id, doc.originalFilename || doc.documentName);
  }

  async function handleDelete() {
    await documentsApi.remove(entityId, deleting.id);
    onChange?.();
  }

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
            <FileText size={16} />
          </span>
          <h3 className="font-semibold">Documents</h3>
        </div>
        {canEdit ? (
          <>
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-60"
            >
              <Upload size={15} /> {uploading ? "Uploading…" : "Upload"}
            </button>
          </>
        ) : null}
      </div>

      {uploadError ? <p className="mb-3 text-sm text-accent-rose">{uploadError}</p> : null}

      {documents.length === 0 ? (
        <p className="py-4 text-sm text-ink-800/50">No documents uploaded.</p>
      ) : (
        <ul className="space-y-3">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 border-b border-ink-950/5 pb-3 last:border-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-950">{doc.documentName || doc.originalFilename}</p>
                <p className="text-xs text-ink-800/50">
                  {[doc.documentType, formatSize(doc.fileSize), doc.uploadedAt ? dayjs(doc.uploadedAt).format("D MMM YYYY") : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex flex-shrink-0 gap-1">
                <button onClick={() => handleDownload(doc)} aria-label="Download" className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-surface-muted hover:text-ink-800">
                  <Download size={13} />
                </button>
                {canEdit ? (
                  <button onClick={() => setDeleting(doc)} aria-label="Delete" className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/40 hover:bg-accent-rose/10 hover:text-accent-rose">
                    <Trash2 size={13} />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete document?" description="This can't be undone." confirmLabel="Delete" />
    </Card>
  );
}
