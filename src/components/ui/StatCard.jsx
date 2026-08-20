export default function StatCard({ icon: Icon, label, value, trend, tone = "brand", loading }) {
  const toneClasses = {
    brand: "bg-brand-500 text-white",
    white: "bg-surface-card text-ink-950",
  };

  const isDark = tone === "brand";

  return (
    <div
      className={`flex items-start justify-between rounded-xl2 p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-pop ${toneClasses[tone]}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid h-11 w-11 flex-shrink-0 place-items-center rounded-full ${
            isDark ? "bg-white/15" : "bg-brand-50 text-brand-600"
          }`}
        >
          {Icon ? <Icon size={20} strokeWidth={2} /> : null}
        </span>
        <div>
          <p className={`text-sm ${isDark ? "text-white/80" : "text-ink-800/60"}`}>{label}</p>
          <p className="mt-1 font-display text-2xl font-bold">
            {loading ? "—" : value}
          </p>
          {trend ? (
            <p className={`mt-1 text-xs font-medium ${isDark ? "text-white/70" : "text-ink-800/50"}`}>
              <span className={trend.direction === "down" ? "text-accent-rose" : isDark ? "text-white" : "text-brand-600"}>
                {trend.direction === "down" ? "↓" : "↑"} {trend.value}
              </span>{" "}
              {trend.label}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
