import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { HeartPulse, Lock } from "lucide-react";
import { resetPassword } from "../lib/auth";

const PASSWORD_PATTERN = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=])(?=\S+$).{8,}$/;

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("This reset link is invalid or missing a token.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!PASSWORD_PATTERN.test(newPassword)) {
      setError(
        "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character (@#$%^&+=)."
      );
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setDone(true);
      setTimeout(() => navigate("/login", { replace: true }), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. This link may have expired.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-500 text-white shadow-pop">
            <HeartPulse size={24} />
          </span>
          <h1 className="text-xl font-bold">Reset password</h1>
          <p className="text-sm text-ink-800/60">Choose a new password for your account.</p>
        </div>

        <div className="space-y-4 rounded-xl2 bg-surface-card p-6 shadow-card">
          {done ? (
            <p className="text-sm text-ink-800">Your password has been reset. Redirecting to login…</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!token ? (
                <p className="text-sm text-accent-rose">
                  This reset link is invalid or missing a token. Please request a new one.
                </p>
              ) : null}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-800">New password</label>
                <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 px-3 py-2.5 focus-within:border-brand-500">
                  <Lock size={16} className="text-ink-800/40" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm outline-none"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-800">Confirm new password</label>
                <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 px-3 py-2.5 focus-within:border-brand-500">
                  <Lock size={16} className="text-ink-800/40" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-sm outline-none"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600 disabled:opacity-60"
              >
                {loading ? "Resetting…" : "Reset password"}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-ink-800/60">
            <Link to="/login" className="font-medium text-brand-600 hover:underline">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
