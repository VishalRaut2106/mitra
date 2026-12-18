// Cinematic, beat-synced 1920x1080 30fps launch video renderer for Mitra,
// built following latent-spaces/brag principles: real captured UI, real music
// & CC0 SFX beats, audio-reactive halo luminance, humanPath cursor physics,
// verification stills, poster capture (brag.jpg), and H.264 MP4 output.
const { app, BrowserWindow, nativeImage } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");

const root = path.resolve(__dirname, "..");
const mediaDir = path.join(root, "media");
const outDir = path.join(mediaDir, "brag-output");
const workDir = path.join(outDir, "work");
fs.mkdirSync(workDir, { recursive: true });

// Locate brag bundled audio assets if cloned in scratch/brag (or fallback cleanly).
const bragAssetsCandidates = [
  path.join(
    process.env.USERPROFILE || "",
    ".gemini/antigravity/brain/3563f58e-5354-461f-8e13-ad54945cb8cb/scratch/brag/skills/brag/assets",
  ),
  path.join(root, "scratch/brag/skills/brag/assets"),
];
const bragAssetsDir = bragAssetsCandidates.find((p) => fs.existsSync(p)) || "";

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.on("window-all-closed", (e) => e.preventDefault());

function dataUrl(filePath, mime = "image/png") {
  return `data:${mime};base64,${fs.readFileSync(filePath).toString("base64")}`;
}

function loadAudioBase64(relPath) {
  if (!bragAssetsDir) return null;
  const full = path.join(bragAssetsDir, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full).toString("base64");
}

const promoPreloadPath = path.join(workDir, "__promo_preload.js");
const pkgVersion = require("../package.json").version;
fs.writeFileSync(
  promoPreloadPath,
  `
const { contextBridge } = require("electron");
contextBridge.exposeInMainWorld("pilot", {
  transcript: () => {},
  watch: () => {},
  send: async (op) => {
    if (op === "state") {
      return {
        version: ${JSON.stringify(pkgVersion)},
        theme: "light",
        provider: "ollama",
        model: "qwen3-vl:2b-instruct",
        configured: true,
        direct: false,
        voiceEnabled: true,
        active: false,
        voice: false,
        review: "matters",
        shortcut: "Ctrl + Space",
        wake: "armed",
        sound: true,
        windows: true,
        lab: false,
        kind: "wake",
        text: "Say Hey Mitra to start AI voice",
        display: { physical: "1920x1080", scalePercent: 150 }
      };
    }
    return {};
  }
});
contextBridge.exposeInMainWorld("sky", {
  on: () => {},
  send: () => {},
  invoke: async () => ({
    platform: "win32",
    locale: "en",
    configured: true,
    provider: "ollama",
    voice: true,
    permissions: { mic: "granted", input: "granted", screen: "granted" },
    languages: [{ id: "auto", label: "Automatic" }],
    shortcutKeys: ["Ctrl", "Space"]
  })
});
contextBridge.exposeInMainWorld("readPulse", (fn) =>
  setTimeout(() => fn({ kind: "wake", text: "Offline Whisper · Hindi / Hinglish" }), 20),
);
contextBridge.exposeInMainWorld("readChime", () => {});
`,
);

