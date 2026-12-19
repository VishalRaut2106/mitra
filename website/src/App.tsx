import { useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { AvatarHandle } from "@bible-strong/avatar-react";
import { GitHubStarBadge } from "./components/GitHubStarBadge";
import { Onee } from "./components/OneeAvatar";
import { OneeGuide, type OneeGuideHandle } from "./components/OneeGuide";
import {
  AccordionItem,
  PromoVideoModal,
  TextSwap,
} from "./components/Transitions";
import {
  MagneticWrap,
  SplitTextReveal,
} from "./components/ui/MotionPrimitives";
import HeroText from "./components/ui/HeroText";
import { ContainerScroll3D } from "./components/ui/ContainerScroll3D";
import { PinnedStoryStage } from "./components/ui/PinnedStoryStage";
import {
  AnimatedStat,
  SpotlightCard,
  TracingBeam,
} from "./components/ui/InteractiveShowcase";
import { CommandMarquee } from "./components/ui/CommandMarquee";
import {
  AI_MODES,
  COMMAND_PRESETS,
  DOWNLOADS,
  FAQS,
  type CommandPreset,
} from "./data/mitra";
import {
  useScrollChoreography,
  type SectionId,
} from "./hooks/useScrollChoreography";

gsap.registerPlugin(ScrollTrigger);

function detectDefaultOs(): "windows-exe" | "macos" | "linux" {
  if (typeof navigator === "undefined") return "windows-exe";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("mac")) return "macos";
  if (ua.includes("linux") && !ua.includes("android")) return "linux";
  return "windows-exe";
}

const SECTION_CUES: Record<SectionId, { msg: string; state: string }> = {
  top: { msg: "Download Mitra or play the 24s launch video.", state: "idle" },
  sandbox: {
    msg: "Test any Hinglish or English command below.",
    state: "curious",
  },
  gallery: {
    msg: "Watch Mitra's single Workspace scroll into perspective.",
    state: "searching",
  },
  precision: {
    msg: "Step through Wake, Numbers, DPI Calibration, and Guard.",
    state: "working",
  },
  guard: {
    msg: "Run offline on Ollama or connect Live Cloud voice.",
    state: "listening",
  },
  downloads: {
    msg: "Choose your installer — verified via GitHub Releases.",
    state: "celebrate",
  },
};

