const $ = (id) => document.getElementById(id),
  all = (q) => document.querySelectorAll(q);
const icons = {
  home: "M3 10 12 3 21 10V21H15V14H9V21H3Z",
  mic: "M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0M12 17v4",
  link: "M9 14l6-6M7 10l-2 2a5 5 0 0 0 7 7l2-2M10 7l2-2a5 5 0 0 1 7 7l-2 2",
  clock: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l4 2",
  float: "M2 5h20v14H2ZM11 11h8v5h-8Z",
  settings:
    "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  arrow: "M12 20V4M5 11l7-7 7 7",
  command:
    "M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z",
  terminal: "M4 17l6-6-6-6M12 19h8",
  hash: "M4 9h16M4 15h16M10 3 8 21M16 3l-2 18",
  play: "M6 4l14 8-14 8z",
  key: "M7.5 15.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM11 11l9-9M16 6l3 3",
  server:
    "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 10a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM7 7h.01M7 17h.01",
  volume: "M11 5 6 9H2v6h4l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
};
function iconSvg(name) {
  return (
    '<svg viewBox="0 0 24 24"><path d="' +
    (icons[name] || icons.terminal) +
    '"/></svg>'
  );
}
for (const i of all("[data-icon]")) i.innerHTML = iconSvg(i.dataset.icon);
for (let i = 0; i < 5; i++) $("wave").append(document.createElement("b"));
let modeChosen = false;
let current = {},
  toastTimer,
  lab = false,
  dictating = false,
  announcedUpdateVersion = "";
