import { useState } from "react";
import { Check, Copy } from "lucide-react";
import Modal from "../../components/ui/Modal.jsx";
import { resetPlatformUserPassword } from "../../lib/api/platform.js";

export default function PlatformResetPasswordDialog({ user, onClose }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleReset() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await resetPlatformUserPassword(user.id);
      setResult(res);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't reset this admin's password.");
    } finally {
      setSubmitting(false);
    }
  }

  function copy() {
    navigator.clipboard.writeText(result.temporaryPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Modal open={!!user} onClose={onClose} title="Reset password" description={user?.email} width="max-w-sm">
      {result ? (
        <div className="space-y-3">
          <p className="text-sm text-ink-800/70">{result.message || "Share this temporary password securely — it won't be shown again."}</p>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2">
            <code className="text-sm font-medium">{result.temporaryPassword}</code>
            <button onClick={copy} className="grid h-7 w-7 place-items-center rounded-lg text-ink-800/50 hover:bg-surface-muted">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <div className="flex justify-end pt-1">
            <button onClick={onClose} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400">
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-ink-800/70">This generates a new temporary password for {user?.email} and invalidates their current one.</p>
          {error ? <p className="text-sm text-accent-rose">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
              Cancel
            </button>
            <button onClick={handleReset} disabled={submitting} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-60">
              {submitting ? "Resetting…" : "Reset password"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
