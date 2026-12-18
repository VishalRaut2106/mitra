import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { AvatarHandle } from "@bible-strong/avatar-react";
import { Onee } from "../OneeAvatar";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface StoryBeat {
  id: string;
  num: string;
  title: string;
  body: string;
  oneeState: string;
  badge: string;
}

const STORY_BEATS: StoryBeat[] = [
  {
    id: "wake",
    num: "01",
    title: "“Hey Mitra” wakes strictly offline first.",
    body: "Windows listens locally without uploading ambient audio. Trigger built-in Hinglish shortcuts immediately or hand off to live AI voice.",
    oneeState: "listening",
    badge: "Offline Wake · Zero Cloud Audio",
  },
  {
    id: "numbers",
    num: "02",
    title: "“Show numbers” tags every button 1 to 5.",
    body: "Skip fragile vision retries for standard UI controls. Overlay high-contrast index badges and say “4 pe click karo” to move naturally.",
    oneeState: "searching",
    badge: "Fitts's Law Curve · Badge 4",
  },
  {
    id: "dpi",
    num: "03",
    title: "Auto-calibrated for 125%–175% laptop DPI.",
    body: "Reads GetCursorPos against Chromium DIP coordinates at startup and display shifts so pointers never miss or false-trigger takeover pause.",
    oneeState: "working",
    badge: "Physical ↔ DIP Exact Lock",
  },
  {
    id: "guard",
    num: "04",
    title: "Fail-closed guard yields the instant you touch.",
    body: "Preview exact target coordinates before clicking Send, Buy, or Delete. Moving your mouse or hitting Esc pauses automation immediately.",
    oneeState: "celebrate",
    badge: "Human Hardware Override",
  },
];

/** Pinned Awwwards GSAP ScrollTrigger narrative with live interactive stage & Onee avatar. */
export function PinnedStoryStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<AvatarHandle>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [guardPaused, setGuardPaused] = useState(false);

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const steps = gsap.utils.toArray<HTMLElement>(".story-step", container);
      steps.forEach((step, idx) => {
        ScrollTrigger.create({
          trigger: step,
          start: "top 58%",
          end: "bottom 42%",
          onEnter: () => {
            setActiveIdx(idx);
            avatarRef.current?.poke(idx % 2 === 0 ? "nod" : "bounce");
          },
          onEnterBack: () => {
            setActiveIdx(idx);
            avatarRef.current?.poke("nod");
          },
        });
      });
    },
    { scope: containerRef },
  );

  const beat = STORY_BEATS[activeIdx];

  return (
    <div ref={containerRef} className="story-grid">
      <div className="story-steps">
        {STORY_BEATS.map((b, i) => (
          <article
            key={b.id}
            className={`story-step ${activeIdx === i ? "active" : ""}`}
            onClick={() => setActiveIdx(i)}
          >
            <div className="story-num mono">{b.num}</div>
            <h3>{b.title}</h3>
            <p>{b.body}</p>
          </article>
        ))}
      </div>

      <div ref={stageRef} className="story-sticky-col">
        <div className="story-stage-card">
          <div className="story-stage-top">
            <span className="eyebrow-pill">{beat.badge}</span>
            <button
              type="button"
              className="onee-chip-btn"
              onClick={() => avatarRef.current?.poke("spin")}
              aria-label="Spin Onee avatar"
            >
              <Onee
                ref={avatarRef}
                state={beat.oneeState}
                followPointer
                size={62}
                className="onee-svg"
                ariaLabel="Onee step guide"
              />
              <span>
                <strong>Onee</strong>
                <small>{beat.oneeState}</small>
              </span>
            </button>
          </div>

          {/* Interactive Dynamic Visual matching current ScrollTrigger beat */}
          <div className="story-visual-pane">
            {activeIdx === 0 && (
              <div className="vis-box" key="wake">
                <div className="vis-wave-row">
                  <span className="vis-dot pulse" />
                  <strong>Listening · “Hey Mitra, Notepad kholo”</strong>
                </div>
                <div className="vis-steps">
                  <span>1. Local speech engine armed</span>
                  <span>2. Matched Hinglish launcher rule</span>
                  <span className="good-txt">
                    3. Launched Notepad (0 cloud audio)
                  </span>
                </div>
              </div>
            )}

            {activeIdx === 1 && (
              <div className="vis-box" key="numbers">
                <div className="vis-targets">
                  <span className="vis-btn">
                    <b>1</b>Home
                  </span>
                  <span className="vis-btn">
                    <b>2</b>Downloads
                  </span>
                  <span className="vis-btn">
                    <b>3</b>Search videos…
                  </span>
                  <span className="vis-btn hit">
                    <b className="accent">4</b>Subscribe
                  </span>
                </div>
                <p
                  className="muted-dark"
                  style={{ margin: "12px 0 0", fontSize: 13.5 }}
                >
                  Minimum-jerk curve settles cleanly on target [4] before
                  confirming click.
                </p>
              </div>
            )}

            {activeIdx === 2 && (
              <div className="vis-box tabular" key="dpi">
                <div className="vis-dpi-row">
                  <span>Windows Scale</span>
                  <strong>175% · 168 DPI</strong>
                </div>
                <div className="vis-dpi-row">
                  <span>Physical Resolution</span>
                  <strong>2880 × 1800 px</strong>
                </div>
                <div className="vis-dpi-row">
                  <span>Logical Viewport</span>
                  <strong>1646 × 1029 DIP</strong>
                </div>
                <div className="vis-dpi-row good-row">
                  <span>Cursor Coordinate Parity</span>
                  <strong>Exact Match · 0 px Drift</strong>
                </div>
              </div>
            )}

            {activeIdx === 3 && (
              <div
                className="vis-box"
                key="guard"
                onMouseMove={() => setGuardPaused(true)}
              >
                <div className="vis-dpi-row">
                  <strong>
                    {guardPaused
                      ? "Paused — You took control"
                      : "Waiting for Approval"}
                  </strong>
                  <span className="muted-dark">Sensitive action</span>
                </div>
                <div className="guard-sim-strip">
                  <span>Click “Send” in Release Mail</span>
                  <span className="send-pill">Send</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 10,
                  }}
                >
                  <small className="muted-dark">
                    Move mouse inside box to test takeover
                  </small>
                  <button
                    type="button"
                    className="btn btn-sm btn-bronze"
                    onClick={() => setGuardPaused(false)}
                  >
                    {guardPaused ? "Reset Check" : "Verify"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
