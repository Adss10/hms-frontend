import { Link } from "react-router-dom";
import { ArrowRight, Building2, LogIn } from "lucide-react";

export default function GetStarted() {
  return (
    <div className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl font-bold text-ink-950">Get Started With Arogayam</h1>
        <p className="mt-4 text-lg text-ink-800/70">Register a new hospital, or log in if you're already with us.</p>
      </div>

      <div className="mx-auto mt-12 grid max-w-3xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:px-8">
        <div className="flex flex-col rounded-xl2 bg-surface-card p-8 text-center shadow-card">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600">
            <Building2 size={26} />
          </span>
          <h2 className="mt-5 font-display text-xl font-bold text-ink-950">New Hospital</h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-800/60">
            Register your hospital and begin your journey with Arogayam.
          </p>
          <Link
            to="/register-hospital"
            className="mt-6 flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600"
          >
            Register Your Hospital <ArrowRight size={16} />
          </Link>
        </div>

        <div className="flex flex-col rounded-xl2 bg-surface-card p-8 text-center shadow-card">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600">
            <LogIn size={26} />
          </span>
          <h2 className="mt-5 font-display text-xl font-bold text-ink-950">Existing User</h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-800/60">Already have an Arogayam account?</p>
          <Link
            to="/login"
            className="mt-6 flex items-center justify-center gap-2 rounded-lg border border-ink-950/10 px-4 py-2.5 text-sm font-semibold text-ink-950 transition hover:border-ink-950/20"
          >
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}