function tab(id) {
  for (const s of all("section")) s.hidden = s.id !== id;
  for (const b of all("nav button"))
    b.classList.toggle("selected", b.dataset.tab === id);
  if (id === "models") action("ollama-status");
}
function toast(msg) {
  $("toast").hidden = false;
  $("toast").textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4500);
}
function mode() {
  const live = $("mode").value === "live";
  $("modeInfo").textContent = live
    ? "Say “Hey Mitra” alone. After Listening appears, give instructions using your connected AI (direct live voice, or local Whisper speech-to-text for local/vision models)."
    : "Only the listed commands run. No cloud audio. After 30 seconds of silence, say Hey Mitra again.";
}
function paint(d) {
  current = d;
  document.body.classList.toggle("title-overlay", !!d.titleOverlay);
  const names = {
    gemini: "Gemini Live",
    api: "OpenAI Realtime",
    openai: "OpenAI",
    chatgpt: "ChatGPT via Codex",
    google: "Google Gemini",
    routerlive: "Gemini via OpenRouter",
    ollama: "Ollama (Local)",
    here: "On this device",
    studio: "MonstarX Studio",
    custom: "Custom endpoint",
    local: "Local commands",
  };
  $("model").textContent = $("provider").textContent =
    names[d.provider] || d.provider;
  $("detail").textContent = d.configured
    ? (d.model || "Default model") +
      " · " +
      (d.direct
        ? "Direct voice available"
        : "Text and screenshots · Local dictation")
    : "No API key required for built-in commands.";
  $("hotkey").textContent = d.shortcut || "Use the sidebar";
  $("review").textContent =
    "Approvals: " +
    ({
      all: "Clicks & keys",
      clicks: "Clicks",
      never: "Off · hands-free",
      matters: "Sensitive actions",
    }[d.review] || "Settings");
  $("hands").hidden = d.review !== "never";
  if (d.ollama && $("ollamaStatus")) renderOllama(d.ollama);
  renderFallback(d);
  // Hey Mitra and local dictation use Windows speech; the Freefall test needs
  // the developer's Python environment.
  for (const el of all("[data-windows]")) el.hidden = d.windows === false;
  $("demo").hidden = !d.lab;
  if (typeof d.sound === "boolean") $("sound").checked = d.sound;
  const upd = d.update;
  const ver = d.version || "0.5.0";
  const badge = $("versionBadge");
  const banner = $("updateBanner");
  const bannerText = $("updateBannerText");
  const bannerBtn = $("updateBannerBtn");
  if (badge) {
    const busyUpd = !!upd?.progress;
    const hasUpdate = Boolean(upd && upd.version);
    badge.classList.toggle("has-update", hasUpdate || busyUpd);
    badge.disabled = busyUpd;
    badge.textContent = busyUpd
      ? typeof upd.percent === "number"
        ? "Update · " + upd.percent + "%"
        : "Updating…"
      : hasUpdate
        ? "Update · v" + upd.version
        : "v" + ver;
    badge.title = hasUpdate
      ? "Update available: v" + upd.version + " — Click to update Mitra"
      : "Mitra v" + ver + " · Click to check for updates";
    badge.onclick = () => action(hasUpdate ? "update" : "check-updates");
    if (banner && bannerText && bannerBtn) {
      banner.hidden = !(hasUpdate || busyUpd);
      if (busyUpd) {
        bannerText.textContent =
          (upd.progress || "Downloading update…") +
          (typeof upd.percent === "number" ? " (" + upd.percent + "%)" : "");
        bannerBtn.disabled = true;
        bannerBtn.textContent = "Downloading…";
      } else if (hasUpdate) {
        bannerText.textContent = upd.ready
          ? "Mitra v" + upd.version + " is ready — click to restart and install."
          : "Mitra v" + upd.version + " is available (you are on v" + ver + ").";
        bannerBtn.disabled = false;
        bannerBtn.textContent = upd.ready ? "Restart & Update" : "Update now";
        bannerBtn.onclick = () => action("update");
      }
    }
    if (hasUpdate && upd.version !== announcedUpdateVersion) {
      announcedUpdateVersion = upd.version;
      toast("Mitra v" + upd.version + " is available — click Update");
    } else if (!hasUpdate) {
      announcedUpdateVersion = "";
    }
  }
  // With an AI provider configured, Hey Mitra should start AI voice by default.
  if (
    !modeChosen &&
    (d.direct || d.configured) &&
    $("mode").value !== "live" &&
    d.wake === "off"
  ) {
    $("mode").value = "live";
    mode();
  }
  for (const b of all("[data-theme]"))
    b.classList.toggle("selected", d.theme === b.dataset.theme);
  if (d.kind === "lab") lab = true;
  if (d.kind === "dictating") dictating = true;
  if (["stop", "error", "done", "dictated"].includes(d.kind)) {
    lab = false;
    dictating = false;
  }
  const wake = d.wake !== "off",
    listening = d.voice || dictating || d.wake === "awake";
  $("privacy").textContent = listening
    ? "Mic on · Listening"
    : wake
      ? "Mic on · Hey Mitra"
      : "Mic off";
  $("privacy").classList.toggle("on", wake || listening);
  $("state").textContent = lab
    ? "Testing Freefall"
    : listening
      ? "Listening…"
      : d.active
        ? "Working…"
        : wake
          ? "Say “Hey Mitra”"
          : "What can I do for you?";
  $("hint").textContent = lab
    ? "Scripted offline session"
    : d.voice
      ? "Voice and screen sharing active"
      : dictating
        ? "Speak one English command."
        : d.wake === "awake"
          ? "Try “open calculator” or “scroll down”."
          : wake
            ? d.wake === "armed"
              ? "Wake to start AI voice and screen sharing."
              : "Follow up within 30 seconds without repeating Hey Mitra."
            : "Type a command or use the microphone.";
  $("wave").classList.toggle("active", !!(listening || d.active || lab));
  $("mic").title = d.direct
    ? "Start AI voice and share screen"
    : d.configured
      ? "Listen with local speech recognition (Whisper + AI)"
      : "Dictate one English command";
  for (const b of all("[data-start]"))
    b.textContent = wake ? "Turn off Hey Mitra" : "Enable “Hey Mitra”";
  $("mode").disabled = wake;
  if (d.kind === "dictating" && d.text.startsWith("Say your"))
    $("hint").textContent = d.text;
  if (d.text) {
    const row = document.createElement("div"),
      time = document.createElement("time");
    row.textContent = d.text;
    row.className = d.kind;
    time.textContent = new Date().toLocaleTimeString("en-GB");
    row.append(time);
    $("feed").prepend(row);
    if ($("feed").children.length > 60) $("feed").lastChild.remove();
    $("latest").textContent = d.text + "  ›";
    if (
      d.kind === "error" ||
      d.kind === "notice" ||
      d.text.startsWith("Try open")
    )
      toast(d.text);
  }
}
async function action(op, data) {
  try {
    const d = await pilot.send(op, data);
    if (typeof d === "string") {
      toast(d);
      return false;
    }
    if (d) paint(d);
    return true;
  } catch {
    toast("Could not complete that action. Check Settings.");
    return false;
  }
}
pilot.watch(paint);
pilot.transcript((s) => {
  tab("home");
  $("prompt").value = s;
  $("prompt").focus();
});
for (const b of all("[data-tab]")) b.onclick = () => tab(b.dataset.tab);
for (const b of all("[data-op]")) b.onclick = () => action(b.dataset.op);
for (const b of all("[data-theme]"))
  b.onclick = () => action("theme", b.dataset.theme);
