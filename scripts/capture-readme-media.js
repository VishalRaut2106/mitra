// Captures live Mitra Linen Glass UI windows for README.md (media/*.png)
// and composes media/hero.png + media/promo-preview.png.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");

const root = path.resolve(__dirname, "..");
const mediaDir = path.join(root, "media");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mitra-readme-"));
fs.mkdirSync(mediaDir, { recursive: true });

app.on("window-all-closed", (e) => e.preventDefault());

const pkg = require("../package.json");
const preloadPath = path.join(tmpDir, "preload.js");

fs.writeFileSync(
  preloadPath,
  `
const { contextBridge } = require("electron");
contextBridge.exposeInMainWorld("pilot", {
  transcript: () => {},
  watch: () => {},
  send: async (op) => {
    if (op === "state") {
      return {
        version: ${JSON.stringify(pkg.version)},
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
        text: "Hey Mitra armed · ready in Hindi, English & Hinglish",
        display: { physical: "1920x1080", scalePercent: 150 },
      };
    }
    return {};
  },
});
contextBridge.exposeInMainWorld("sky", {
  on: () => {},
  send: () => {},
  invoke: async (op) => {
    if (op === "settings" || op === "prefs") {
      return {
        platform: "win32",
        locale: "en",
        theme: "light",
        configured: true,
        onboarded: true,
        startedAtLogin: false,
        provider: "ollama",
        connection: "ollama",
        model: "qwen3-vl:2b-instruct",
        models: { ollama: "qwen3-vl:2b-instruct" },
        providers: { ollama: { url: "http://localhost:11434/v1" } },
        voice: true,
        direct: false,
        reviewMode: "matters",
        review: "matters",
        shortcut: "Ctrl + Space",
        shortcutKeys: ["Ctrl", "Space"],
        sound: true,
        language: "auto",
        languages: [
          { id: "auto", label: "Automatic" },
          { id: "en", label: "English" },
          { id: "hi", label: "Hindi", native: "हिन्दी" },
        ],
        version: ${JSON.stringify(pkg.version)},
        permissions: { mic: "ok", input: "ok", screen: "ok" },
        localModels: [],
      };
    }
    return {};
  },
});
contextBridge.exposeInMainWorld("readPulse", (fn) => {
  try {
    const raw = location.hash ? decodeURIComponent(location.hash.slice(1)) : "";
    const ev = raw ? JSON.parse(raw) : null;
    if (ev) setTimeout(() => fn(ev), 40);
  } catch {}
});
contextBridge.exposeInMainWorld("readChime", () => {});
`,
);

