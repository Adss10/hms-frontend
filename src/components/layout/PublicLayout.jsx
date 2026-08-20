import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { HeartPulse, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About Us" },
  { to: "/features", label: "Features" },
  { to: "/demo", label: "Demo" },
  { to: "/pricing", label: "Pricing" },
  { to: "/contact", label: "Contact" },
];

function Brand({ light }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-brand-500 text-white shadow-pop">
        <HeartPulse size={18} />
      </span>
      <span className={`font-display text-lg font-bold tracking-tight ${light ? "text-white" : "text-ink-950"}`}>
        Arogayam
      </span>
    </Link>
  );
}

// Public marketing shell (nav + footer) - mirrors DashboardLayout/PlatformLayout's
// own "layout route wrapping an Outlet" shape, just with no auth requirement
// and a top nav instead of a sidebar. See App.jsx's public route block.
export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header
        className={`sticky top-0 z-40 border-b bg-surface-card/90 backdrop-blur transition-shadow ${
          scrolled ? "border-ink-950/10 shadow-card" : "border-ink-950/5"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Brand />

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? "text-brand-600" : "text-ink-800/70 hover:text-ink-950"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              to="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/80 hover:text-ink-950"
            >
              Login
            </Link>
            <Link
              to="/get-started"
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-pop transition hover:bg-brand-600"
            >
              Get Started
            </Link>
          </div>

          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="grid h-10 w-10 place-items-center rounded-lg text-ink-800 lg:hidden"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen ? (
          <div className="border-t border-ink-950/5 bg-surface-card px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive ? "bg-brand-50 text-brand-700" : "text-ink-800/80"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex flex-col gap-2 border-t border-ink-950/5 pt-3">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-center text-sm font-medium text-ink-800/80"
              >
                Login
              </Link>
              <Link
                to="/get-started"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg bg-brand-500 px-3 py-2.5 text-center text-sm font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-ink-950/5 bg-ink-950 text-white/70">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Brand light />
              <p className="mt-3 max-w-xs text-sm text-white/60">Smart Hospital Management. One Powerful Platform.</p>
              <p className="mt-4 text-xs font-medium uppercase tracking-wider text-white/40">Powered by Global Health Matrix</p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Explore</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {NAV_LINKS.filter((l) => l.to !== "/").map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-white/60 hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Legal</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a href="#" className="text-white/60 hover:text-white">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="text-white/60 hover:text-white">
                    Terms &amp; Conditions
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 text-xs text-white/40">
            © {new Date().getFullYear()} Arogayam — a Global Health Matrix product.
          </div>
        </div>
      </footer>
    </div>
  );
}
