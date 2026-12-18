const $ = (id) => document.getElementById(id);
const frame = $("previewFrame");
const wrap = $("frameWrap");
const wallpaper = $("wallpaper");

let currentWin = "/app/mitra.html";
let toastTimer;

function toast(msg) {
  $("studioToast").hidden = false;
  $("studioToast").textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("studioToast").hidden = true), 2600);
}

const hexToRgba = (hex, alpha) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

function buildOverrideCss() {
  const canvas = $("cLinen").value;
  const glass = $("cNavy").value;
  const accent = $("cOrange").value;
  const opacity = Number($("rOpacity").value) / 100;
  const blur = $("rBlur").value + "px";
  const radius = $("rRadius").value + "px";
  $("vOpacity").textContent = $("rOpacity").value + "%";
  $("vBlur").textContent = blur;
  $("vRadius").textContent = radius;

  return `
    :root {
      --glass-bg: ${hexToRgba(glass, opacity)};
      --glass-strong: ${hexToRgba(glass, Math.min(0.95, opacity + 0.18))};
      --accent: ${accent};
      --color-primary: ${accent};
      --color-surface-solid: ${canvas};
      --color-surface-top: ${hexToRgba(glass, Math.min(0.95, opacity + 0.16))};
      --color-surface-bottom: ${hexToRgba(canvas, opacity)};
      --radius-card: ${radius};
      --radius-sheet: ${radius};
    }
    .surface, header.topbar, footer.dock, form.spotlight, .action-tile, .wake-callout, .glass-card, .settings-group, .inspector-card, .log-panel, dialog, #card, #bar, #win {
      backdrop-filter: blur(${blur}) saturate(185%) !important;
    }
    header.topbar, footer.dock, .glass-card, .settings-group, .inspector-card, .log-panel, .action-tile, .wake-callout, form.spotlight, dialog {
      border-radius: ${radius} !important;
    }
  `;
}

function pushToFrame() {
  frame.contentWindow?.postMessage(
    { type: "studio:theme", theme: "light" },
    "*",
  );
  frame.contentWindow?.postMessage(
    { type: "studio:tokens", css: buildOverrideCss() },
    "*",
  );
}

frame.addEventListener("load", pushToFrame);

for (const btn of document.querySelectorAll("#windowList button")) {
  btn.onclick = () => {
    for (const b of document.querySelectorAll("#windowList button"))
      b.classList.remove("active");
    btn.classList.add("active");
    currentWin = btn.dataset.win;
    wrap.className = "frame-wrap size-" + btn.dataset.size;
    $("stageTitle").textContent = btn.childNodes[0].textContent.trim();
    $("stagePath").textContent = currentWin;
    $("openDirect").href = currentWin;
    frame.src = currentWin;
  };
}

for (const id of [
  "cLinen",
  "cNavy",
  "cOrange",
  "rOpacity",
  "rBlur",
  "rRadius",
]) {
  $(id).oninput = pushToFrame;
}

$("resetCss").onclick = () => {
  $("cLinen").value = "#f6f2eb";
  $("cNavy").value = "#fffdf9";
  $("cOrange").value = "#6b5b4b";
  $("rOpacity").value = 44;
  $("rBlur").value = 40;
  $("rRadius").value = 22;
  pushToFrame();
  toast("Reset to Linen shade defaults");
};

$("copyCss").onclick = async () => {
  const text = buildOverrideCss().trim();
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied CSS overrides to clipboard");
  } catch {
    toast("Check console for CSS");
    console.log(text);
  }
};

const simPayloads = {
  idle: {
    kind: "sync",
    wake: "off",
    voice: false,
    active: false,
    text: "",
    barUi: { name: "reset" },
    pulse: { kind: "done", text: "Ready" },
  },
  wake: {
    kind: "wake",
    wake: "standby",
    voice: false,
    active: false,
    text: "Say “Hey Mitra” to wake",
    pulse: { kind: "wake", text: "Say “Hey Mitra”" },
  },
  voice: {
    kind: "voice",
    wake: "off",
    voice: true,
    active: true,
    text: "Listening…",
    barUi: { name: "listening" },
    pulse: { kind: "voice", text: "Listening…" },
  },
  working: {
    kind: "step",
    wake: "off",
    voice: false,
    active: true,
    text: "Working on your request…",
    barUi: { name: "status", data: "Working…" },
    pulse: { kind: "step", text: "Working…" },
  },
  reply: {
    kind: "reply",
    wake: "off",
    voice: false,
    active: false,
    text: "Done — opened Notepad and arranged the window.",
    barUi: {
      name: "end",
      data: {
        kind: "reply",
        text: "**Done.** Opened Notepad and focused the editor.",
      },
    },
    pulse: { kind: "reply", text: "Opened Notepad" },
  },
  error: {
    kind: "error",
    wake: "off",
    voice: false,
    active: false,
    text: "Microphone permission unavailable in preview.",
    barUi: {
      name: "end",
      data: {
        kind: "notice",
        notice: {
          title: "Check settings",
          text: "Microphone unavailable in preview.",
          right: { label: "OK", act: "dismiss" },
        },
      },
    },
    pulse: { kind: "error", text: "Something went wrong" },
  },
};

for (const btn of document.querySelectorAll("#simStates button")) {
  btn.onclick = () => {
    frame.contentWindow?.postMessage(
      { type: "studio:simulate", state: simPayloads[btn.dataset.sim] },
      "*",
    );
  };
}

$("simProvider").onchange = () => {
  const provider = $("simProvider").value;
  const models = {
    local: "",
    gemini: "gemini-4-live",
    api: "gpt-realtime-2.1",
    custom: "qwen3-vl",
  };
  frame.contentWindow?.postMessage(
    { type: "studio:simulate", state: { provider, model: models[provider] } },
    "*",
  );
};

$("simHands").onchange = () => {
  frame.contentWindow?.postMessage(
    {
      type: "studio:simulate",
      state: { review: $("simHands").checked ? "never" : "matters" },
    },
    "*",
  );
};

$("reloadFrame").onclick = () => {
  frame.contentWindow?.location.reload();
};

$("quickCmd").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("quickInput").value.trim();
  if (!text) return;
  const res = await fetch("/api/command", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  }).then((r) => r.json());
  frame.contentWindow?.postMessage(
    {
      type: "studio:simulate",
      state: {
        kind: res.kind,
        text: res.text,
        barUi: {
          name: "end",
          data: {
            kind: res.kind === "error" ? "missed" : res.kind,
            text: res.text,
          },
        },
        pulse: { kind: res.kind, text: res.text },
      },
    },
    "*",
  );
  toast(res.text);
};

window.addEventListener("message", (ev) => {
  const msg = ev.data || {};
  if (msg.type === "mitra:panel") {
    const map = {
      bar: "/app/bar.html",
      key: "/app/setup.html",
      server: "/app/setup.html",
      ask: "/app/controls/review.html",
    };
    if (map[msg.op])
      document.querySelector(`[data-win="${map[msg.op]}"]`)?.click();
  }
  if (msg.type === "mitra:menuChoice")
    toast("Tray menu chose: " + (msg.id || "dismissed"));
});

const es = new EventSource("/__events");
es.onopen = () => ($("watchStatus").textContent = "Live watch: connected");
es.onerror = () => ($("watchStatus").textContent = "Live watch: reconnecting…");
es.onmessage = (ev) => {
  const data = JSON.parse(ev.data || "{}");
  if (data.dir === "web") {
    location.reload();
    return;
  }
  $("watchStatus").textContent = "Reloaded: " + (data.file || "change");
  frame.contentWindow?.location.reload();
};
