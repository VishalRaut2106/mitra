import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Aceternity-style scrubbed 3D perspective showcase holding Mitra's single desktop capture. */
export function ContainerScroll3D({
  onWatchFilm,
}: {
  onWatchFilm: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const title = titleRef.current;
      const card = cardRef.current;
      if (!wrap || !title || !card) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.fromTo(
        card,
        { rotateX: 20, scale: 0.88, y: 34 },
        {
          rotateX: 0,
          scale: 1,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: wrap,
            start: "top 88%",
            end: "center 42%",
            scrub: 0.6,
          },
        },
      );

      gsap.fromTo(
        title,
        { y: 28, opacity: 0.85 },
        {
          y: -16,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: wrap,
            start: "top 88%",
            end: "center 42%",
            scrub: 0.6,
          },
        },
      );
    },
    { scope: wrapRef },
  );

  return (
    <div ref={wrapRef} className="cscroll-wrap">
      <div ref={titleRef} className="cscroll-head">
        <p className="eyebrow-tag">Desktop Command Center</p>
        <h2>One quiet workspace. Total desktop control.</h2>
      </div>

      <div className="cscroll-perspective">
        <div ref={cardRef} className="cscroll-frame">
          <img
            src="./media/dashboard.png"
            alt="Mitra Desktop Hub showing Say Hey Mitra voice trigger, Hinglish prompt input, and customizable fast tasks"
            width={1060}
            height={738}
          />
          <div className="cscroll-bar">
            <span>
              Linen Glass UI · Hey Mitra local wake · Ctrl + Space Dynamic
              Island
            </span>
            <button
              type="button"
              className="btn btn-sm btn-bronze"
              onClick={onWatchFilm}
            >
              Play 24s Film
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
