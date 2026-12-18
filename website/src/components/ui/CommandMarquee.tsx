import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ROW_ONE = [
  "Notepad kholo",
  "YouTube par Arijit Singh songs search karo",
  "Show numbers",
  "4 pe click karo",
  "Chrome kholo",
  "Take a screenshot",
];

const ROW_TWO = [
  "Neeche scroll karo",
  "Agla tab",
  "Google par weather search karo",
  "Likho kal 10 baje meeting hai",
  "Record 10",
  "Go to sleep",
];

/** Dual-track kinetic command ribbon scrubbing smoothly with scroll position. */
export function CommandMarquee({
  onSelect,
}: {
  onSelect: (cmd: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const top = topRef.current;
      const bot = botRef.current;
      if (!wrap || !top || !bot) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.fromTo(
        top,
        { xPercent: 0 },
        {
          xPercent: -18,
          ease: "none",
          scrollTrigger: {
            trigger: wrap,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.5,
          },
        },
      );

      gsap.fromTo(
        bot,
        { xPercent: -18 },
        {
          xPercent: 0,
          ease: "none",
          scrollTrigger: {
            trigger: wrap,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.5,
          },
        },
      );
    },
    { scope: wrapRef },
  );

  return (
    <div
      ref={wrapRef}
      className="marquee-band"
      aria-label="Voice command examples ribbon"
    >
      <div ref={topRef} className="marquee-track">
        {[...ROW_ONE, ...ROW_ONE].map((cmd, idx) => (
          <button
            key={`r1-${idx}`}
            type="button"
            className="marquee-chip"
            onClick={() => onSelect(cmd)}
          >
            “{cmd}”
          </button>
        ))}
      </div>

      <div ref={botRef} className="marquee-track">
        {[...ROW_TWO, ...ROW_TWO].map((cmd, idx) => (
          <button
            key={`r2-${idx}`}
            type="button"
            className="marquee-chip alt"
            onClick={() => onSelect(cmd)}
          >
            “{cmd}”
          </button>
        ))}
      </div>
    </div>
  );
}
