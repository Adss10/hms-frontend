import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { useReveal, revealClass } from "../../lib/useReveal.js";

// Real plan catalog, matching ghm.hms.entity.Plan (see the Basic/
// Professional/Enterprise rows seeded in the DB - the Free plan was
// deleted) - not invented. Hardcoded rather than fetched, since GET
// /subscription/me/plans requires an authenticated hospital session a
// public visitor doesn't have. If a Platform Admin edits prices/limits
// later, update this list to match - there's no live sync between this
// page and the plan table.
const PLANS = [
  {
    name: "Basic",
    price: 499,
    description: "Small clinics and single-department practices.",
    limits: ["20 staff", "8 doctors", "500 patients"],
  },
  {
    name: "Professional",
    price: 999,
    description: "Mid-size hospitals with multiple departments.",
    limits: ["100 staff", "30 doctors", "5,000 patients"],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: 2000,
    description: "Large hospital networks — no usage caps.",
    limits: ["Unlimited staff", "Unlimited doctors", "Unlimited patients"],
  },
];

export default function Pricing() {
  const [heroRef, heroVisible] = useReveal();
  const [gridRef, gridVisible] = useReveal();

  return (
    <div>
      <section ref={heroRef} className={`bg-surface py-16 sm:py-20 ${revealClass(heroVisible)}`}>
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold text-ink-950">Pricing</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-800/70">
            Choose the plan that fits your hospital. Every plan includes the full Arogayam platform — plans only
            differ in usage limits.
          </p>
          <span className="mt-5 inline-block rounded-full bg-brand-50 px-4 py-1.5 text-sm font-semibold text-brand-700">
            50% off your first 3 months, on any plan
          </span>
        </div>
      </section>

      <section ref={gridRef} className={`mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8 ${revealClass(gridVisible)}`}>
        <div className="grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-xl2 p-6 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-pop ${
                plan.highlighted ? "bg-ink-950 text-white ring-2 ring-brand-500" : "bg-surface-card"
              }`}
            >
              {plan.highlighted ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-pop">
                  Most Popular
                </span>
              ) : null}
              <h3 className={`font-display text-lg font-bold ${plan.highlighted ? "text-white" : "text-ink-950"}`}>
                {plan.name}
              </h3>
              <p className={`mt-1 text-sm ${plan.highlighted ? "text-white/60" : "text-ink-800/60"}`}>
                {plan.description}
              </p>

              <div className="mt-5">
                {plan.price > 0 ? (
                  <p className="font-display text-3xl font-bold">
                    ₹{plan.price}
                    <span className={`text-sm font-normal ${plan.highlighted ? "text-white/50" : "text-ink-800/50"}`}> /month</span>
                  </p>
                ) : (
                  <p className="font-display text-3xl font-bold">Free</p>
                )}
              </div>

              <ul className="mt-6 flex-1 space-y-2.5">
                {plan.limits.map((limit) => (
                  <li key={limit} className="flex items-center gap-2 text-sm">
                    <Check size={15} className={plan.highlighted ? "text-brand-400" : "text-brand-600"} />
                    <span className={plan.highlighted ? "text-white/80" : "text-ink-800/70"}>{limit}</span>
                  </li>
                ))}
              </ul>

              <Link
                to="/get-started"
                className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition ${
                  plan.highlighted
                    ? "bg-brand-500 text-white hover:bg-brand-600"
                    : "bg-brand-50 text-brand-700 hover:bg-brand-100"
                }`}
              >
                Get Started
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-10 text-center text-sm text-ink-800/50">
          Need a custom plan for a larger network of hospitals?{" "}
          <Link to="/contact" className="font-medium text-brand-600 hover:underline">
            Contact us
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
