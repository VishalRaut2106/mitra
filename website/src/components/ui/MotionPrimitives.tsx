import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface SplitTextRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  triggerOnScroll?: boolean;
  staggerMs?: number;
}

/** ReactBits-inspired word + blur kinetic split reveal backed by GSAP ScrollTrigger. */
export function SplitTextReveal({
  text,
  as: Tag = "h2",
  className = "",
  triggerOnScroll = true,
  staggerMs = 45,
}: SplitTextRevealProps) {
  const rootRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const el = rootRef.current;
      if (!el) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const words = el.querySelectorAll<HTMLElement>(".split-word-inner");
      gsap.fromTo(
        words,
        { yPercent: 115, opacity: 0, filter: "blur(6px)" },
        {
          yPercent: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.72,
          stagger: staggerMs / 1000,
          ease: "power3.out",
          clearProps: "filter",
          scrollTrigger: triggerOnScroll
            ? { trigger: el, start: "top 86%", once: true }
            : undefined,
        },
      );
    },
    { scope: rootRef, dependencies: [text] },
  );

  const words = text.split(" ");
  return (
    <Tag ref={rootRef} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="split-word-mask" aria-hidden="true">
          <span className="split-word-inner">{w}</span>
          {i < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </Tag>
  );
}

/** ReactBits-style elastic GSAP magnetic hover wrapper for primary CTAs. */
export function MagneticWrap({
  children,
  strength = 0.28,
}: {
  children: ReactNode;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (window.matchMedia("(pointer: coarse)").matches) return;

      const xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });

      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * strength;
        const dy = (e.clientY - (r.top + r.height / 2)) * strength;
        xTo(dx);
        yTo(dy);
      };
      const onLeave = () => {
        gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
      };

      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      return () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
      };
    },
    { scope: ref },
  );

  return (
    <div ref={ref} style={{ display: "inline-block" }}>
      {children}
    </div>
  );
}