async function capturePage(file, { width, height, hash = "", readyCode = "" }) {
  const win = new BrowserWindow({
    width,
    height,
    show: false,
    transparent: true,
    frame: false,
    backgroundColor: "#00000000",
    webPreferences: {
      offscreen: true,
      preload: preloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  win.webContents.setZoomFactor(1);
  win.webContents.on("console-message", (ev) => {
    if (ev.level === "error") console.error(`[${file}]`, ev.message);
  });
  try {
    await win.loadFile(
      path.join(root, "app", file),
      hash ? { hash } : undefined,
    );
    await wait(550);
    if (readyCode) {
      await win.webContents.executeJavaScript(readyCode, true);
    }
    await win.webContents.executeJavaScript(
      `new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`,
      true,
    );
    await wait(450);
    const img = await win.webContents.capturePage();
    return `data:image/png;base64,${img.toPNG().toString("base64")}`;
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }
}

function saveDataUrl(outFile, url) {
  const b64 = url.replace(/^data:image\/\w+;base64,/, "");
  fs.writeFileSync(path.join(mediaDir, outFile), Buffer.from(b64, "base64"));
}

app.whenReady().then(async () => {
  try {
    console.log("Capturing live Mitra UI windows for README…");

    const dashboardUrl = await capturePage("mitra.html", {
      width: 1060,
      height: 738,
      readyCode: `tab("home");`,
    });
    saveDataUrl("dashboard.png", dashboardUrl);

    const voiceUrl = await capturePage("mitra.html", {
      width: 1060,
      height: 738,
      readyCode: `tab("voice");`,
    });
    saveDataUrl("voice.png", voiceUrl);

    const connectionsUrl = await capturePage("mitra.html", {
      width: 1060,
      height: 738,
      readyCode: `tab("models");`,
    });
    saveDataUrl("connections.png", connectionsUrl);

    const activityUrl = await capturePage("mitra.html", {
      width: 1060,
      height: 738,
      readyCode: `
        const evs = [
          { kind: "wake", text: "Hey Mitra detected · Local offline session" },
          { kind: "work", text: "Running shortcut: Notepad kholo" },
          { kind: "done", text: "Opened Notepad cleanly" },
          { kind: "work", text: "YouTube par Arijit Singh songs search karo" },
          { kind: "done", text: "Done · Clicked Show numbers [4]" }
        ];
        for (const e of evs) paint({ ...current, ...e });
        tab("history");
      `,
    });
    saveDataUrl("activity.png", activityUrl);

    const barWorkRaw = await capturePage("bar.html", {
      width: 340,
      height: 54,
      readyCode: `show("working", "Opening Notepad…");`,
    });

    const barSettingsRaw = await capturePage("bar.html", {
      width: 368,
      height: 460,
      readyCode: `openSettings("main");`,
    });

    const pulseListenRaw = await capturePage("pulse.html", {
      width: 360,
      height: 92,
      hash: encodeURIComponent(
        JSON.stringify({
          kind: "voice",
          text: "Speak Hindi, English, or Hinglish…",
        }),
      ),
    });

    const pulseDoneRaw = await capturePage("pulse.html", {
      width: 360,
      height: 92,
      hash: encodeURIComponent(
        JSON.stringify({
          kind: "done",
          text: "Opened Notepad & searched YouTube",
        }),
      ),
    });

    // Compose clean Linen Glass cards + composite hero.png + promo-preview.png
    const bragPosterPath = path.join(mediaDir, "brag-output", "brag.jpg");
    const bragPosterUrl = fs.existsSync(bragPosterPath)
      ? `data:image/jpeg;base64,${fs.readFileSync(bragPosterPath).toString("base64")}`
      : "";

    const stage = new BrowserWindow({
      width: 1280,
      height: 760,
      show: false,
      webPreferences: { offscreen: true, backgroundThrottling: false },
    });
    const compHtml = path.join(tmpDir, "compose.html");
    fs.writeFileSync(
      compHtml,
      `<!doctype html><meta charset="utf-8"><body style="margin:0"><canvas id="c"></canvas>
<script>
const ASSETS = ${JSON.stringify({
        dashboardUrl,
        barWorkRaw,
        barSettingsRaw,
        pulseListenRaw,
        pulseDoneRaw,
        bragPosterUrl,
      })};
function load(src) {
  return new Promise((res, rej) => {
    if (!src) return res(null);
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}
function linenBg(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#fbf8f3");
  g.addColorStop(0.5, "#f4eee4");
  g.addColorStop(1, "#eae0d0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(92,81,69,0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
  for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }
}
function frameShot(ctx, w, h, pad, img, iw, ih, r = 22) {
  linenBg(ctx, w, h);
  ctx.save();
  ctx.shadowColor = "rgba(45, 35, 24, 0.16)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "rgba(255,253,249,0.72)";
  ctx.beginPath(); ctx.roundRect(pad - 6, pad - 6, iw + 12, ih + 12, r); ctx.fill();
  ctx.restore();
  ctx.drawImage(img, pad, pad, iw, ih);
}
window.renderAll = async () => {
  const [dash, barW, barS, pListen, pDone, bragJpg] = await Promise.all([
    load(ASSETS.dashboardUrl),
    load(ASSETS.barWorkRaw),
    load(ASSETS.barSettingsRaw),
    load(ASSETS.pulseListenRaw),
    load(ASSETS.pulseDoneRaw),
    load(ASSETS.bragPosterUrl),
  ]);
  const c = document.getElementById("c");
  const ctx = c.getContext("2d");
  const out = {};

  // 1. floating-bar.png (460x132)
  c.width = 460; c.height = 132;
  frameShot(ctx, 460, 132, 40, barW, 380, 52, 26);
  out["floating-bar.png"] = c.toDataURL("image/png");

  // 2. bar-settings.png (448x520)
  c.width = 448; c.height = 520;
  frameShot(ctx, 448, 520, 30, barS, 388, 460, 26);
  out["bar-settings.png"] = c.toDataURL("image/png");

  // 3. card-listening.png (440x152)
  c.width = 440; c.height = 152;
  frameShot(ctx, 440, 152, 30, pListen, 380, 92, 24);
  out["card-listening.png"] = c.toDataURL("image/png");

  // 4. card-done.png (440x152)
  c.width = 440; c.height = 152;
  frameShot(ctx, 440, 152, 30, pDone, 380, 92, 24);
  out["card-done.png"] = c.toDataURL("image/png");

  // 5. hero.png (1280x760 composite: Desktop Hub + Dynamic Island + Status HUD cards)
  c.width = 1280; c.height = 760;
  linenBg(ctx, 1280, 760);
  const halo = ctx.createRadialGradient(980, 180, 20, 980, 180, 420);
  halo.addColorStop(0, "rgba(214,148,92,0.22)");
  halo.addColorStop(1, "rgba(214,148,92,0)");
  ctx.fillStyle = halo; ctx.fillRect(0, 0, 1280, 760);

  // Main dashboard card left
  ctx.save();
  ctx.shadowColor = "rgba(45, 35, 24, 0.22)";
  ctx.shadowBlur = 42; ctx.shadowOffsetY = 18;
  ctx.beginPath(); ctx.roundRect(44, 48, 860, 600, 24); ctx.clip();
  ctx.drawImage(dash, 44, 48, 860, 600);
  ctx.restore();
  ctx.strokeStyle = "rgba(58,46,34,0.14)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(44, 48, 860, 600, 24); ctx.stroke();

  // Right column cards: Dynamic Island + Listening + Done cards
  const rx = 928;
  ctx.fillStyle = "#241e18"; ctx.font = "700 18px Segoe UI, sans-serif";
  ctx.fillText("Dynamic Island (Movable)", rx, 118);
  ctx.save();
  ctx.shadowColor = "rgba(45,35,24,0.18)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "rgba(255,253,249,0.78)";
  ctx.beginPath(); ctx.roundRect(rx, 134, 316, 56, 26); ctx.fill();
  ctx.restore();
  ctx.drawImage(barW, rx + 4, 136, 308, 52);

  ctx.fillStyle = "#241e18"; ctx.font = "700 18px Segoe UI, sans-serif";
  ctx.fillText("Status HUD Cards", rx, 268);
  ctx.save();
  ctx.shadowColor = "rgba(45,35,24,0.16)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "rgba(255,253,249,0.90)";
  ctx.beginPath(); ctx.roundRect(rx, 286, 316, 94, 22); ctx.fill();
  ctx.drawImage(pListen, rx + 6, 290, 304, 86);
  ctx.beginPath(); ctx.roundRect(rx, 404, 316, 94, 22); ctx.fill();
  ctx.drawImage(pDone, rx + 6, 408, 304, 86);
  ctx.restore();

  // Bottom bar settings preview chip
  ctx.fillStyle = "#5c5145"; ctx.font = "600 15px Segoe UI, sans-serif";
  ctx.fillText("Ctrl + Space · Offline Whisper · Failsafe Guard", 44, 704);
  ctx.textAlign = "right";
  ctx.fillText("Windows · macOS · Linux", 1236, 704);
  ctx.textAlign = "left";
  out["hero.png"] = c.toDataURL("image/png");

  // 6. promo-preview.png (1200x675 clickable film poster with play overlay)
  if (bragJpg) {
    c.width = 1200; c.height = 675;
    ctx.drawImage(bragJpg, 0, 0, 1200, 675);
    // Clean bottom pill play button
    const label = "▶  Watch Mitra Launch Film (24s · 1080p MP4)";
    ctx.font = "700 20px Segoe UI, sans-serif";
    const tw = ctx.measureText(label).width;
    const pw = tw + 56, ph = 52;
    const px = (1200 - pw) / 2, py = 592;
    ctx.save();
    ctx.shadowColor = "rgba(36, 30, 24, 0.30)";
    ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#241e18";
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, ph / 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,253,249,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#fffdf9"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, 600, py + ph / 2 + 1);
    out["promo-preview.png"] = c.toDataURL("image/png");
  }
  return out;
};
</script></body>`,
    );
    await stage.loadFile(compHtml);
    const out = await stage.webContents.executeJavaScript(
      "window.renderAll()",
      true,
    );
    stage.destroy();

    for (const [name, url] of Object.entries(out)) {
      saveDataUrl(name, url);
      console.log("Saved media/" + name);
    }
  } catch (err) {
    console.error("capture-readme-media failed:", err);
    app.exit(1);
    return;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  app.exit(0);
});
