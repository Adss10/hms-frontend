import { createElement, useEffect, useRef, useState } from "react";

// Scroll-reveal: fades+slides a section in the first time it enters the
// viewport. Plain IntersectionObserver, no library. Skips straight to
// visible when the user prefers reduced motion.
export function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, visible];
}

// Convenience class string for a <section ref={ref}> using the visible flag above.
export function revealClass(visible) {
  return `transition-all duration-700 ease-out ${
    visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
  }`;
}

// Wraps useReveal + revealClass as a component, for use inside .map() where
// hooks can't be called directly per-item. Plain createElement since this is
// a .js file, not .jsx.
export function Reveal({ as = "div", className = "", children, ...rest }) {
  const [ref, visible] = useReveal();
  return createElement(as, { ref, className: `${className} ${revealClass(visible)}`, ...rest }, children);
}