export function App() {
  const dockOneeRef = useRef<OneeGuideHandle>(null);
  const inlineOneeRef = useRef<AvatarHandle>(null);
  const { progress, activeSection } = useScrollChoreography();

  const [selectedOs, setSelectedOs] = useState<
    "windows-exe" | "macos" | "linux"
  >(detectDefaultOs);
  const [filmOpen, setFilmOpen] = useState(false);

  // Command workbench state
  const [cmdInput, setCmdInput] = useState("Notepad kholo");
  const [activePreset, setActivePreset] = useState<CommandPreset>(
    COMMAND_PRESETS[0],
  );
  const [stepProgress, setStepProgress] = useState<number>(
    COMMAND_PRESETS[0].steps.length,
  );
  const [sandboxPhase, setSandboxPhase] = useState<
    "listening" | "working" | "done"
  >("done");
  const [inlineOneeState, setInlineOneeState] = useState<string>("idle");
  const [inlineReportedState, setInlineReportedState] = useState<string | null>(
    "idle",
  );
  const [copiedCli, setCopiedCli] = useState(false);

  // Connect Lenis inertial smooth scrolling cleanly to GSAP ScrollTrigger
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  // Scroll-choreographed Onee state updates across major acts
  useEffect(() => {
    const cue = SECTION_CUES[activeSection];
    if (!cue) return;
    dockOneeRef.current?.focusCue(cue.msg, cue.state);
  }, [activeSection]);

  const primaryDownload = useMemo(
    () => DOWNLOADS.find((d) => d.id === selectedOs) ?? DOWNLOADS[0],
    [selectedOs],
  );

  const runSandboxCommand = (raw: string) => {
    const clean = raw.trim() || "Notepad kholo";
    const query = clean.toLowerCase();
    const matched =
      COMMAND_PRESETS.find((p) =>
        query.includes(p.command.toLowerCase().split(" ")[0]),
      ) ??
      (query.includes("youtube")
        ? COMMAND_PRESETS[1]
        : query.includes("number")
          ? COMMAND_PRESETS[2]
          : query.includes("scroll") || query.includes("neeche")
            ? COMMAND_PRESETS[3]
            : {
                id: "custom",
                command: clean,
                modeNote: "Hinglish / AI parser",
                intent: `Running “${clean}” cleanly.`,
                steps: [
                  `Parsed “${clean}”`,
                  "Verified target and executed command",
                ],
                resultLabel: `Done: “${clean}”`,
                oneeState: "celebrate" as const,
              });

    setActivePreset(matched);
    setSandboxPhase("listening");
    setStepProgress(1);
    setInlineOneeState("listening");
    dockOneeRef.current?.focusCue(
      `Listening to “${matched.command}”…`,
      "listening",
    );

    window.setTimeout(() => {
      setSandboxPhase("working");
      setStepProgress(Math.min(2, matched.steps.length));
      setInlineOneeState(matched.oneeState);
      dockOneeRef.current?.focusCue(matched.intent, matched.oneeState);
    }, 340);

    window.setTimeout(() => {
      setSandboxPhase("done");
      setStepProgress(matched.steps.length);
      setInlineOneeState("celebrate");
      inlineOneeRef.current?.poke("bounce");
      dockOneeRef.current?.focusCue(matched.resultLabel, "celebrate");
      dockOneeRef.current?.poke("bounce");
    }, 780);
  };

  useEffect(() => {
    if (!copiedCli) return;
    const t = window.setTimeout(() => setCopiedCli(false), 2200);
    return () => window.clearTimeout(t);
  }, [copiedCli]);

  const scrollTo = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to Content
      </a>

      <header className="site-header">
        <div className="wrap header-inner">
          <a href="#top" className="brand-lockup" translate="no">
            <img src="./media/mitra.png" alt="" width={30} height={30} />
            <span>Mitra</span>
          </a>

          <nav className="header-links" aria-label="Primary navigation">
            <a
              href="#gallery"
              className={activeSection === "gallery" ? "active" : ""}
            >
              Workspace
            </a>
            <a
              href="#precision"
              className={activeSection === "precision" ? "active" : ""}
            >
              Pipeline
            </a>
            <a
              href="#sandbox"
              className={activeSection === "sandbox" ? "active" : ""}
            >
              Sandbox
            </a>
            <a
              href="#guard"
              className={activeSection === "guard" ? "active" : ""}
            >
              AI Stack
            </a>
            <a
              href="#downloads"
              className={activeSection === "downloads" ? "active" : ""}
            >
              Download
            </a>
          </nav>

          <div className="header-actions">
            <GitHubStarBadge />
            <button
              type="button"
              className="btn btn-sm header-watch-btn"
              onClick={() => setFilmOpen(true)}
            >
              Watch Film
            </button>
            <MagneticWrap strength={0.22}>
              <a href="#downloads" className="btn btn-sm btn-primary">
                Download
              </a>
            </MagneticWrap>
          </div>
        </div>
        <div
          className="scroll-progress"
          aria-hidden="true"
          style={{ transform: `scaleX(${progress.toFixed(4)})` }}
        />
      </header>

      <main id="main">
        {/* Act 1: Kinetic 3-Slice Shutter Hero Stage */}
        <section id="top">
          <HeroText
            text="MITRA"
            subtitle="Bolo. Mitra kar dega. Voice and screen automation for Windows, macOS, and Linux in Hindi, English, and Hinglish."
            actions={
              <>
                <div className="hero-ctas" style={{ justifyContent: "center" }}>
                  <MagneticWrap strength={0.28}>
                    <a
                      href={primaryDownload.url}
                      className="btn btn-primary"
                      translate="no"
                      onMouseEnter={(e) =>
                        dockOneeRef.current?.focusCue(
                          `Grab ${primaryDownload.fileLabel} directly from Releases.`,
                          "excited",
                          e.currentTarget.getBoundingClientRect(),
                        )
                      }
                      onClick={() => dockOneeRef.current?.poke("bounce")}
                    >
                      Download {primaryDownload.fileLabel}
                    </a>
                  </MagneticWrap>

                  <button
                    type="button"
                    className="btn"
                    onMouseEnter={(e) =>
                      dockOneeRef.current?.focusCue(
                        "Watch the 24s beat-synced launch video.",
                        "curious",
                        e.currentTarget.getBoundingClientRect(),
                      )
                    }
                    onClick={() => setFilmOpen(true)}
                  >
                    Watch Launch Video
                  </button>
                </div>

                <div
                  className="os-switcher"
                  role="group"
                  aria-label="Select operating system"
                >
                  <button
                    type="button"
                    className="pill-toggle"
                    aria-pressed={selectedOs === "windows-exe"}
                    onClick={() => setSelectedOs("windows-exe")}
                  >
                    Windows
                  </button>
                  <button
                    type="button"
                    className="pill-toggle"
                    aria-pressed={selectedOs === "macos"}
                    onClick={() => setSelectedOs("macos")}
                  >
                    macOS
                  </button>
                  <button
                    type="button"
                    className="pill-toggle"
                    aria-pressed={selectedOs === "linux"}
                    onClick={() => setSelectedOs("linux")}
                  >
                    Linux
                  </button>
                </div>
              </>
            }
          />
        </section>

        {/* Act 2: Single-Screenshot Aceternity 3D Scroll Showcase */}
        <section id="gallery" className="band band-linen">
          <ContainerScroll3D onWatchFilm={() => setFilmOpen(true)} />
        </section>

        {/* Kinetic Velocity Command Ribbon */}
        <CommandMarquee
          onSelect={(cmd) => {
            setCmdInput(cmd);
            scrollTo("sandbox");
            window.setTimeout(() => runSandboxCommand(cmd), 350);
          }}
        />

        {/* Act 3: Pinned GSAP ScrollTrigger 4-Step Choreography (Obsidian Atelier) */}
        <section id="precision" className="band band-dark">
          <div className="wrap">
            <div className="section-intro">
              <SplitTextReveal
                as="h2"
                text="Four precision layers. One calm flow."
                triggerOnScroll
              />
              <p>
                Scroll through each stage to watch Mitra and Onee demonstrate
                the pipeline.
              </p>
            </div>

            <PinnedStoryStage />
          </div>
        </section>

        {/* Act 4: Interactive Hinglish Workbench + Inline Onee */}
        <section id="sandbox" className="band band-linen">
          <div className="wrap">
            <div className="section-intro">
              <SplitTextReveal
                as="h2"
                text="Try Hinglish commands right here."
                triggerOnScroll
              />
              <p>Click any command pill above or type your own phrase below.</p>
            </div>

            <div className="workbench">
              <div className="workbench-main">
                <form
                  className="cmd-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    runSandboxCommand(cmdInput);
                  }}
                >
                  <label htmlFor="sandbox-cmd" className="sr-only">
                    Test a Hinglish or English command
                  </label>
                  <input
                    id="sandbox-cmd"
                    name="command"
                    type="text"
                    autoComplete="off"
                    className="cmd-input"
                    value={cmdInput}
                    onChange={(e) => setCmdInput(e.target.value)}
                    placeholder="Ask Mitra… e.g. Notepad kholo"
                  />
                  <MagneticWrap strength={0.2}>
                    <button type="submit" className="btn btn-primary">
                      Run
                    </button>
                  </MagneticWrap>
                </form>

                <div
                  className="os-switcher"
                  role="group"
                  aria-label="Preset commands"
                >
                  {COMMAND_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="pill-toggle"
                      aria-pressed={activePreset.id === preset.id}
                      onClick={() => {
                        setCmdInput(preset.command);
                        runSandboxCommand(preset.command);
                      }}
                    >
                      {preset.command}
                    </button>
                  ))}
                </div>

                <ul
                  className="ruled-list"
                  aria-live="polite"
                  style={{ marginTop: 22 }}
                >
                  {activePreset.steps.slice(0, stepProgress).map((step, i) => (
                    <li key={step}>
                      <span>
                        {i + 1}. {step}
                      </span>
                      <span
                        style={{
                          color: "var(--good)",
                          fontWeight: 600,
                          fontSize: 13.5,
                        }}
                      >
                        Done
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="workbench-side">
                <div>
                  <p
                    className="muted-text"
                    style={{
                      margin: "0 0 10px",
                      fontSize: 13.5,
                      fontWeight: 600,
                    }}
                  >
                    {activePreset.modeNote}
                  </p>
                  <div className="island-bar" aria-live="polite">
                    <img
                      src="./media/mitra.png"
                      alt=""
                      width={28}
                      height={28}
                    />
                    {sandboxPhase !== "done" ? (
                      <span className="wave-mini" aria-hidden="true">
                        <b />
                        <b />
                        <b />
                        <b />
                      </span>
                    ) : (
                      <span className="dot" aria-hidden="true" />
                    )}
                    <strong>
                      <TextSwap
                        text={
                          sandboxPhase === "listening"
                            ? "Listening…"
                            : sandboxPhase === "working"
                              ? `Running “${activePreset.command}”…`
                              : activePreset.resultLabel
                        }
                      />
                    </strong>
                  </div>
                </div>

                <div className="onee-inline-stage">
                  <button
                    type="button"
                    aria-label="Interact with Onee avatar"
                    onClick={() => {
                      const cycle = [
                        "idle",
                        "curious",
                        "listening",
                        "celebrate",
                      ];
                      const next =
                        cycle[
                          (cycle.indexOf(inlineOneeState) + 1) % cycle.length
                        ];
                      setInlineOneeState(next);
                      inlineOneeRef.current?.poke(
                        next === "celebrate" ? "spin" : "bounce",
                      );
                    }}
                    style={{
                      flex: "none",
                      width: 84,
                      height: 84,
                      borderRadius: 18,
                      border: "1px solid var(--line)",
                      background: "var(--canvas)",
                      cursor: "pointer",
                      display: "grid",
                      placeItems: "center",
                      overflow: "visible",
                    }}
                  >
                    <Onee
                      ref={inlineOneeRef}
                      state={inlineOneeState}
                      followPointer
                      size={72}
                      className="onee-svg"
                      ariaLabel="Onee interactive companion"
                      onStateChange={(next) => setInlineReportedState(next)}
                    />
                  </button>
                  <div>
                    <strong
                      style={{
                        display: "block",
                        fontSize: 15,
                        marginBottom: 2,
                      }}
                    >
                      Onee — {inlineReportedState ?? inlineOneeState}
                    </strong>
                    <p
                      className="muted-text"
                      style={{ margin: 0, fontSize: 13.5 }}
                    >
                      Click to cycle gestures or watch Onee react to commands.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Act 5: Animated Stat Metrics + Spotlight Bento Providers */}
        <section id="guard" className="band">
          <div className="wrap">
            <div className="stats-row">
              <AnimatedStat
                target={100}
                suffix="+"
                label="Spoken Languages"
                detail="Hindi, English, Hinglish, and system locales"
              />
              <AnimatedStat
                target={15}
                suffix="m"
                label="Ollama Warm Hold"
                detail="Keeps weights hot in 4–8 GB laptop VRAM"
              />
              <AnimatedStat
                target={960}
                suffix="px"
                label="Fast Vision Compression"
                detail="~55% fewer vision tokens before Guard verification"
              />
              <AnimatedStat
                target={0}
                suffix=""
                label="Telemetry Bytes Sent"
                detail="Keys stay encrypted in OS Keychain / DPAPI"
              />
            </div>

            <div className="section-intro">
              <SplitTextReveal
                as="h2"
                text="Choose local speed or cloud voice."
                triggerOnScroll
              />
            </div>

            <div className="bento-three">
              {AI_MODES.map((mode) => (
                <SpotlightCard key={mode.id}>
                  <h3>{mode.label}</h3>
                  <p
                    className="muted-text"
                    style={{ marginTop: 0, marginBottom: 16 }}
                  >
                    {mode.behavior}
                  </p>
                  <ul className="ruled-list">
                    {mode.providers.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </SpotlightCard>
              ))}
            </div>
          </div>
        </section>

        {/* Act 6: TracingBeam Downloads, CLI & FAQ */}
        <section id="downloads" className="band band-linen">
          <div className="wrap">
            <TracingBeam>
              <div className="section-intro" style={{ marginBottom: 32 }}>
                <SplitTextReveal
                  as="h2"
                  text="Download Mitra 0.5.4."
                  triggerOnScroll
                />
                <p>
                  SHA-512 verified GitHub Releases with seamless in-app updates.
                </p>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table className="download-table">
                  <thead>
                    <tr>
                      <th>Platform</th>
                      <th>Package</th>
                      <th>Notes</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DOWNLOADS.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.platform}</strong>
                        </td>
                        <td
                          className="mono"
                          translate="no"
                          style={{ fontSize: 13.5 }}
                        >
                          {row.fileLabel}
                        </td>
                        <td className="muted-text" style={{ fontSize: 14 }}>
                          {row.notes}
                        </td>
                        <td>
                          <MagneticWrap strength={0.2}>
                            <a
                              href={row.url}
                              className="btn btn-sm btn-primary"
                              onClick={() =>
                                dockOneeRef.current?.poke("bounce")
                              }
                            >
                              {row.ctaLabel}
                            </a>
                          </MagneticWrap>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div id="build-cli" className="cli-box" translate="no">
                <code>
                  node app/headless/cli.js --provider openrouter --json "Take a
                  screenshot"
                </code>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(
                        'node app/headless/cli.js --provider openrouter --json "Take a screenshot"',
                      )
                      .catch(() => {});
                    setCopiedCli(true);
                  }}
                >
                  {copiedCli ? "Copied" : "Copy CLI"}
                </button>
              </div>

              <div style={{ maxWidth: 820 }}>
                {FAQS.map((item, idx) => (
                  <AccordionItem
                    key={item.q}
                    question={item.q}
                    answer={item.a}
                    defaultOpen={idx === 0}
                  />
                ))}
              </div>
            </TracingBeam>
          </div>
        </section>
      </main>

      <footer className="wrap site-footer">
        <div>
          <strong translate="no">Mitra</strong> — By{" "}
          <a
            href="https://github.com/VishalRaut2106/mitra"
            style={{ textDecoration: "underline" }}
          >
            Vishal Raut (@VishalRaut2106)
          </a>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          <a href="https://github.com/VishalRaut2106/mitra/releases">
            Releases
          </a>
          <a href="https://www.instagram.com/vishalraut2106/">Instagram</a>
          <a href="https://x.com/vishalraut2106">X / Twitter</a>
          <span>MIT License</span>
        </div>
      </footer>

      <PromoVideoModal open={filmOpen} onClose={() => setFilmOpen(false)} />
      <OneeGuide ref={dockOneeRef} onQuickJump={scrollTo} />
    </>
  );
}

export default App;
