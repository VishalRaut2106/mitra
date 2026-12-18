import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import type { AvatarHandle } from "@bible-strong/avatar-react";
import { Onee } from "./OneeAvatar";
import { TextSwap } from "./Transitions";

export interface OneeGuideHandle {
  focusCue: (msg: string, state?: string, rect?: DOMRect) => void;
  poke: (gesture: "nod" | "bounce" | "spin") => void;
  clearCue: () => void;
}

export const OneeGuide = forwardRef<
  OneeGuideHandle,
  {
    onQuickJump: (targetId: string) => void;
  }
>(function OneeGuide({ onQuickJump }, ref) {
  const avatarRef = useRef<AvatarHandle>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const [collapsed, setCollapsed] = useState(true);
  const [avatarState, setAvatarState] = useState<string>("idle");
  const [reportedState, setReportedState] = useState<string | null>("idle");
  const [emphasis, setEmphasis] = useState(false);
  const [lookAt, setLookAt] = useState<[number, number] | null>(null);
  const [message, setMessage] = useState(
    "Point at any download link or test a Hinglish command to see how Mitra responds.",
  );
  const [ctaIndex, setCtaIndex] = useState(0);

  const tourStops = [
    {
      target: "downloads",
      label: "Go to Downloads",
      tip: "Choose Windows Installer, Portable ZIP, or Apple Silicon DMG.",
      state: "excited",
    },
    {
      target: "sandbox",
      label: "Try Command Sandbox",
      tip: "Test “Notepad kholo” or “Numbers dikhao” directly in the workbench.",
      state: "curious",
    },
    {
      target: "precision",
      label: "Check DPI and Numbers",
      tip: "Compare physical Windows DPI coordinates against Chromium DIP layout.",
      state: "working",
    },
    {
      target: "guard",
      label: "Inspect Safety Guard",
      tip: "Move your cursor over the approval card to trigger immediate pause.",
      state: "listening",
    },
  ];

  const computeLookAt = (rect?: DOMRect): [number, number] | null => {
    if (!rect || !btnRef.current) return null;
    const ar = btnRef.current.getBoundingClientRect();
    const acx = ar.left + ar.width / 2;
    const acy = ar.top + ar.height / 2;
    const tcx = rect.left + rect.width / 2;
    const tcy = rect.top + rect.height / 2;
    const nx = Math.max(-1, Math.min(1, (tcx - acx) / 520));
    const ny = Math.max(-1, Math.min(1, (acy - tcy) / 420));
    return [Number(nx.toFixed(2)), Number(ny.toFixed(2))];
  };

  useImperativeHandle(ref, () => ({
    focusCue(msg, nextState = "curious", rect) {
      setMessage(msg);
      setAvatarState(nextState);
      setEmphasis(nextState === "excited");
      setLookAt(computeLookAt(rect));
    },
    poke(gesture) {
      avatarRef.current?.poke(gesture);
    },
    clearCue() {
      setLookAt(null);
      setEmphasis(false);
      setAvatarState("idle");
    },
  }));

  const handleAvatarClick = () => {
    if (collapsed) {
      setCollapsed(false);
      avatarRef.current?.poke("bounce");
      return;
    }
    const nextIdx = (ctaIndex + 1) % tourStops.length;
    setCtaIndex(nextIdx);
    const stop = tourStops[nextIdx];
    setMessage(stop.tip);
    setAvatarState(stop.state);
    avatarRef.current?.poke(nextIdx % 2 === 0 ? "nod" : "bounce");
  };

  const activeStop = tourStops[ctaIndex];

  return (
    <aside className="onee-dock" aria-label="Onee interactive guide">
      {!collapsed && (
        <div className="onee-bubble" aria-live="polite">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <strong style={{ fontSize: 13.5 }}>Onee Guide</strong>
            <span
              className="muted-text"
              style={{ fontSize: 12, fontWeight: 600 }}
              title="Live avatar state"
            >
              {reportedState ?? avatarState}
            </span>
            <button
              type="button"
              aria-label="Minimize guide bubble"
              onClick={() => setCollapsed(true)}
              style={{
                border: 0,
                background: "transparent",
                cursor: "pointer",
                padding: "4px 6px",
                minWidth: 28,
                minHeight: 28,
                borderRadius: 999,
              }}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>

          <p
            style={{
              margin: "0 0 12px",
              fontSize: 13.5,
              lineHeight: 1.45,
              minHeight: 38,
            }}
          >
            <TextSwap text={message} />
          </p>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                avatarRef.current?.poke("bounce");
                setAvatarState("celebrate");
                onQuickJump(activeStop.target);
              }}
            >
              {activeStop.label}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleAvatarClick}
            >
              Next Tip
            </button>
          </div>
        </div>
      )}

      <button
        ref={btnRef}
        type="button"
        className={`onee-avatar-btn ${collapsed ? "" : "expanded"}`}
        aria-label={
          collapsed
            ? "Open Onee interactive tour guide"
            : "Advance Onee tour tip"
        }
        aria-expanded={!collapsed}
        onClick={handleAvatarClick}
      >
        <Onee
          ref={avatarRef}
          state={avatarState}
          emphasis={emphasis}
          lookAt={lookAt}
          followPointer={lookAt === null}
          size={collapsed ? 52 : 68}
          className="onee-svg"
          ariaLabel="Onee animated assistant avatar"
          onStateChange={(next) => setReportedState(next)}
        />
        {collapsed && (
          <span
            style={{
              display: "flex",
              flexDirection: "column",
              textAlign: "left",
              lineHeight: 1.2,
            }}
          >
            <strong style={{ fontSize: 13 }}>Guide</strong>
            <span className="muted-text" style={{ fontSize: 11.5 }}>
              {reportedState ?? avatarState}
            </span>
          </span>
        )}
      </button>
    </aside>
  );
});
