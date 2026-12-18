import { useEffect, useState } from "react";

export type SectionId =
  "top" | "sandbox" | "gallery" | "precision" | "guard" | "downloads";

export function useScrollChoreography() {
  const [progress, setProgress] = useState(0);
  const [heroScroll, setHeroScroll] = useState(0);
  const [activeSection, setActiveSection] = useState<SectionId>("top");

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const sectionIds: SectionId[] = [
      "top",
      "sandbox",
      "gallery",
      "precision",
      "guard",
      "downloads",
    ];
    const scrollEls = [
      ...document.querySelectorAll<HTMLElement>("[data-scroll-fx]"),
    ];

    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = Math.max(1, window.innerHeight);
      const sy = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      setProgress(Math.max(0, Math.min(1, sy / max)));
      setHeroScroll(Math.max(0, Math.min(1, sy / Math.max(320, vh * 0.7))));

      // Continuous normalized viewport offset (-1 above -> 0 center -> +1 below)
      if (!reduced) {
        for (const el of scrollEls) {
          const r = el.getBoundingClientRect();
          const center = r.top + r.height / 2;
          const norm = Math.max(
            -1,
            Math.min(1, (center - vh * 0.55) / (vh * 0.75)),
          );
          const lift = (Math.max(0, norm) * 18).toFixed(2);
          const scale = (1 - Math.abs(norm) * 0.028).toFixed(4);
          el.style.setProperty("--fx-y", `${lift}px`);
          el.style.setProperty("--fx-scale", scale);
        }
      }

      // Deterministic active section check from real viewport geometry
      const probeY = vh * 0.36;
      let current: SectionId = "top";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= probeY) current = id;
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return { progress, heroScroll, activeSection };
}
