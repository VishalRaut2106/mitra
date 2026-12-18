// Local live-reload preview server for developing Mitra's UI and command flow
// in any browser without rebuilding Electron. Run: npm run web
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4173);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const clients = new Set();
let watchTimer;
for (const dir of ["app", "web", "assets"]) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) continue;
  fs.watch(full, { recursive: true }, (_, file) => {
    clearTimeout(watchTimer);
    watchTimer = setTimeout(() => {
      const payload = `data: ${JSON.stringify({ file: file || dir, dir })}\n\n`;
      for (const res of clients) res.write(payload);
    }, 80);
  });
}

function runCommand(text) {
  const clean = String(text || "").trim();
  if (!clean) return { kind: "error", text: "Enter a command." };
  try {
    const { translateCommand, search } = require("../app/mitra-commands");
    const { local } = require("../app/commands");
    const { isWorkflow } = require("../app/workflows");
    if (/^(stop|ruko|रुको)$/i.test(clean)) {
      return { kind: "stop", text: "Session stopped" };
    }
    const webDest = search(clean);
    if (webDest === "query") {
      return {
        kind: "error",
        text: "Enter your search after the site name, then press Send.",
      };
    }
    if (webDest) {
      return {
        kind: "done",
        text: "Opened in Chrome: " + webDest,
        dest: webDest,
      };
    }
    if (isWorkflow(clean)) {
      return { kind: "done", text: "Matched saved workflow command." };
    }
    const translated = translateCommand(clean);
    const step = local(clean, "auto");
    if (step) {
      return {
        kind: "done",
        text: `Local action (${step.action}): ${step.text || translated}`,
        step,
      };
    }
    return {
      kind: "reply",
      text: `Preview mode received "${clean}". Connect an AI provider in the desktop app to execute screen-aware tasks.`,
    };
  } catch (e) {
    return { kind: "error", text: e.message };
  }
}