const taskKey = "mitra.quickTasks.v1";
const defaultTasks = [
  {
    label: "Open Notepad",
    command: "Notepad kholo",
    icon: "terminal",
    autoRun: false,
  },
  {
    label: "Show numbers",
    command: "show numbers",
    icon: "hash",
    autoRun: false,
  },
  {
    label: "Search YouTube",
    command: "YouTube par AI tutorials search karo",
    icon: "play",
    autoRun: false,
  },
];
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(taskKey) || "null");
    if (Array.isArray(saved) && saved.length === defaultTasks.length) {
      return saved.map((t, idx) => ({
        label: String(t?.label || defaultTasks[idx].label).trim(),
        command: String(t?.command || defaultTasks[idx].command).trim(),
        icon: icons[t?.icon] ? t.icon : defaultTasks[idx].icon,
        autoRun: Boolean(t?.autoRun),
      }));
    }
  } catch {}
  return defaultTasks.map((t) => ({ ...t }));
}
let quickTasks = loadTasks();
function renderTasks() {
  for (const b of all("[data-slot]")) {
    const idx = Number(b.dataset.slot);
    const task = quickTasks[idx];
    if (!task) continue;
    b.dataset.text = task.command;
    b.title = task.autoRun ? "Click to run: " + task.command : task.command;
    const iconBox = b.querySelector(".tile-icon");
    if (iconBox) iconBox.innerHTML = iconSvg(task.icon);
    const titleEl = b.querySelector(".tile-copy b");
    const cmdEl = b.querySelector(".tile-copy small");
    if (titleEl) titleEl.textContent = task.label;
    if (cmdEl) cmdEl.textContent = task.command;
  }
}
renderTasks();
for (const b of all("[data-slot]")) {
  b.onclick = async () => {
    const task = quickTasks[Number(b.dataset.slot)];
    if (!task) return;
    if (task.autoRun) {
      await action("send", task.command);
    } else {
      $("prompt").value = task.command;
      $("prompt").focus();
    }
  };
}
const dialog = $("consentDialog");
const taskDialog = $("taskDialog");
let editingSlot = 0;
let selectedTaskIcon = "terminal";
function setTaskIcon(name) {
  selectedTaskIcon = icons[name] ? name : "terminal";
  for (const btn of all("[data-icon-opt]"))
    btn.classList.toggle("selected", btn.dataset.iconOpt === selectedTaskIcon);
}
for (const btn of all("[data-icon-opt]"))
  btn.onclick = () => setTaskIcon(btn.dataset.iconOpt);
