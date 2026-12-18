import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

interface TabOption {
  id: string;
  label: string;
}

export function SlidingTabs({
  tabs,
  activeId,
  onChange,
  onHover,
}: {
  tabs: TabOption[];
  activeId: string;
  onChange: (id: string) => void;
  onHover?: (msg: string, rect?: DOMRect) => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  const syncPill = (animate: boolean) => {
    const bar = barRef.current;
    const pill = pillRef.current;
    if (!bar || !pill) return;
    const activeEl = bar.querySelector<HTMLButtonElement>(
      '[aria-selected="true"]',
    );
    if (!activeEl) return;
    if (!animate) pill.style.transition = "none";
    pill.style.transform = `translateX(${activeEl.offsetLeft}px)`;
    pill.style.width = `${activeEl.offsetWidth}px`;
    if (!animate) {
      void pill.offsetWidth;
      pill.style.transition = "";
    }
  };

  useLayoutEffect(() => {
    syncPill(false);
    const onResize = () => syncPill(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    syncPill(true);
  }, [activeId]);

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const idx = tabs.findIndex((t) => t.id === activeId);
    if (idx < 0) return;
    let nextIdx = idx;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabs.length - 1;
    else return;
    e.preventDefault();
    const nextTab = tabs[nextIdx];
    onChange(nextTab.id);
    barRef.current
      ?.querySelectorAll<HTMLButtonElement>(".t-tab")
      [nextIdx]?.focus();
  };

  return (
    <div
      className="t-tabs"
      role="tablist"
      ref={barRef}
      onKeyDown={handleKeyDown}
    >
      <span className="t-tabs-pill" aria-hidden="true" ref={pillRef} />
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          className="t-tab"
          role="tab"
          aria-selected={activeId === t.id}
          tabIndex={activeId === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onMouseEnter={(e) =>
            onHover?.(
              `Switch view to ${t.label}.`,
              e.currentTarget.getBoundingClientRect(),
            )
          }
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function AccordionItem({
  question,
  answer,
  defaultOpen = false,
}: {
  question: string;
  answer: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="t-acc" data-open={String(open)}>
      <button
        type="button"
        className="t-acc-head"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{question}</span>
        <span className="t-acc-chevron" aria-hidden="true">
          <svg viewBox="0 0 16 16">
            <path d="M4 6.5L8 10.5L12 6.5" />
          </svg>
        </span>
      </button>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">
          <div className="t-acc-body">{answer}</div>
        </div>
      </div>
    </div>
  );
}

export function TextSwap({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (text === shown) return;
    const el = spanRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    const dur =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue(
          "--text-swap-dur",
        ),
      ) || 150;
    el.classList.add("is-exit");
    const timer = window.setTimeout(() => {
      setShown(text);
      el.classList.remove("is-exit");
      el.classList.add("is-enter-start");
      void el.offsetHeight;
      el.classList.remove("is-enter-start");
    }, dur);
    return () => window.clearTimeout(timer);
  }, [text, shown]);

  return (
    <span ref={spanRef} className={`t-text-swap ${className}`}>
      {shown}
    </span>
  );
}

export function TiltCard({
  children,
  className = "",
  maxTilt = 6,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!wrap || !card) return;
    const r = wrap.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    const rx = ((0.5 - y) * 2 * maxTilt).toFixed(2);
    const ry = ((x - 0.5) * 2 * maxTilt).toFixed(2);
    card.style.setProperty("--tilt-rx", `${rx}deg`);
    card.style.setProperty("--tilt-ry", `${ry}deg`);
    card.style.setProperty("--tilt-gx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--tilt-gy", `${(y * 100).toFixed(1)}%`);
    card.classList.add("is-tilting");
    wrap.classList.add("is-hover");
  };

  const handleLeave = () => {
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!wrap || !card) return;
    card.classList.remove("is-tilting");
    wrap.classList.remove("is-hover");
    card.style.setProperty("--tilt-rx", "0deg");
    card.style.setProperty("--tilt-ry", "0deg");
  };

  return (
    <div
      ref={wrapRef}
      className={`t-tilt ${className}`}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div ref={cardRef} className="t-tilt-card">
        {children}
        <div className="t-tilt-glare" aria-hidden="true" />
      </div>
    </div>
  );
}

export function PromoVideoModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(open);

  useEffect(() => {
    if (open) {
      openerRef.current = document.activeElement as HTMLElement | null;
      setMounted(true);
      const t = window.setTimeout(() => {
        setEntered(true);
        closeBtnRef.current?.focus();
        videoRef.current?.play().catch(() => {});
      }, 16);
      return () => window.clearTimeout(t);
    }
    if (!mounted) return;
    setEntered(false);
    videoRef.current?.pause();
    const closeMs =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue(
          "--modal-close-dur",
        ),
      ) || 150;
    const t = window.setTimeout(() => {
      setMounted(false);
      openerRef.current?.focus();
    }, closeMs);
    return () => window.clearTimeout(t);
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className="modal-backdrop"
      hidden={!mounted}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className={`t-modal ${entered ? "is-open" : mounted ? "is-closing" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mitra 24-second launch video"
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 18px",
            borderBottom: "1px solid rgba(255,255,255,0.12)",
            color: "#fffdf9",
          }}
        >
          <strong style={{ fontSize: 15 }}>
            Mitra Release 0.5.4 Launch Video
          </strong>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.12)",
              color: "#fffdf9",
              borderColor: "rgba(255,255,255,0.22)",
            }}
          >
            Close Video
          </button>
        </div>
        <video
          ref={videoRef}
          controls
          playsInline
          width={1920}
          height={1080}
          poster="./media/promo-preview.png"
          style={{
            width: "100%",
            height: "auto",
            display: "block",
            maxHeight: "78vh",
            background: "#111",
          }}
        >
          <source src="./media/mitra-promo.mp4" type="video/mp4" />
        </video>
      </div>
    </div>
  );
}
