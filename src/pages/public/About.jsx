import { Compass, HeartPulse, Target } from "lucide-react";
import { useReveal, revealClass } from "../../lib/useReveal.js";

export default function About() {
  const [heroRef, heroVisible] = useReveal();
  const [missionRef, missionVisible] = useReveal();
  const [aboutRef, aboutVisible] = useReveal();

  return (
    <div>
      <section ref={heroRef} className={`bg-surface py-16 sm:py-20 ${revealClass(heroVisible)}`}>
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold text-ink-950">About Us</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-800/70">
            Global Health Matrix is the organization behind Arogayam.
          </p>
        </div>
      </section>

      <section ref={missionRef} className={`mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 ${revealClass(missionVisible)}`}>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl2 bg-surface-card p-8 shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
              <Target size={22} />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-ink-950">Our Mission</h2>
            <p className="mt-2 leading-relaxed text-ink-800/70">
              Use technology to improve healthcare operations and digital healthcare management.
            </p>
          </div>

          <div className="rounded-xl2 bg-surface-card p-8 shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
              <Compass size={22} />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-ink-950">Our Vision</h2>
            <p className="mt-2 leading-relaxed text-ink-800/70">
              Build a more connected, efficient and intelligent healthcare ecosystem.
            </p>
          </div>
        </div>
      </section>

      <section ref={aboutRef} className={`bg-ink-950 py-16 text-white sm:py-20 ${revealClass(aboutVisible)}`}>
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10">
            <HeartPulse size={26} />
          </span>
          <h2 className="mt-5 font-display text-2xl font-bold sm:text-3xl">Arogayam</h2>
          <p className="mt-4 leading-relaxed text-white/70">
            Arogayam is the hospital management platform developed by Global Health Matrix — built to give hospitals
            a single, secure system for managing patients, staff, and day-to-day operations, across one hospital or
            many.
          </p>
        </div>
      </section>
    </div>
  );
}