const bridgeScript = `(() => {
  const listeners = {
    pilotWatch: [],
    pilotTranscript: [],
    skyUi: [],
    setupOn: [],
    menuItems: [],
    pulse: [],
    chime: [],
  };
  const state = {
    version: "${require("../package.json").version}",
    theme: "light",
    provider: "local",
    model: "",
    configured: false,
    direct: false,
    active: false,
    voice: false,
    review: "matters",
    shortcut: "Ctrl + Space",
    wake: "off",
    sound: true,
    windows: true,
    lab: false,
  };
  const prefs = {
    platform: "win32",
    locale: "en",
    configured: false,
    provider: "local",
    model: "",
    voice: true,
    review: "matters",
    shortcut: "Control+Space",
    customBaseUrl: "",
    credentials: {},
    permissions: { input: "granted", screen: "granted", mic: "granted" },
    languages: [
      { id: "auto", label: "Automatic" },
      { id: "en", label: "English", native: "English" },
      { id: "hi", label: "Hindi", native: "हिन्दी" },
    ],
    speechLanguage: "auto",
    startAtLogin: { available: true, enabled: false },
    dailyUpdates: false,
    presence: "both",
    wayland: false,
  };

  const emitPilot = (kind, text = "") => {
    const payload = { kind, text, ...state };
    listeners.pilotWatch.forEach((fn) => fn(payload));
  };

  function applyWebTheme() {
    let tag = document.getElementById("__web_theme");
    if (!tag) {
      tag = document.createElement("style");
      tag.id = "__web_theme";
      document.head.append(tag);
    }
    tag.textContent = \`
        :root {
          color-scheme: light !important;
          --glass-bg: rgba(255, 253, 249, 0.44) !important;
          --glass-strong: rgba(255, 253, 249, 0.68) !important;
          --glass-well: rgba(226, 217, 203, 0.52) !important;
          --glass-line: rgba(255, 255, 255, 0.9) !important;
          --glass-border: rgba(58, 46, 34, 0.12) !important;
          --glass-border-strong: rgba(58, 46, 34, 0.22) !important;
          --ink: #241e18 !important;
          --muted: #5c5145 !important;
          --accent: #6b5b4b !important;
          --accent-hover: #57493c !important;
          --accent-soft: rgba(107, 91, 75, 0.14) !important;
          --accent-line: rgba(107, 91, 75, 0.36) !important;
          --good: #2c7a5b !important;
          --stop: #b9382c !important;
          --shadow: rgba(45, 35, 24, 0.14) !important;
          --bg: radial-gradient(840px 520px at 14% 8%, #fffdf9, transparent 62%), radial-gradient(680px 500px at 88% 12%, rgba(221, 210, 194, 0.72), transparent 60%), radial-gradient(720px 520px at 78% 92%, rgba(212, 199, 180, 0.62), transparent 60%), radial-gradient(600px 420px at 18% 88%, rgba(235, 226, 213, 0.75), transparent 60%), #f6f2eb !important;
          --color-surface-solid: #f6f2eb !important;
          --color-surface-top: rgba(255, 253, 249, 0.56) !important;
          --color-surface-bottom: rgba(240, 232, 220, 0.42) !important;
          --color-text: #241e18 !important;
          --color-text-2: #5c5145 !important;
          --color-text-3: #7c7062 !important;
          --color-well: rgba(226, 217, 203, 0.5) !important;
          --color-fill: rgba(58, 46, 34, 0.06) !important;
          --color-fill-hover: rgba(58, 46, 34, 0.11) !important;
          --color-line: rgba(255, 255, 255, 0.88) !important;
          --color-line-strong: rgba(58, 46, 34, 0.13) !important;
          --color-primary: #6b5b4b !important;
          --color-accent: rgba(226, 217, 203, 0.72) !important;
          --color-key-face: rgba(255, 253, 249, 0.82) !important;
          --color-key-side: rgba(186, 174, 158, 0.65) !important;
        }
        #card {
          --surface: linear-gradient(155deg, rgba(255, 253, 249, 0.56), rgba(240, 232, 220, 0.42));
          --ink: #241e18;
          --muted: #5c5145;
          --line: rgba(58, 46, 34, 0.13);
          --specular: rgba(255, 255, 255, 0.9);
          --key: rgba(226, 217, 203, 0.55);
        }
      \`;
  }

  window.pilot = {
    transcript: (fn) => listeners.pilotTranscript.push(fn),
    watch: (fn) => listeners.pilotWatch.push(fn),
    send: async (op, data) => {
      if (op === "state") return { ...state };
      if (op === "theme") {
        state.theme = "light";
        applyWebTheme("light");
        return { ...state };
      }
      if (op === "sound") {
        state.sound = !!data;
        return { ...state };
      }
      if (op === "speak") {
        emitPilot("note", data ? "Spoken replies enabled for text tasks" : "Replies muted");
        return { ...state };
      }
      if (op === "stop") {
        state.wake = "off";
        state.active = false;
        state.voice = false;
        emitPilot("stop", "Session stopped");
        return { ...state };
      }
      if (op === "wake") {
        state.wake = data === "live" ? "armed" : "standby";
        emitPilot("wake", data === "live" ? "Say Hey Mitra to start AI voice" : "Say Hey Mitra to wake");
        return { ...state };
      }
      if (op === "voice" || op === "dictate") {
        state.voice = true;
        emitPilot("voice", "Listening (preview simulation)");
        setTimeout(() => {
          state.voice = false;
          emitPilot("done", "Preview listening ended");
        }, 2200);
        return { ...state };
      }
      if (op === "send") {
        const res = await fetch("/api/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: data }),
        }).then((r) => r.json());
        emitPilot(res.kind || "done", res.text || "Done");
        return { ...state };
      }
      if (["bar", "main", "ai", "key", "server", "ask", "voice-settings"].includes(op)) {
        window.parent?.postMessage({ type: "mitra:panel", op }, "*");
        emitPilot("note", "Preview: switched to " + op);
        return { ...state };
      }
      return { ...state };
    },
  };

  window.sky = {
    on: (a, b) => {
      if (typeof a === "function") listeners.setupOn.push(a);
      else if (a === "ui") listeners.skyUi.push(b);
    },
    send: async (name, ...args) => {
      if (name === "command") {
        listeners.skyUi.forEach((fn) => fn("status", "Working…"));
        const res = await fetch("/api/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: args[0] }),
        }).then((r) => r.json());
        listeners.skyUi.forEach((fn) => fn("end", { kind: res.kind === "error" ? "notice" : res.kind, text: res.text, notice: res.kind === "error" ? { title: "Command", text: res.text, right: { label: "OK", act: "dismiss" } } : undefined }));
      }
      if (name === "stop") {
        listeners.skyUi.forEach((fn) => fn("reset"));
      }
      if (name === "next" && args[0] === "carry") {
        listeners.skyUi.forEach((fn) => fn("end", { kind: "done", text: "Continued" }));
      }
    },
    invoke: async (name, ...args) => {
      if (name === "settings") return { ...prefs };
      if (name === "set") {
        prefs[args[0]] = args[1];
        return { ...prefs };
      }
      if (name === "voice") return { rate: 24000, capture: false };
      if (name === "models") return [];
      if (name === "connect") {
        Object.assign(prefs, { configured: true, provider: args[0]?.connection || "openai", model: args[0]?.model || "gpt-6.1-terra" });
        return { ...prefs };
      }
      if (name === "setup") return args[0] === "begin" ? "welcome" : null;
      return { ...prefs };
    },
  };

  window.menuBridge = {
    items: (fn) => {
      listeners.menuItems.push(fn);
      setTimeout(() => fn({
        platform: prefs.platform,
        state: "Ready · Preview",
        kind: "",
        items: [
          { id: "show", label: "Ask Mitra", hint: "Ctrl+Space" },
          { id: "listen", label: "Start listening" },
          { line: true },
          { id: "settings", label: "Settings…" },
          { id: "updates", label: "Check for updates" },
          { line: true },
          { id: "quit", label: "Quit Mitra" },
        ],
      }), 20);
    },
    size: () => {},
    choose: (id) => window.parent?.postMessage({ type: "mitra:menuChoice", id }, "*"),
  };

  window.readPulse = (fn) => {
    listeners.pulse.push(fn);
    setTimeout(() => fn({ kind: "wake", text: "Say “Hey Mitra” or type a command" }), 30);
  };
  window.readChime = (fn) => listeners.chime.push(fn);

  // If this is review.html, populate sample approval card
  window.addEventListener("DOMContentLoaded", () => {
    if (location.pathname.endsWith("/review.html")) {
      const get = (id) => document.getElementById(id);
      if (get("waiting")) get("waiting").textContent = "Waiting for you";
      if (get("title")) get("title").textContent = "Click “Send” in Mail";
      if (get("details")) get("details").textContent = "Message: “Hi team, the build is ready for review.”";
      if (get("cancel")) get("cancel").textContent = "Cancel";
      if (get("allow")) { get("allow").textContent = "Allow"; get("allow").disabled = false; }
      if (get("how")) get("how").textContent = "Ctrl + Shift + Enter";
      const pic = get("picture"), img = get("preview"), ring = get("ring");
      if (pic && img && ring) {
        const c = document.createElement("canvas");
        c.width = 320; c.height = 104;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#ebe5da"; ctx.fillRect(0, 0, 320, 104);
        ctx.fillStyle = "#fcfbf8"; ctx.fillRect(16, 16, 288, 72);
        ctx.fillStyle = "#16233b"; ctx.font = "600 13px sans-serif"; ctx.fillText("Compose Message", 28, 42);
        ctx.fillStyle = "#c84619"; ctx.fillRect(224, 54, 66, 24);
        ctx.fillStyle = "#ffffff"; ctx.font = "600 12px sans-serif"; ctx.fillText("Send", 242, 70);
        img.src = c.toDataURL();
        pic.hidden = false;
        ring.style.left = "257px"; ring.style.top = "66px"; ring.style.width = "76px"; ring.style.height = "34px";
        ring.hidden = false;
      }
    }
  });

  // Listen to Studio parent messages (live CSS token overrides, simulated states, theme)
  window.addEventListener("message", (ev) => {
    const msg = ev.data || {};
    if (msg.type === "studio:theme") {
      state.theme = msg.theme;
      applyWebTheme(msg.theme);
      emitPilot("sync");
    }
    if (msg.type === "studio:tokens") {
      let tag = document.getElementById("__web_tokens");
      if (!tag) {
        tag = document.createElement("style");
        tag.id = "__web_tokens";
        document.head.append(tag);
      }
      tag.textContent = msg.css || "";
    }
    if (msg.type === "studio:simulate") {
      const s = msg.state || {};
      if ("provider" in s) Object.assign(state, { provider: s.provider, configured: s.provider !== "local", direct: ["gemini", "api", "routerlive"].includes(s.provider), model: s.model || "" });
      if ("review" in s) state.review = s.review;
      if ("wake" in s) state.wake = s.wake;
      if ("voice" in s) state.voice = s.voice;
      if ("active" in s) state.active = s.active;
      emitPilot(s.kind || "sync", s.text || "");
      listeners.pulse.forEach((fn) => fn(s.pulse || { kind: s.kind || "wake", text: s.text || "Preview updated" }));
      if (s.barUi) listeners.skyUi.forEach((fn) => fn(s.barUi.name, s.barUi.data));
      if (s.menu) listeners.menuItems.forEach((fn) => fn(s.menu));
    }
  });
})();`;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  if (req.method === "GET" && url.pathname === "/__events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write("retry: 1000\n\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  if (req.method === "GET" && url.pathname === "/__bridge.js") {
    res.writeHead(200, { "Content-Type": mime[".js"] });
    return res.end(bridgeScript);
  }
  if (req.method === "POST" && url.pathname === "/api/command") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const { text } = JSON.parse(body || "{}");
        res.writeHead(200, { "Content-Type": mime[".json"] });
        res.end(JSON.stringify(runCommand(text)));
      } catch (e) {
        res.writeHead(400, { "Content-Type": mime[".json"] });
        res.end(JSON.stringify({ kind: "error", text: e.message }));
      }
    });
    return;
  }

  let rel = url.pathname === "/" ? "/web/index.html" : url.pathname;
  if (
    !rel.startsWith("/app/") &&
    !rel.startsWith("/assets/") &&
    !rel.startsWith("/web/")
  ) {
    rel = "/web" + rel;
  }
  const target = path.normalize(path.join(root, rel));
  if (
    !target.startsWith(root) ||
    !fs.existsSync(target) ||
    fs.statSync(target).isDirectory()
  ) {
    res.writeHead(404);
    return res.end("Not found");
  }
  const ext = path.extname(target);
  res.writeHead(200, {
    "Content-Type": mime[ext] || "application/octet-stream",
  });
  if (ext === ".html" && target.startsWith(path.join(root, "app"))) {
    let html = fs.readFileSync(target, "utf8");
    // Relax CSP in memory only for local browser preview so /__bridge.js & live token overrides run
    html = html.replace(
      /<meta[^>]+Content-Security-Policy[^>]*>/i,
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self' 'unsafe-inline' data: blob:; media-src 'self' blob:; img-src 'self' data: blob:\" />",
    );
    html = html.replace(
      "</head>",
      '<script src="/__bridge.js"></script>\n</head>',
    );
    return res.end(html);
  }
  fs.createReadStream(target).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Mitra Web Studio running at http://127.0.0.1:${port}`);
  console.log("Edit files in app/ and refresh — no Electron rebuild needed.");
});
