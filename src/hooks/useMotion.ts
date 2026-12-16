import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reveal-on-scroll with automatic GPU layer cleanup:
 * - Adds `.is-inview` once when elements enter the viewport.
 * - Adds `.is-settled` after `transitionend` to release `will-change`.
 * - Immediately reveals above-the-fold `.stagger > *` elements for zero-latency access.
 */
export function useRevealAll() {
  useEffect(() => {
    const els = Array.from(
      document.querySelectorAll<HTMLElement>(".reveal, .stagger > *"),
    );

    if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
      for (const el of els) {
        el.classList.add("is-inview", "is-settled");
      }
      return;
    }

    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.propertyName === "transform" || event.propertyName === "opacity") {
        (event.currentTarget as HTMLElement).classList.add("is-settled");
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.classList.add("is-inview");
            target.addEventListener("transitionend", onTransitionEnd, { once: true });
            io.unobserve(target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    for (const el of els) {
      io.observe(el);
    }

    return () => {
      io.disconnect();
      for (const el of els) {
        el.removeEventListener("transitionend", onTransitionEnd);
      }
    };
  }, []);
}

/**
 * 3D perspective tilt + radial pointer glow (`--mx`, `--my`).
 * Skips touch pointers so mobile scrolling stays crisp and unencumbered.
 */
export function useTilt<T extends HTMLElement>(maxDeg = 7) {
  const ref = useRef<T | null>(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onPointerMove = (e: ReactPointerEvent<T>) => {
    if (e.pointerType === "touch" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const py = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
      el.style.transform = `rotateX(${(-py * maxDeg).toFixed(2)}deg) rotateY(${(px * maxDeg).toFixed(2)}deg) translateZ(0)`;
    });
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.transform = "";
  };

  return { ref, onPointerMove, onPointerLeave };
}

/**
 * Subtle magnetic pointer pull on buttons/CTAs (compositor transform only).
 */
export function useMagnetic<T extends HTMLElement>(strength = 5) {
  const ref = useRef<T | null>(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onPointerMove = (e: ReactPointerEvent<T>) => {
    if (e.pointerType === "touch" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.transform = `translate3d(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px, 0)`;
    });
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.transform = "";
  };

  return { ref, onPointerMove, onPointerLeave };
}

/**
 * Smooth lerp-interpolated hero parallax:
 * - Scroll-driven vertical depth on the hero backdrop (pauses when offscreen).
 * - Pointer-driven damped depth shift on the hero copy.
 */
export function useHeroParallax() {
  const headerRef = useRef<HTMLElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const header = headerRef.current;
    const bannerEl = bannerRef.current;
    const content = contentRef.current;
    if (!header || !bannerEl || !content) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      rafId = 0;
      const rect = header.getBoundingClientRect();
      if (rect.bottom < 0) return;

      const progress = Math.min(Math.max(-rect.top / (rect.height || 1), 0), 1);
      bannerEl.style.transform = `translate3d(0, ${(progress * 56).toFixed(1)}px, 0) scale(1.06)`;

      // Smooth damping for pointer depth
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      content.style.transform = `translate3d(${(currentX * 12).toFixed(2)}px, ${(currentY * 8).toFixed(2)}px, 0)`;

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      targetX = e.clientX / window.innerWidth - 0.5;
      targetY = e.clientY / window.innerHeight - 0.5;
      schedule();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener("scroll", schedule, { passive: true });
    header.addEventListener("pointermove", onPointerMove);
    header.addEventListener("pointerleave", onPointerLeave);
    schedule();

    return () => {
      window.removeEventListener("scroll", schedule);
      header.removeEventListener("pointermove", onPointerMove);
      header.removeEventListener("pointerleave", onPointerLeave);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return { headerRef, bannerRef, contentRef };
}

/**
 * Updates `--scroll-progress` on `:root` via passive scroll + rAF (zero React re-renders).
 */
export function useScrollProgress() {
  useEffect(() => {
    const root = document.documentElement;
    if (prefersReducedMotion()) {
      root.style.setProperty("--scroll-progress", "0");
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
      root.style.setProperty("--scroll-progress", progress.toFixed(4));
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);
}

/**
 * Multi-plane 3D spatial tilt for large panels and the Mode Fokus stage.
 * Drives subtle perspective rotation + pointer spotlight (`--mx`, `--my`).
 */
export function useSpatialTilt<T extends HTMLElement>(maxDeg = 4.5) {
  const ref = useRef<T | null>(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onPointerMove = (e: ReactPointerEvent<T>) => {
    if (e.pointerType === "touch" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const py = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
      el.style.transform = `rotateX(${(-py * maxDeg).toFixed(2)}deg) rotateY(${(px * maxDeg).toFixed(2)}deg) translateZ(0)`;
    });
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.transform = "";
  };

  return { ref, onPointerMove, onPointerLeave };
}

