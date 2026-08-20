import { useState } from "react";
import { Link } from "react-router-dom";
import { HeartPulse, Mail } from "lucide-react";
import { forgotPassword } from "../lib/auth";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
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
          <h1 className="text-xl font-bold">Forgot password</h1>
          <p className="text-sm text-ink-800/60">
            Enter your email and we'll send you a link to reset your password.
          </p>
        </div>

        <div className="space-y-4 rounded-xl2 bg-surface-card p-6 shadow-card">
          {sent ? (
            <p className="text-sm text-ink-800">
              If an account exists for <span className="font-medium">{email}</span>, a password reset link has
              been sent. Check your inbox.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-800">Email</label>
                <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 px-3 py-2.5 focus-within:border-brand-500">
                  <Mail size={16} className="text-ink-800/40" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@hospital.com"
                    className="w-full bg-transparent text-sm outline-none"
                    autoComplete="username"
                  />
                </div>
              </div>

              {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600 disabled:opacity-60"
              >
                {loading ? "Sending…" : "Send reset link"}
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