for (const b of all("[data-edit-slot]")) {
  b.onclick = (e) => {
    e.stopPropagation();
    editingSlot = Number(b.dataset.editSlot);
    const task = quickTasks[editingSlot] || defaultTasks[editingSlot];
    $("taskLabel").value = task.label;
    $("taskCommand").value = task.command;
    setTaskIcon(task.icon);
    $("taskAutoRun").checked = task.autoRun;
    taskDialog.showModal();
    $("taskCommand").focus();
  };
}
$("taskCancel").onclick = () => taskDialog.close();
$("taskReset").onclick = () => {
  quickTasks = defaultTasks.map((t) => ({ ...t }));
  try {
    localStorage.removeItem(taskKey);
  } catch {}
  renderTasks();
  taskDialog.close();
  toast("Fast tasks reset to defaults");
};
$("taskForm").onsubmit = (e) => {
  e.preventDefault();
  const label = $("taskLabel").value.trim();
  const command = $("taskCommand").value.trim();
  if (!label || !command) return;
  quickTasks[editingSlot] = {
    label,
    command,
    icon: selectedTaskIcon,
    autoRun: $("taskAutoRun").checked,
  };
  try {
    localStorage.setItem(taskKey, JSON.stringify(quickTasks));
  } catch {}
  renderTasks();
  taskDialog.close();
  toast("Saved fast task: " + label);
};
for (const b of all("[data-start]"))
  b.onclick = () => {
    if (current.wake !== "off") return action("stop");
    if ($("mode").value === "live" && !current.configured) {
      toast("Connect an AI model in Connect first.");
      tab("models");
      return;
    }
    $("consent").textContent =
      $("mode").value === "live"
        ? current.direct
          ? "Windows listens locally. Saying Hey Mitra starts sharing microphone audio and the primary display with your AI provider. Usage may cost money."
          : "Windows listens locally. Saying Hey Mitra starts local Whisper voice recognition and sends your command + screen to your connected AI model."
        : "Your mic stays on locally until Stop. After “Hey Mitra”, recognized app and navigation commands run automatically. Nearby voices can trigger actions. Say “go to sleep” for standby.";
    dialog.showModal();
  };
