import { useRef, type PointerEvent, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Cursor spotlight card (Aceternity / ReactBits hybrid). */
export function SpotlightCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div ref={ref} className={`spot-card ${className}`} onPointerMove={onMove}>
      <div className="spot-glow" aria-hidden="true" />
      <div className="spot-inner">{children}</div>
    </div>
  );
}

/** Animated metric counter driven by GSAP ScrollTrigger. */
export function AnimatedStat({
  target,
  suffix = "",
  label,
  detail,
}: {
  target: number;
  suffix?: string;
  label: string;
  detail: string;
}) {
  const numRef = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = numRef.current;
      const wrap = wrapRef.current;
      if (!el || !wrap) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.textContent = `${target}${suffix}`;
        return;
      }
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 1.2,
        ease: "power2.out",
        scrollTrigger: { trigger: wrap, start: "top 86%", once: true },
        onUpdate: () => {
          el.textContent = `${Math.round(obj.val)}${suffix}`;
        },
      });
    },
    { scope: wrapRef },
  );

  return (
    <div ref={wrapRef} className="stat-item">
      <div className="stat-num tabular">
        <span ref={numRef}>{target + suffix}</span>
      </div>
      <strong className="stat-label">{label}</strong>
      <p className="muted-text" style={{ margin: 0, fontSize: 13.5 }}>
        {detail}
      </p>
    </div>
  );
}

/** Aceternity-inspired GSAP TracingBeam beside vertical lists. */
export function TracingBeam({ children }: { children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const line = lineRef.current;
      if (!wrap || !line) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(line, { scaleY: 1 });
        return;
      }
      gsap.fromTo(
        line,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: wrap,
            start: "top 75%",
            end: "bottom 75%",
            scrub: 0.4,
          },
        },
      );
    },
    { scope: wrapRef },
  );

  return (
    <div ref={wrapRef} className="beam-wrap">
      <div className="beam-rail" aria-hidden="true">
        <div ref={lineRef} className="beam-fill" />
      </div>
      <div className="beam-body">{children}</div>
    </div>
  );
}
