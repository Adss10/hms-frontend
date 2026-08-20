import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeartPulse, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import PasswordInput from "../components/ui/PasswordInput.jsx";

export default function Login() {
  const { login, loading, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const session = await login(email, password);
      const destination = session.requiresHospitalSelection
        ? "/select-hospital"
        : session.userType === "PlatformAdmin"
          ? "/platform"
          : "/dashboard";
      navigate(destination, { replace: true });
    } catch {
      // error is already surfaced via useAuth().error
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-500 text-white shadow-pop">
            <HeartPulse size={24} />
          </span>
          <h1 className="text-xl font-bold">Hospital Admin</h1>
          <p className="text-sm text-ink-800/60">Sign in to manage your hospital's operations.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl2 bg-surface-card p-6 shadow-card">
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

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-sm font-medium text-ink-800">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              icon={Lock}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          {error ? <p className="text-sm text-accent-rose">{error}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600 disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Log in"}
          </button>

          <p className="text-center text-sm text-ink-800/60">
            New to Arogayam?{" "}
            <Link to="/register-hospital" className="font-medium text-brand-600 hover:underline">
              Register your hospital
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