$("cancel").onclick = () => dialog.close();
$("allow").onclick = () => {
  dialog.close();
  tab("home");
  action("wake", $("mode").value);
};
$("mode").onchange = () => {
  modeChosen = true;
  mode();
};
$("sound").onchange = () => action("sound", $("sound").checked);
mode();
$("speak").onchange = () => action("speak", $("speak").checked);
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText("http://127.0.0.1:11434/v1");
    toast("Copied http://127.0.0.1:11434/v1");
  } catch {
    toast("http://127.0.0.1:11434/v1");
  }
};
let lastOllama = null;
function renderFallback(d) {
  const select = $("fallbackSelect");
  const status = $("fallbackStatus");
  if (!select || !status) return;
  const opts = Array.isArray(d.fallbackOptions) ? d.fallbackOptions : [];
  const activeId = d.fallbackProvider || "";
  const activeOpt = opts.find((o) => o.provider === activeId);
  select.replaceChildren(
    new Option("Off (Do not switch)", ""),
    ...opts.map((o) => {
      const sourceText =
        o.source === "key"
          ? "saved key"
          : o.source === "env"
            ? "env key"
            : o.source === "local"
              ? "local"
              : "saved";
      return new Option(
        `${o.label} · ${o.modelLabel || o.model} (${sourceText})`,
        o.provider,
      );
    }),
  );
  if (activeId && !opts.some((o) => o.provider === activeId)) {
    select.append(new Option(`${activeId} (missing key)`, activeId));
  }
  select.value = activeId;
  status.className = "pill-tag" + (activeId ? " ok" : "");
  status.textContent = activeId
    ? activeOpt
      ? `${activeOpt.label} · ${activeOpt.modelLabel || activeOpt.model}`
      : activeId
    : "Off";
}
if ($("fallbackSelect")) {
  $("fallbackSelect").onchange = () => {
    const provider = $("fallbackSelect").value;
    action("set-fallback", { provider });
  };
}
function selectedOllamaModel() {
  const picker = $("ollamaPicker");
  const select = $("ollamaModelSelect");
  const pullRow = $("ollamaPullRow");
  const input = $("ollamaModelInput");
  if (picker && !picker.hidden && select?.value) return select.value;
  if (pullRow && !pullRow.hidden && input?.value.trim()) return input.value.trim();
  return lastOllama?.model || lastOllama?.suggestedModel || "qwen3-vl:2b-instruct";
}
function renderOllama(o) {
  lastOllama = o;
  const status = $("ollamaStatus");
  const hint = $("ollamaHint");
  const btn = $("startOllama");
  const picker = $("ollamaPicker");
  const select = $("ollamaModelSelect");
  const pullRow = $("ollamaPullRow");
  if (!status || !hint || !btn) return;
  const vision = Array.isArray(o.visionModels) ? o.visionModels : [];
  status.className = "pill-tag" + (o.running && vision.length ? " ok" : " warn");
  if (picker && select) {
    if (o.running && vision.length) {
      const prev = select.value;
      select.replaceChildren(
        ...vision.map((id) => {
          const opt = document.createElement("option");
          opt.value = id;
          opt.textContent = id;
          return opt;
        }),
      );
      const preferred =
        (prev && vision.includes(prev) && prev) ||
        (current.provider === "ollama" &&
          vision.includes(current.model) &&
          current.model) ||
        o.model ||
        vision[0];
      select.value = preferred;
      picker.hidden = false;
    } else {
      picker.hidden = true;
    }
  }
  if (pullRow) pullRow.hidden = !(o.running && !vision.length);
  if (!o.running) {
    status.textContent = o.installed === false ? "Ollama not installed" : "Stopped";
    hint.textContent =
      o.installed === false
        ? "Install Ollama first (winget install Ollama.Ollama or ollama.com), then click Start Ollama & Connect."
        : "Ollama is stopped. Click Start Ollama & Connect so Mitra starts `ollama serve` and detects your local models.";
    btn.textContent = "Start Ollama & Connect";
    btn.disabled = false;
  } else if (!vision.length) {
    status.textContent = o.models?.length
      ? "Running · No vision model"
      : "Running · No models";
    hint.textContent = o.models?.length
      ? "Found " +
        o.models.length +
        " Ollama model(s), but none support vision. Enter a vision model tag below to pull and connect:"
      : "Ollama server is running, with no models installed yet. Enter a vision model tag below to download and connect:";
    btn.textContent = "Download Model & Connect";
    btn.disabled = false;
  } else {
    const active = select?.value || o.model || vision[0];
    const isConnected = current.provider === "ollama" && current.model === active;
    status.textContent =
      "Running · " +
      vision.length +
      " vision model" +
      (vision.length === 1 ? "" : "s");
    hint.textContent = isConnected
      ? "Ollama is running and connected with " + active + "."
      : "Ollama is running. Select any installed vision model below and click to connect.";
    btn.textContent = isConnected ? "Connected (" + active + ")" : "Connect " + active;
    btn.disabled = false;
  }
}
if ($("ollamaModelSelect")) {
  $("ollamaModelSelect").onchange = () => {
    if (lastOllama) renderOllama(lastOllama);
  };
}
if ($("startOllama")) {
  $("startOllama").onclick = async () => {
    const btn = $("startOllama");
    const chosen = selectedOllamaModel();
    const needPull = !!(lastOllama?.running && !(lastOllama.visionModels || []).length);
    btn.disabled = true;
    btn.textContent = needPull
      ? "Downloading " + chosen + " (first time only)…"
      : "Starting Ollama…";
    await action("start-ollama", { model: chosen, pull: needPull, connect: true });
    if (lastOllama?.running && (lastOllama.visionModels || []).length) {
      toast("Ollama ready & connected: " + (lastOllama.model || current.model));
    } else if (lastOllama?.error) {
      toast(lastOllama.error);
    }
    btn.disabled = false;
  };
}
if ($("copyOllamaCmds")) {
  $("copyOllamaCmds").onclick = async () => {
    const model = selectedOllamaModel();
    const cmds = "ollama serve\nollama pull " + model;
    try {
      await navigator.clipboard.writeText(cmds);
      toast("Copied Ollama setup commands");
    } catch {
      toast(cmds);
    }
  };
}
$("clear").onclick = () => {
  $("feed").replaceChildren();
  $("latest").textContent = "View activity";
};
document.querySelector("form.spotlight").onsubmit = async (e) => {
  e.preventDefault();
  const v = $("prompt").value;
  if (v.trim() && (await action("send", v)) && $("prompt").value === v)
    $("prompt").value = "";
};
document.onkeydown = (e) => {
  if (e.key === "Escape" && !dialog.open && !taskDialog.open) action("stop");
};
action("state");