async function captureWindowPng(file, { width, height, readyCode }) {
  const win = new BrowserWindow({
    width,
    height,
    show: false,
    transparent: true,
    frame: false,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: promoPreloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  win.webContents.setZoomFactor(1);
  try {
    await win.loadFile(path.join(root, "app", file));
    await wait(520);
    if (readyCode) {
      await win.webContents.executeJavaScript(readyCode, true);
      await wait(320);
    }
    const image = await win.webContents.capturePage();
    return `data:image/png;base64,${image.toPNG().toString("base64")}`;
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }
}

app.whenReady().then(async () => {
  try {
    console.log("Capturing live Mitra UI layers…");
    const logoUrl = dataUrl(path.join(root, "assets/icon.png"));
    const dashEmptyPng = await captureWindowPng("mitra.html", {
      width: 1060,
      height: 738,
      readyCode: `document.getElementById("prompt").value = "";`,
    });
    const barIdlePng = await captureWindowPng("bar.html", {
      width: 320,
      height: 52,
      readyCode: `input.blur();`,
    });
    const barListeningPng = await captureWindowPng("bar.html", {
      width: 300,
      height: 52,
      readyCode: `show("listening", "Notepad kholo");`,
    });
    const pulsePng = await captureWindowPng("pulse.html", {
      width: 360,
      height: 92,
      readyCode: `
        document.getElementById("card").className = "listen shown";
        document.getElementById("title").textContent = "Listening";
        document.getElementById("event").textContent = "Offline Whisper · Hindi / Hinglish";
      `,
    });
    const reviewPng = await captureWindowPng("controls/review.html", {
      width: 410,
      height: 392,
      readyCode: `
        document.getElementById("waiting").textContent = "Waiting for you";
        document.getElementById("title").textContent = "Click “Send” in Mail";
        document.getElementById("details").textContent = "Message: “Mitra build is live — ready for review.”";
        document.getElementById("cancel").textContent = "Cancel";
        const allow = document.getElementById("allow");
        allow.textContent = "Allow";
        allow.disabled = false;
        document.getElementById("how").textContent = "Ctrl + Shift + Enter  ·  Esc to stop";
        const pic = document.getElementById("picture");
        const img = document.getElementById("preview");
        const ring = document.getElementById("ring");
        const c = document.createElement("canvas");
        c.width = 340; c.height = 112;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#efe9df"; ctx.fillRect(0, 0, 340, 112);
        ctx.fillStyle = "#fffdf9"; ctx.fillRect(14, 14, 312, 84);
        ctx.fillStyle = "#241e18"; ctx.font = "600 13px Segoe UI, sans-serif";
        ctx.fillText("Release Summary Email", 26, 42);
        ctx.fillStyle = "#6b5b4b"; ctx.beginPath(); ctx.roundRect(242, 56, 70, 26, 8); ctx.fill();
        ctx.fillStyle = "#fffdf9"; ctx.font = "600 12px Segoe UI, sans-serif";
        ctx.fillText("Send", 262, 73);
        img.src = c.toDataURL();
        pic.hidden = false;
        const bx = img.offsetLeft + (img.clientWidth * 242) / 340;
        const by = img.offsetTop + (img.clientHeight * 56) / 112;
        const bw = (img.clientWidth * 70) / 340;
        const bh = (img.clientHeight * 26) / 112;
        ring.style.left = Math.round(bx - 5) + "px";
        ring.style.top = Math.round(by - 5) + "px";
        ring.style.width = Math.round(bw + 10) + "px";
        ring.style.height = Math.round(bh + 10) + "px";
        ring.hidden = false;
      `,
    });

    const audioFiles = {
      music: loadAudioBase64(
        "music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3",
      ),
      bell0: loadAudioBase64("sfx/impact/impactBell_heavy_000.ogg"),
      bell3: loadAudioBase64("sfx/impact/impactBell_heavy_003.ogg"),
      bell4: loadAudioBase64("sfx/impact/impactBell_heavy_004.ogg"),
      soft1: loadAudioBase64("sfx/impact/impactSoft_medium_001.ogg"),
      soft4: loadAudioBase64("sfx/impact/impactSoft_medium_004.ogg"),
      drop1: loadAudioBase64("sfx/interface/drop_001.ogg"),
      drop2: loadAudioBase64("sfx/interface/drop_002.ogg"),
      click3: loadAudioBase64("sfx/interface/click_003.ogg"),
      switch2: loadAudioBase64("sfx/interface/switch_002.ogg"),
      mouse1: loadAudioBase64("sfx/ui/mouseclick1.ogg"),
      card1: loadAudioBase64("sfx/casino/card-slide-1.ogg"),
      keys: [1, 2, 3, 4, 5, 6, 7, 8]
        .map((n) => loadAudioBase64(`sfx/keyboard/keypress-00${n}.wav`))
        .filter(Boolean),
    };
    console.log(
      audioFiles.music
        ? "Loaded real music bed & Kenney SFX from brag skill assets."
        : "Using synthesized fallback soundtrack.",
    );

    const stage = new BrowserWindow({
      width: 1920,
      height: 1080,
      show: false,
      webPreferences: {
        contextIsolation: false,
        nodeIntegration: false,
        backgroundThrottling: false,
      },
    });

    const payload = {
      logoUrl,
      dashEmptyPng,
      barIdlePng,
      barListeningPng,
      pulsePng,
      reviewPng,
      version: pkgVersion,
      audioFiles,
    };

    const composerHtml = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html,body{margin:0;background:#f6f2eb;overflow:hidden}</style></head>
<body>
<canvas id="c" width="1920" height="1080"></canvas>
<script>
const P = ${JSON.stringify(payload)};
const W = 1920, H = 1080, FPS = 30, DURATION = 24.0;

function loadImg(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function b64ToBuf(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
  return arr.buffer;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const easeOutQuint = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 5);
const easeInOut = (x) => {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const spring = (x) => {
  const t = clamp(x, 0, 1);
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};
// Fast-in, long-hold visibility envelope with staggered non-overlapping dips.
function sceneEnv(t, a, b, fadeIn = 0.36, fadeOut = 0.28) {
  if (t < a || t > b) return 0;
  return Math.min(easeOut((t - a) / fadeIn), easeOut((b - t) / fadeOut));
}

function drawPointer(ctx, x, y, scale = 1, ripple = 0) {
  if (ripple > 0 && ripple < 1) {
    const rr = 14 + easeOut(ripple) * 44;
    ctx.save();
    ctx.strokeStyle = "rgba(107, 91, 75, " + (0.7 * (1 - ripple)).toFixed(3) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(200, 122, 59, " + (0.24 * (1 - ripple)).toFixed(3) + ")";
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.shadowColor = "rgba(36, 30, 24, 0.35)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 28);
  ctx.lineTo(7, 21);
  ctx.lineTo(13, 33);
  ctx.lineTo(17, 31);
  ctx.lineTo(11, 19);
  ctx.lineTo(20, 19);
  ctx.closePath();
  ctx.fillStyle = "#241e18";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#fffdf9";
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx, t, energy) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#fbf8f3");
  g.addColorStop(0.5, "#f5efe5");
  g.addColorStop(1, "#eae0d0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle audio-reactive warm amber glow + architectural specular bloom
  const pulse = 1 + energy * 0.16;
  const blobs = [
    { x: W * (0.16 + 0.03 * Math.sin(t * 0.35)), y: H * 0.12, r: 680 * pulse, c: "rgba(255,254,250,0.95)" },
    { x: W * 0.84, y: H * (0.18 + 0.03 * Math.cos(t * 0.4)), r: 590 * pulse, c: "rgba(214,158,104," + (0.18 + energy * 0.10).toFixed(3) + ")" },
    { x: W * 0.72, y: H * 0.86, r: 680, c: "rgba(107,91,75,0.10)" },
    { x: W * 0.14, y: H * 0.84, r: 540, c: "rgba(226,214,197,0.65)" },
  ];
  for (const b of blobs) {
    const r = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    r.addColorStop(0, b.c);
    r.addColorStop(1, "rgba(246,242,235,0)");
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  }

  // Fine technical coordinate lines (40px rhythm)
  ctx.save();
  ctx.strokeStyle = "rgba(92, 81, 69, 0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
}

function glassCard(ctx, x, y, w, h, r, { fill = "rgba(255,253,249,0.74)", border = "rgba(58,46,34,0.13)", blurShadow = 36 } = {}) {
  ctx.save();
  ctx.shadowColor = "rgba(45, 35, 24, 0.16)";
  ctx.shadowBlur = blurShadow;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, Math.max(0, r - 1.5)); ctx.stroke();
  ctx.restore();
}

function pill(ctx, cx, y, label, { bg = "rgba(107,91,75,0.12)", color = "#3a2e22", border = "rgba(107,91,75,0.28)", font = "600 20px Segoe UI, sans-serif", padX = 24, h = 42 } = {}) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(label).width;
  const w = tw + padX * 2;
  const x = cx - w / 2;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, y + h / 2 + 1);
  ctx.restore();
}

async function prepareAudio() {
  const actx = new AudioContext({ sampleRate: 48000 });
  const dest = actx.createMediaStreamDestination();
  const analyser = actx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.82;
  analyser.connect(dest);

  const master = actx.createGain();
  master.gain.value = 0.95;
  master.connect(analyser);

  const decode = async (b64) => (b64 ? await actx.decodeAudioData(b64ToBuf(b64)) : null);
  const [musicBuf, bell0, bell3, bell4, soft1, soft4, drop1, drop2, click3, switch2, mouse1, card1] = await Promise.all([
    decode(P.audioFiles.music),
    decode(P.audioFiles.bell0),
    decode(P.audioFiles.bell3),
    decode(P.audioFiles.bell4),
    decode(P.audioFiles.soft1),
    decode(P.audioFiles.soft4),
    decode(P.audioFiles.drop1),
    decode(P.audioFiles.drop2),
    decode(P.audioFiles.click3),
    decode(P.audioFiles.switch2),
    decode(P.audioFiles.mouse1),
    decode(P.audioFiles.card1),
  ]);
  const keyBufs = await Promise.all((P.audioFiles.keys || []).map(decode));

  function playBuf(buf, when, vol = 0.5, fadeIn = 0, fadeOut = 0, maxDur) {
    if (!buf) return;
    const src = actx.createBufferSource();
    src.buffer = buf;
    const g = actx.createGain();
    g.gain.setValueAtTime(fadeIn ? 0.0001 : vol, when);
    if (fadeIn) g.gain.exponentialRampToValueAtTime(vol, when + fadeIn);
    if (fadeOut && maxDur) {
      g.gain.setValueAtTime(vol, when + Math.max(0, maxDur - fadeOut));
      g.gain.exponentialRampToValueAtTime(0.0001, when + maxDur);
    }
    src.connect(g).connect(master);
    src.start(when);
    if (maxDur) src.stop(when + maxDur + 0.05);
  }

  function scheduleAll() {
    const t0 = actx.currentTime + 0.05;
    if (musicBuf) {
      // Vol-12 109.96 BPM bed mixed at 0.34, fades smoothly into final 22.93s bell
      playBuf(musicBuf, t0, 0.34, 0.35, 1.4, DURATION);
    }
    // Major beat-locked reveals
    playBuf(bell0, t0 + 0.52, 0.42);   // beat-locked: 0.56s Hero wordmark
    playBuf(drop1, t0 + 1.60, 0.45);   // beat-grid: 1.64s Platform badge
    playBuf(soft1, t0 + 3.22, 0.52);   // transition -> Scene 2
    // Live typing keypresses (4.20s -> 5.95s, 36 chars @ ~48ms)
    const typed = "YouTube par AI tutorials search karo";
    for (let i = 0; i < typed.length; i++) {
      if (keyBufs.length) {
        const kb = keyBufs[(i * 5 + 3) % keyBufs.length];
        playBuf(kb, t0 + 4.20 + i * 0.048, 0.24);
      }
    }
    playBuf(mouse1, t0 + 6.00, 0.52);  // Dynamic Island drag grab
    playBuf(card1, t0 + 7.05, 0.48);   // Status HUD arrival (7.09s beat)
    playBuf(soft1, t0 + 8.68, 0.56);   // beat-locked: 8.74s -> Scene 3 hard zoom
    playBuf(click3, t0 + 9.27, 0.46);  // beat-grid: 9.29s Wake card
    playBuf(click3, t0 + 9.81, 0.42);  // beat-grid: 9.83s Badges 1-2
    playBuf(click3, t0 + 10.35, 0.44); // beat-grid: 10.37s Badges 3-5
    playBuf(mouse1, t0 + 11.42, 0.58); // beat-grid: 11.46s Badge 4 strike
    playBuf(soft4, t0 + 13.06, 0.54);  // beat-locked: 13.11s -> Scene 4
    playBuf(switch2, t0 + 14.70, 0.44);// beat-grid: 14.73s DPI 125%
    playBuf(switch2, t0 + 15.27, 0.44);// beat-grid: 15.29s DPI 150%
    playBuf(drop1, t0 + 16.35, 0.55);  // beat-grid: 16.38s DPI Lock verified
    playBuf(bell3, t0 + 17.42, 0.45);  // beat-locked: 17.47s -> Scene 5 Guard
    playBuf(drop2, t0 + 19.62, 0.50);  // beat-grid: 19.66s Takeover pause cue
    playBuf(bell4, t0 + 22.88, 0.58);  // beat-locked: 22.93s Outro CTA swell
  }

  return { actx, stream: dest.stream, analyser, scheduleAll };
}

window.buildVideoAndStills = async function () {
  const [logoImg, dashEmpty, barIdle, barListen, pulseImg, reviewImg] = await Promise.all([
    loadImg(P.logoUrl),
    loadImg(P.dashEmptyPng),
    loadImg(P.barIdlePng),
    loadImg(P.barListeningPng),
    loadImg(P.pulsePng),
    loadImg(P.reviewPng),
  ]);

  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const freq = new Uint8Array(128);

  function drawHeroPoster(tForHalo, energy = 0.25, reveal = 1) {
    drawBackdrop(ctx, tForHalo, energy);
    const cx = W / 2, cy = H / 2 - 96;
    const p = spring(reveal);
    const s = 0.84 + 0.16 * p;

    // Orbital calibration hairlines framing hero emblem
    ctx.save();
    ctx.strokeStyle = "rgba(107, 91, 75, " + (0.14 * reveal).toFixed(3) + ")";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 200 * (1 + energy * 0.04), 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([8, 12]);
    ctx.beginPath(); ctx.arc(cx, cy, 248 * (1 - energy * 0.02), tForHalo * 0.3, tForHalo * 0.3 + Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Warm reactive halo
    const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 340 * (1 + energy * 0.18));
    halo.addColorStop(0, "rgba(214, 132, 62, " + (0.30 + energy * 0.18).toFixed(3) + ")");
    halo.addColorStop(1, "rgba(214, 132, 62, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, 340, 0, Math.PI * 2); ctx.fill();

    // Sculptural logo
    const lw = 244 * s;
    ctx.save();
    ctx.shadowColor = "rgba(45, 35, 24, 0.26)";
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 22;
    ctx.beginPath(); ctx.roundRect(cx - lw / 2, cy - lw / 2, lw, lw, 56 * s); ctx.clip();
    ctx.drawImage(logoImg, cx - lw / 2, cy - lw / 2, lw, lw);
    ctx.restore();

    const textReveal = easeOutQuint(clamp((reveal - 0.15) / 0.85, 0, 1));
    ctx.save();
    ctx.globalAlpha = textReveal;
    const dy = (1 - textReveal) * 26;
    ctx.fillStyle = "#241e18";
    ctx.font = "800 92px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Meet Mitra.", cx, cy + 206 + dy);

    ctx.fillStyle = "#5c5145";
    ctx.font = "500 32px Segoe UI, sans-serif";
    ctx.fillText("Voice-controlled desktop AI in Hindi, English & Hinglish.", cx, cy + 260 + dy);

    pill(ctx, cx, cy + 306 + dy, "Windows · macOS · Linux   ·   Offline & Cloud Ready", {
      bg: "rgba(255, 253, 249, 0.72)",
      color: "#241e18",
      border: "rgba(107, 91, 75, 0.30)",
      font: "600 21px Segoe UI, sans-serif",
      h: 46,
      padX: 28,
    });
    ctx.restore();
  }

  function drawFrame(t, energy = 0.15, isPosterFrame = false) {
    if (isPosterFrame) {
      drawHeroPoster(2.0, 0.22, 1);
      return;
    }
    drawBackdrop(ctx, t, energy);

    // ─── SCENE 1 (0.00s → 3.22s): Sculptural Hook ─────────────────────────
    const e1 = sceneEnv(t, 0, 3.22, 0.01, 0.24);
    if (e1 > 0) {
      ctx.save();
      ctx.globalAlpha = e1;
      const push = 1 + clamp(t / 3.22, 0, 1) * 0.03;
      ctx.translate(W / 2, H / 2);
      ctx.scale(push, push);
      ctx.translate(-W / 2, -H / 2);
      drawHeroPoster(t, energy, clamp(t / 0.95, 0.22, 1));
      ctx.restore();
    }

    // ─── SCENE 2 (3.24s → 8.70s): Working Dashboard + Drag Dynamic Island ─
    const e2 = sceneEnv(t, 3.24, 8.70, 0.26, 0.22);
    if (e2 > 0) {
      const dt = t - 3.27;
      ctx.save();
      ctx.globalAlpha = e2;
      const camScale = 0.94 + easeOutQuint(clamp(dt / 0.7, 0, 1)) * 0.06;
      ctx.translate(W / 2, H / 2);
      ctx.scale(camScale, camScale);
      ctx.translate(-W / 2, -H / 2);

      // Headline settled immediately at top
      ctx.fillStyle = "#241e18";
      ctx.font = "700 46px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Linen Glass Dashboard · Drag Dynamic Island Anywhere", W / 2, 88);

      // Real Mitra Dashboard window (left-center)
      const dx = 140, dy = 142, dw = 1120, dh = 780;
      glassCard(ctx, dx - 12, dy - 12, dw + 24, dh + 24, 30);
      ctx.save();
      ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 22); ctx.clip();
      ctx.drawImage(dashEmpty, dx, dy, dw, dh);
      // Real live character-by-character typing in Spotlight prompt box
      const typedStr = "YouTube par AI tutorials search karo";
      const chars = dt > 0.9 ? clamp(Math.floor((dt - 0.9) / 0.048), 0, typedStr.length) : 0;
      if (chars > 0) {
        // Cover placeholder cleanly & render crisp typed copy
        ctx.fillStyle = "rgba(255, 253, 249, 0.94)";
        ctx.fillRect(dx + 258, dy + 402, 580, 32);
        ctx.fillStyle = "#241e18";
        ctx.font = "500 18px Segoe UI, sans-serif";
        ctx.textAlign = "left";
        const shown = typedStr.slice(0, chars);
        ctx.fillText(shown, dx + 266, dy + 424);
        if (Math.floor(t * 2) % 2 === 0 && chars < typedStr.length) {
          const cw = ctx.measureText(shown).width;
          ctx.fillStyle = "#6b5b4b";
          ctx.fillRect(dx + 268 + cw, dy + 408, 2, 20);
        }
      }
      ctx.restore();

      // Right desktop zone demonstrating Movable Dynamic Island + Status HUD
      const rx = 1315, ry = 142, rw = 465, rh = 780;
      glassCard(ctx, rx, ry, rw, rh, 28, { fill: "rgba(246, 242, 235, 0.56)" });
      ctx.fillStyle = "#241e18";
      ctx.font = "700 26px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Movable Dynamic Island", rx + 30, ry + 54);
      ctx.fillStyle = "#5c5145";
      ctx.font = "400 18px Segoe UI, sans-serif";
      ctx.fillText("Grab pill chrome to move across monitors", rx + 30, ry + 86);

      // Animated curved bezier drag of real bar.html capture
      const dragP = easeInOut(clamp((dt - 2.75) / 1.45, 0, 1));
      const islandX = rx + 34 + dragP * 74;
      const islandY = ry + 138 + Math.sin(dragP * Math.PI) * -28 + dragP * 96;
      glassCard(ctx, islandX - 4, islandY - 4, 328, 60, 26, { fill: "rgba(255,253,249,0.2)", blurShadow: 22 });
      ctx.drawImage(dragP > 0.65 ? barListen : barIdle, islandX, islandY, 320, 52);

      // Trail dots showing smooth drag vector
      if (dragP > 0.05 && dragP < 0.98) {
        ctx.save();
        ctx.strokeStyle = "rgba(107, 91, 75, 0.45)";
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx + 90, ry + 164);
        ctx.quadraticCurveTo(rx + 140, ry + 125, islandX + 56, islandY + 26);
        ctx.stroke();
        ctx.restore();
      }

      // Status HUD card arrives at 7.09s (dt = 3.82s)
      const hudT = easeOut(clamp((dt - 3.78) / 0.45, 0, 1));
      if (hudT > 0) {
        ctx.save();
        ctx.globalAlpha = e2 * hudT;
        const hy = ry + 410 + (1 - hudT) * 26;
        ctx.fillStyle = "#241e18";
        ctx.font = "700 24px Segoe UI, sans-serif";
        ctx.fillText("Live Glass Status HUD", rx + 30, hy - 22);
        glassCard(ctx, rx + 26, hy - 4, 412, 108, 22, {
          fill: "rgba(255, 253, 249, 0.94)",
          border: "rgba(107, 91, 75, 0.22)",
          blurShadow: 14,
        });
        ctx.drawImage(pulseImg, rx + 44, hy + 6, 376, 92);
        ctx.restore();
      }

      // Saved position chip
      if (dragP > 0.85) {
        pill(ctx, rx + rw / 2, ry + 610, "✓ Position Saved Across Displays", {
          bg: "rgba(44, 122, 91, 0.14)",
          color: "#2c7a5b",
          border: "rgba(44, 122, 91, 0.35)",
          font: "600 18px Segoe UI, sans-serif",
        });
      }

      // Simulated humanPath pointer grabbing the Dynamic Island grip
      const curAppear = easeOut(clamp((dt - 2.15) / 0.55, 0, 1));
      if (curAppear > 0) {
        const startX = 1120, startY = 660;
        const px = startX + (islandX + 60 - startX) * curAppear;
        const py = startY + (islandY + 26 - startY) * curAppear - Math.sin(curAppear * Math.PI) * 50;
        const tapAge = dt - 2.72;
        const rip = tapAge > 0 && tapAge < 0.65 ? tapAge / 0.65 : 0;
        drawPointer(ctx, px, py, dragP > 0 && dragP < 1 ? 0.92 : 1.0, rip);
      }
      ctx.restore();
    }

    // ─── SCENE 3 (8.72s → 13.07s): Hey Mitra + Numbered Badges Precision ────
    const e3 = sceneEnv(t, 8.72, 13.07, 0.24, 0.22);
    if (e3 > 0) {
      const dt = t - 8.74;
      ctx.save();
      ctx.globalAlpha = e3;

      ctx.fillStyle = "#241e18";
      ctx.font = "700 52px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("“Hey Mitra” — Instant Local Commands & Number Badges", W / 2, 110);

      // Left column: Voice command sequence
      glassCard(ctx, 140, 175, 580, 740, 28);
      pill(ctx, 275, 224, "Wake Word · No Cloud Audio", { font: "700 17px Segoe UI, sans-serif", h: 36, padX: 20 });

      const cmds = [
        { q: "“Hey Mitra, Notepad kholo”", sub: "Offline shortcut · Instant app launch", tAt: 0.35 },
        { q: "“Show numbers”", sub: "UI Accessibility map · Labels controls 1–5", tAt: 0.95 },
        { q: "“4 pe click karo”", sub: "Hinglish selection · Verified before clicking", tAt: 2.05 },
      ];
      cmds.forEach((c, idx) => {
        const reveal = easeOut(clamp((dt - c.tAt) / 0.38, 0, 1));
        if (reveal <= 0) return;
        const y = 295 + idx * 190 + (1 - reveal) * 20;
        ctx.save();
        ctx.globalAlpha = e3 * reveal;
        glassCard(ctx, 180, y, 500, 156, 22, {
          fill: idx === 2 ? "rgba(107,91,75,0.12)" : "rgba(255,253,249,0.78)",
          border: idx === 2 ? "rgba(107,91,75,0.38)" : "rgba(58,46,34,0.12)",
          blurShadow: 14,
        });
        ctx.fillStyle = "#241e18";
        ctx.font = "700 26px Segoe UI, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(c.q, 212, y + 58);
        ctx.fillStyle = "#5c5145";
        ctx.font = "400 20px Segoe UI, sans-serif";
        ctx.fillText(c.sub, 212, y + 102);
        ctx.restore();
      });

      // Right column: Interactive UI screen showing Numbered Controls 1..5
      const sx = 780, sy = 175, sw = 1000, sh = 740;
      glassCard(ctx, sx, sy, sw, sh, 28);
      // App chrome bar
      ctx.fillStyle = "rgba(226, 217, 203, 0.55)";
      ctx.beginPath(); ctx.roundRect(sx + 28, sy + 28, sw - 56, 54, 16); ctx.fill();
      ctx.fillStyle = "#241e18";
      ctx.font = "600 20px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Browser · Numbered Navigation Overlay", sx + 54, sy + 62);

      const controls = [
        { num: "1", label: "Home", x: sx + 70, y: sy + 135, w: 180, h: 64, beat: 0.90 },
        { num: "2", label: "Downloads", x: sx + 280, y: sy + 135, w: 210, h: 64, beat: 1.09 },
        { num: "3", label: "Search videos…", x: sx + 70, y: sy + 245, w: 600, h: 72, beat: 1.45 },
        { num: "4", label: "Subscribe", x: sx + 710, y: sy + 245, w: 220, h: 72, beat: 1.63 },
        { num: "5", label: "Open Next Tutorial →", x: sx + 70, y: sy + 375, w: 860, h: 110, beat: 1.82 },
      ];
      const strikeT = clamp((dt - 2.25) / 0.55, 0, 1);
      const clicked4 = dt >= 2.72;
      for (const ctrl of controls) {
        const is4 = ctrl.num === "4";
        glassCard(ctx, ctrl.x, ctrl.y, ctrl.w, ctrl.h, 18, {
          fill: is4 && clicked4 ? "#6b5b4b" : is4 ? "rgba(255,253,249,0.92)" : "rgba(255,253,249,0.68)",
          border: is4 ? "rgba(107,91,75,0.45)" : "rgba(58,46,34,0.12)",
          blurShadow: 10,
        });
        ctx.fillStyle = is4 && clicked4 ? "#fffdf9" : "#241e18";
        ctx.font = "600 22px Segoe UI, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(ctrl.label, ctrl.x + 28, ctrl.y + ctrl.h / 2 + 8);

        // Number badge pop aligned to beat grid
        const nb = spring(clamp((dt - ctrl.beat) / 0.35, 0, 1));
        if (nb > 0) {
          const bx = ctrl.x - 10, by = ctrl.y - 10;
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(nb, nb);
          ctx.fillStyle = is4 ? "#c87a3b" : "#241e18";
          ctx.strokeStyle = "#fffdf9";
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 12); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fffdf9";
          ctx.font = "700 18px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(ctrl.num, 0, 1);
          ctx.restore();
        }
      }

      // Click cursor landing cleanly on badge [4] at 11.46s (dt = 2.72s)
      const cx0 = sx + 340, cy0 = sy + 520;
      const targetX = controls[3].x + controls[3].w / 2;
      const targetY = controls[3].y + controls[3].h / 2;
      const curX = cx0 + (targetX - cx0) * easeInOut(strikeT);
      const curY = cy0 + (targetY - cy0) * easeInOut(strikeT);
      const ripAge = dt - 2.70;
      const rip = ripAge > 0 && ripAge < 0.75 ? ripAge / 0.75 : 0;
      drawPointer(ctx, curX, curY, 1.15, rip);

      ctx.restore();
    }

    // ─── SCENE 4 (13.09s → 17.43s): Offline AI Speed + Auto Windows DPI ────
    const e4 = sceneEnv(t, 13.09, 17.43, 0.24, 0.22);
    if (e4 > 0) {
      const dt = t - 13.11;
      ctx.save();
      ctx.globalAlpha = e4;

      ctx.fillStyle = "#241e18";
      ctx.font = "700 50px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Fast Local Models. Calibrated to Every Laptop.", W / 2, 110);

      // Left Card: Local + Cloud Pipeline
      glassCard(ctx, 140, 175, 780, 740, 30);
      ctx.fillStyle = "#241e18";
      ctx.font = "700 32px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Local-First Speed Architecture", 190, 245);

      const specs = [
        { k: "Ollama Pre-Warm + keep_alive: 15m", v: "Zero 30s cold-start delay · Fits 4GB–8GB laptop VRAM (num_ctx: 4096)", beat: 0.35 },
        { k: "960px Fast Vision Compression", v: "Cuts vision encoder tokens by ~55% while Guard verifies full resolution", beat: 0.90 },
        { k: "Offline Whisper + Cloud Choice", v: "Speak offline in Hindi/Hinglish or swap to Gemini Live / OpenAI / Custom API", beat: 1.45 },
      ];
      specs.forEach((s, i) => {
        const sr = easeOut(clamp((dt - s.beat) / 0.4, 0, 1));
        const y = 300 + i * 185 + (1 - sr) * 20;
        ctx.save();
        ctx.globalAlpha = e4 * sr;
        glassCard(ctx, 185, y, 690, 152, 22, { fill: "rgba(255,253,249,0.72)", blurShadow: 12 });
        ctx.fillStyle = "#241e18";
        ctx.font = "700 24px Segoe UI, sans-serif";
        ctx.fillText(s.k, 218, y + 54);
        ctx.fillStyle = "#5c5145";
        ctx.font = "400 20px Segoe UI, sans-serif";
        const words = s.v.split(" ");
        let l = "", ly = y + 96;
        for (const w of words) {
          const test = l ? l + " " + w : w;
          if (ctx.measureText(test).width > 620) { ctx.fillText(l, 218, ly); l = w; ly += 28; }
          else l = test;
        }
        ctx.fillText(l, 218, ly);
        ctx.restore();
      });

      // Right Card: Per-Laptop DPI Calibration Visualizer
      glassCard(ctx, 975, 175, 805, 740, 30);
      ctx.fillStyle = "#241e18";
      ctx.font = "700 32px Segoe UI, sans-serif";
      ctx.fillText("Auto Windows DPI Calibration", 1025, 245);
      ctx.fillStyle = "#5c5145";
      ctx.font = "400 20px Segoe UI, sans-serif";
      ctx.fillText("Reads GetCursorPos ↔ DIP ratio at startup & monitor changes", 1025, 282);

      // Animated DPI steps: 100% -> 125% -> 150% -> 175%
      const dpiStages = [
        { pct: "100%", dpi: "96 DPI", res: "1920 × 1080", tAt: 0.40 },
        { pct: "125%", dpi: "120 DPI", res: "1536 × 864 DIP", tAt: 1.55 },
        { pct: "150%", dpi: "144 DPI", res: "1707 × 1067 DIP", tAt: 2.15 },
        { pct: "175%", dpi: "168 DPI", res: "2880 × 1800 Phys", tAt: 2.75 },
      ];
      let activeDpi = dpiStages[0];
      for (const st of dpiStages) if (dt >= st.tAt) activeDpi = st;

      glassCard(ctx, 1025, 325, 705, 530, 24, { fill: "rgba(235, 226, 213, 0.56)", blurShadow: 10 });
      // Calibration pill readout
      pill(ctx, 1215, 360, activeDpi.pct + " · " + activeDpi.dpi + " (" + activeDpi.res + ")", {
        bg: "rgba(107, 91, 75, 0.14)",
        color: "#241e18",
        border: "rgba(107, 91, 75, 0.34)",
        font: "700 18px Segoe UI, sans-serif",
      });

      const targetBtnX = 1440, targetBtnY = 640, targetBtnW = 200, targetBtnH = 66;
      ctx.fillStyle = "#6b5b4b";
      ctx.beginPath(); ctx.roundRect(targetBtnX, targetBtnY, targetBtnW, targetBtnH, 16); ctx.fill();
      ctx.fillStyle = "#fffdf9";
      ctx.font = "600 22px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Continue", targetBtnX + targetBtnW / 2, targetBtnY + 41);

      // Reticle locks onto Continue button perimeter cleanly without obscuring label
      const lockP = easeOutQuint(clamp((dt - 1.55) / 1.72, 0, 1));
      const rx = 1140 + (targetBtnX + targetBtnW / 2 - 1140) * lockP;
      const ry = 500 + (targetBtnY + targetBtnH / 2 - 500) * lockP;
      const locked = dt >= 3.25;
      ctx.save();
      ctx.strokeStyle = locked ? "#2c7a5b" : "#c87a3b";
      ctx.lineWidth = 3;
      if (locked) {
        ctx.fillStyle = "rgba(44, 122, 91, 0.12)";
        ctx.beginPath(); ctx.roundRect(targetBtnX - 9, targetBtnY - 9, targetBtnW + 18, targetBtnH + 18, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#2c7a5b";
        ctx.beginPath(); ctx.arc(targetBtnX + targetBtnW + 4, targetBtnY - 4, 8, 0, Math.PI * 2); ctx.fill();
      } else {
        const rr = 34 - lockP * 8;
        ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx - 44, ry); ctx.lineTo(rx - 22, ry); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx + 22, ry); ctx.lineTo(rx + 44, ry); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx, ry - 44); ctx.lineTo(rx, ry - 22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx, ry + 22); ctx.lineTo(rx, ry + 44); ctx.stroke();
      }
      ctx.restore();

      if (locked) {
        pill(ctx, 1375, 768, "✓ Physical ↔ DIP Exact Match · Zero Drift Pause", {
          bg: "rgba(44, 122, 91, 0.16)",
          color: "#2c7a5b",
          border: "rgba(44, 122, 91, 0.40)",
          font: "700 18px Segoe UI, sans-serif",
        });
      }
      ctx.restore();
    }

    // ─── SCENE 5 (17.45s → 20.71s): Fail-Closed Safety Guard ────────────────
    const e5 = sceneEnv(t, 17.45, 20.71, 0.24, 0.22);
    if (e5 > 0) {
      const dt = t - 17.47;
      ctx.save();
      ctx.globalAlpha = e5;
      const enter = easeOutQuint(clamp(dt / 0.5, 0, 1));

      ctx.fillStyle = "#241e18";
      ctx.font = "700 54px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Fail-Closed Safety. You Stay in Control.", W / 2, 118);

      // Left: Actual review.html Approval Sheet capture framed proportionally
      const rw = 504, rh = 486;
      const cardY = 230 + (1 - enter) * 26;
      glassCard(ctx, 250, cardY, rw, rh, 30);
      ctx.drawImage(reviewImg, 250 + 22, cardY + 22, 460, 440);

      // Right: Hardware Takeover & Zero Bypass cards
      glassCard(ctx, 825, cardY, 845, rh, 30);
      ctx.fillStyle = "#241e18";
      ctx.font = "700 32px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Local Pre-Execution Guard", 900, 298 + (1 - enter) * 26);

      const rules = [
        { t: "Shows exact target pixel box & typed words before clicking Send", delay: 0.25 },
        { t: "Hidden instructions inside screens or emails can never grant approval", delay: 0.70 },
        { t: "Move mouse or type anytime → immediate Paused · You took control", delay: 1.15 },
      ];
      rules.forEach((r, idx) => {
        const rr = easeOut(clamp((dt - r.delay) / 0.38, 0, 1));
        ctx.save();
        ctx.globalAlpha = e5 * rr;
        const y = 372 + idx * 96 + (1 - enter) * 26;
        ctx.fillStyle = "#2c7a5b";
        ctx.font = "700 24px Segoe UI, sans-serif";
        ctx.fillText("✓", 900, y);
        ctx.fillStyle = "#241e18";
        ctx.font = "500 23px Segoe UI, sans-serif";
        const words = r.t.split(" ");
        let l = "", ly = y;
        for (const w of words) {
          const test = l ? l + " " + w : w;
          if (ctx.measureText(test).width > 690) { ctx.fillText(l, 940, ly); l = w; ly += 30; }
          else l = test;
        }
        ctx.fillText(l, 940, ly);
        ctx.restore();
      });

      // Live takeover badge popping on cue 19.66s (dt = 2.19s)
      const takeP = spring(clamp((dt - 2.12) / 0.45, 0, 1));
      if (takeP > 0) {
        ctx.save();
        ctx.globalAlpha = e5;
        ctx.translate(1255, 650);
        ctx.scale(takeP, takeP);
        pill(ctx, 0, -24, "⏸  Paused · You took control  (or press Esc)", {
          bg: "#241e18",
          color: "#fffdf9",
          border: "#6b5b4b",
          font: "700 21px Segoe UI, sans-serif",
          h: 50,
          padX: 30,
        });
        ctx.restore();
      }
      ctx.restore();
    }

    // ─── SCENE 6 (20.73s → 24.00s): Closing Brand Lockup ──────────────────
    const e6 = sceneEnv(t, 20.73, 24.05, 0.28, 0.01);
    if (e6 > 0) {
      const dt = t - 20.75;
      const p = spring(clamp(dt / 0.9, 0, 1));
      ctx.save();
      ctx.globalAlpha = e6;
      const cx = W / 2, cy = H / 2 - 78;

      const glow = ctx.createRadialGradient(cx, cy, 30, cx, cy, 300 * (1 + energy * 0.2));
      glow.addColorStop(0, "rgba(214, 132, 62, 0.28)");
      glow.addColorStop(1, "rgba(214, 132, 62, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, cy, 300, 0, Math.PI * 2); ctx.fill();

      const lw = 216 * (0.82 + 0.18 * p);
      ctx.save();
      ctx.shadowColor = "rgba(45, 35, 24, 0.24)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 18;
      ctx.beginPath(); ctx.roundRect(cx - lw / 2, cy - lw / 2, lw, lw, 50); ctx.clip();
      ctx.drawImage(logoImg, cx - lw / 2, cy - lw / 2, lw, lw);
      ctx.restore();

      ctx.fillStyle = "#241e18";
      ctx.font = "800 84px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Mitra", cx, cy + 188);

      ctx.fillStyle = "#5c5145";
      ctx.font = "500 32px Segoe UI, sans-serif";
      ctx.fillText("Open-source desktop voice & vision copilot.", cx, cy + 242);

      // Strongest beat (22.93s, dt = 2.18s) highlights CTA pill
      const ctaGlow = dt >= 2.15;
      pill(ctx, cx, cy + 292, "github.com/VishalRaut2106/mitra   ·   v" + P.version, {
        bg: ctaGlow ? "#6b5b4b" : "rgba(107, 91, 75, 0.90)",
        color: "#fffdf9",
        border: "#57493c",
        font: "700 24px Segoe UI, sans-serif",
        h: 56,
        padX: 38,
      });
      ctx.restore();
    }

    // Subtle branded footer bar during middle demonstrations
    if (t >= 3.4 && t < 20.6) {
      ctx.save();
      ctx.globalAlpha = 0.82;
      ctx.drawImage(logoImg, 54, H - 68, 32, 32);
      ctx.fillStyle = "#241e18";
      ctx.font = "700 19px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("Mitra v" + P.version, 98, H - 52);
      ctx.fillStyle = "#5c5145";
      ctx.font = "500 18px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("github.com/VishalRaut2106/mitra", W - 54, H - 52);
      ctx.restore();
    }
  }

  // First export crisp verification stills (settled + transition midpoints) and brag.jpg
  const stillTimes = [
    ["brag-poster", 2.0, true],
    ["still-s1-hero", 2.0, false],
    ["still-t12-mid", 3.35, false],
    ["still-s2-dash", 7.8, false],
    ["still-t23-mid", 8.83, false],
    ["still-s3-nums", 11.75, false],
    ["still-s4-dpi", 16.65, false],
    ["still-s5-guard", 19.95, false],
    ["still-s6-outro", 23.1, false],
  ];
  const stills = {};
  for (const [name, timeSec, isPoster] of stillTimes) {
    drawFrame(timeSec, 0.24, isPoster);
    stills[name] = canvas.toDataURL("image/png");
  }

  // Now render full real-time synchronized 1920x1080 H.264 MP4 + mixed audio stream
  const { actx, stream: audioStream, analyser, scheduleAll } = await prepareAudio();
  const mimeCandidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm",
  ];
  const mime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "video/webm";
  const ext = mime.includes("mp4") ? "mp4" : "webm";

  const videoStream = canvas.captureStream(FPS);
  const combined = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audioStream.getAudioTracks(),
  ]);
  const chunks = [];
  const rec = new MediaRecorder(combined, {
    mimeType: mime,
    videoBitsPerSecond: 14_000_000,
    audioBitsPerSecond: 192_000,
  });
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };

  const donePromise = new Promise((resolve) => {
    rec.onstop = async () => {
      await actx.close().catch(() => {});
      const buf = new Uint8Array(await new Blob(chunks).arrayBuffer());
      resolve({ ext, mime, bytes: Array.from(buf), stills });
    };
  });

  // Frame 0 draws crisp settled poster hero; subsequent frames animate smoothly from t=0.03s
  drawFrame(0, 0.24, true);
  rec.start(250);
  scheduleAll();
  const startMs = performance.now();
  let frameIndex = 0;
  await new Promise((resolve) => {
    const timer = setInterval(() => {
      frameIndex++;
      const elapsed = (performance.now() - startMs) / 1000;
      analyser.getByteFrequencyData(freq);
      let bassSum = 0;
      for (let i = 0; i < 12; i++) bassSum += freq[i];
      const energy = clamp(bassSum / (12 * 255), 0, 1);
      drawFrame(Math.min(elapsed, DURATION), energy, frameIndex === 1);
      if (elapsed >= DURATION) {
        clearInterval(timer);
        setTimeout(() => {
          rec.stop();
          resolve();
        }, 120);
      }
    }, 1000 / FPS);
  });

  return await donePromise;
};
</script>
</body>
</html>`;

    const tmpStageHtml = path.join(workDir, "__brag_stage.html");
    fs.writeFileSync(tmpStageHtml, composerHtml);
    try {
      await stage.loadFile(tmpStageHtml);
      console.log(
        "Generating verification stills + rendering 1920x1080 @ 30fps brag video (24s)…",
      );
      const result = await stage.webContents.executeJavaScript(
        "window.buildVideoAndStills()",
        true,
      );

      // Save JPEG poster & inspection stills via Electron nativeImage
      for (const [name, dataUrlPng] of Object.entries(result.stills)) {
        const img = nativeImage.createFromDataURL(dataUrlPng);
        const dest =
          name === "brag-poster"
            ? path.join(outDir, "brag.jpg")
            : path.join(workDir, `${name}.jpg`);
        fs.writeFileSync(dest, img.toJPEG(92));
      }

      const bragVideoPath = path.join(outDir, `brag.${result.ext}`);
      const promoAliasPath = path.join(mediaDir, `mitra-promo.${result.ext}`);
      const buf = Buffer.from(result.bytes);
      fs.writeFileSync(bragVideoPath, buf);
      fs.writeFileSync(promoAliasPath, buf);
      console.log(
        `BRAG VIDEO SAVED: ${bragVideoPath} (${result.mime}, ${Math.round(buf.length / 1024)} KB)`,
      );
    } finally {
      fs.rmSync(tmpStageHtml, { force: true });
      fs.rmSync(promoPreloadPath, { force: true });
      if (!stage.isDestroyed()) stage.destroy();
    }
    app.exit(0);
  } catch (err) {
    console.error(err);
    app.exit(1);
  }
});
