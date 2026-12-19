const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { whisperLanguage } = require("./languages");
const { translate } = require("./i18n");
// The only configurable part of a local endpoint is its TCP port. Never follow
// redirects, send API credentials or route local requests through a hosted fallback.
const ports = { studio: 8080, whisper: 8178, minicpm: 9060, ollama: 11434 };
function endpoint(name, env = process.env) {
  if (!Object.hasOwn(ports, name)) throw Error("Unknown local service.");
  const port =
    env["MITRA_" + name.toUpperCase() + "_PORT"] ||
    env["OPENSKY_" + name.toUpperCase() + "_PORT"] ||
    String(ports[name]);
  if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535)
    throw Error("Invalid local port for " + name + ".");
  return "http://127.0.0.1:" + port;
}
// The speech server packaged with Mitra. Without it, people run their own.
let packaged = null;
function usePackagedWhisper(server) {
  packaged = server;
}
class WhisperUnavailable extends Error {
  constructor(
    text = "The service at {url} did not report ready. Check the whisper-server port and model.",
  ) {
    super(translate("en", text, { url: endpoint("whisper") }));
    this.text = text;
  }
}
const probeTimeout = 3000;
async function get(service, path, request = fetch, signal, data) {
  const url = endpoint(service) + path;
  const res = await request(url, {
    ...(data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {}),
    redirect: "error",
    signal: AbortSignal.any([
      AbortSignal.timeout(probeTimeout),
      ...(signal ? [signal] : []),
    ]),
  });
  if (!res.ok) {
    if (service === "whisper") throw new WhisperUnavailable();
    throw Error(service + " returned " + res.status);
  }
  return res.json();
}
function localModel(model) {
  return (
    typeof model === "string" &&
    /^[\w][\w.:/-]{0,159}$/.test(model) &&
    !/(?:^|[-:/.])cloud(?:$|[:/.-])/i.test(model)
  );
}
function studioId(id) {
  return (
    typeof id === "string" &&
    /^[\p{L}\p{N}][\p{L}\p{N} ._+:()/-]{0,159}$/u.test(id)
  );
}
async function studioModel(request = fetch, signal) {
  const fail =
    "Load a vision model in MonstarX Studio and check its local API on " +
    endpoint("studio") +
    ".";
  const data = await get("studio", "/v1/models", request, signal).catch(() => {
    throw Error(fail);
  });
  const entry = Array.isArray(data?.data) ? data.data[0] : null;
  if (entry?.owned_by !== "monstarx-studio" || !studioId(entry.id))
    throw Error(fail);
  if (entry.capabilities?.vision === false)
    throw Error(
      "This Studio model can’t see the screen. For Qwen4, choose 10 GB Memory Saver or turn it off.",
    );
  return entry.id;
}
async function verifyOllama(model, request = fetch, signal) {
  if (!localModel(model))
    throw Error("Choose a locally installed Ollama model.");
  const info = await get("ollama", "/api/show", request, signal, {
    model,
  }).catch(() => {
    throw Error(
      "Start Ollama and install " + model + " before sending a screenshot.",
    );
  });
  if (info?.remote_host || info?.remote_model)
    throw Error("Ollama cloud models are disabled in local mode.");
  if (
    !Array.isArray(info?.capabilities) ||
    !info.capabilities.includes("vision")
  )
    throw Error("Choose an installed Ollama model with vision support.");
}
async function warmupOllama(model, request = fetch) {
  if (!localModel(model)) return;
  try {
    await request(endpoint("ollama") + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [],
        keep_alive: "15m",
        stream: false,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
  } catch {}
}
const defaultOllamaModel = "qwen3-vl:2b-instruct";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function ollamaBinary({
  platform = process.platform,
  env = process.env,
  existsSync = fs.existsSync,
} = {}) {
  if (platform === "win32") {
    for (const candidate of [
      env.LOCALAPPDATA &&
        path.win32.join(env.LOCALAPPDATA, "Programs", "Ollama", "ollama.exe"),
      env.ProgramFiles &&
        path.win32.join(env.ProgramFiles, "Ollama", "ollama.exe"),
    ]) {
      if (candidate && existsSync(candidate)) return candidate;
    }
  }
  return "ollama";
}
function localOllamaModels(list) {
  const models = Array.isArray(list?.models) ? list.models : [];
  return models
    .filter(
      (m) =>
        m &&
        typeof m === "object" &&
        localModel(m.name) &&
        !m.remote_host &&
        !m.remote_model,
    )
    .map((m) => m.name);
}
async function detectVisionModels(models, request = fetch, signal) {
  const candidates = models.slice(0, 20);
  if (!candidates.length) return { visionModels: [], checked: false };
  const results = await Promise.allSettled(
    candidates.map((id) =>
      get("ollama", "/api/show", request, signal, { model: id }).then((info) => ({
        id,
        info,
      })),
    ),
  );
  let sawCapabilities = false;
  const visionModels = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    const { id, info } = r.value || {};
    if (!info || info.remote_host || info.remote_model) continue;
    if (Array.isArray(info.capabilities)) {
      sawCapabilities = true;
      if (info.capabilities.includes("vision")) visionModels.push(id);
    }
  }
  return {
    visionModels: sawCapabilities ? visionModels : models,
    checked: sawCapabilities,
  };
}
async function ollamaStatus({
  model = "",
  request = fetch,
  signal,
} = {}) {
  const preferred = localModel(model) ? model : "";
  try {
    const list = await get("ollama", "/api/tags", request, signal);
    const models = localOllamaModels(list);
    const { visionModels, checked } = await detectVisionModels(
      models,
      request,
      signal,
    );
    const pool = visionModels.length ? visionModels : [];
    const chosen =
      (preferred && pool.includes(preferred) && preferred) ||
      pool[0] ||
      (preferred && models.includes(preferred) && !checked ? preferred : "") ||
      "";
    return {
      running: true,
      models,
      visionModels: pool,
      hasModel: pool.length > 0 && (!preferred || pool.includes(preferred)),
      model: chosen,
      suggestedModel: defaultOllamaModel,
      url: endpoint("ollama") + "/v1",
      error: "",
    };
  } catch {
    return {
      running: false,
      models: [],
      visionModels: [],
      hasModel: false,
      model: preferred,
      suggestedModel: defaultOllamaModel,
      url: endpoint("ollama") + "/v1",
      error: "Ollama is not running.",
    };
  }
}
async function pullOllamaModel(
  model = defaultOllamaModel,
  { request = fetch, signal } = {},
) {
  if (!localModel(model))
    throw Error("Choose a valid local Ollama model name.");
  const res = await request(endpoint("ollama") + "/api/pull", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, stream: false }),
    redirect: "error",
    signal: AbortSignal.any([
      AbortSignal.timeout(300000),
      ...(signal ? [signal] : []),
    ]),
  });
  if (!res.ok) throw Error("Ollama pull returned " + res.status);
  return res.json().catch(() => ({ status: "success" }));
}
let startingOllama = null;
async function startOllama({
  model = "",
  pull = false,
  request = fetch,
  signal,
  spawnFn = spawn,
  existsSync = fs.existsSync,
  delay = wait,
  timeoutMs = 8000,
  platform = process.platform,
} = {}) {
  const run = async () => {
    const requested = localModel(model) ? model : "";
    let state = await ollamaStatus({ model: requested, request, signal });
    let started = false;
    if (!state.running) {
      let failed = "";
      try {
        const bin = ollamaBinary({ existsSync, platform });
        // On Windows, detached:true forces CREATE_NEW_CONSOLE (a visible cmd
        // popup) for console binaries like ollama.exe even with windowsHide.
        const child = spawnFn(bin, ["serve"], {
          detached: platform !== "win32",
          shell: false,
          stdio: "ignore",
          windowsHide: true,
        });
        child?.on?.("error", (err) => {
          failed = err?.code || err?.message || "spawn-error";
        });
        child?.unref?.();
        started = true;
      } catch (err) {
        failed = err?.code || err?.message || "spawn-error";
      }
      const deadline = Date.now() + timeoutMs;
      while (!state.running && !failed && !signal?.aborted && Date.now() < deadline) {
        await delay(350);
        state = await ollamaStatus({ model: requested, request, signal });
      }
      if (!state.running) {
        return {
          ...state,
          installed: failed !== "ENOENT",
          started: false,
          error:
            failed === "ENOENT"
              ? "Ollama is not installed on this computer."
              : "Ollama did not answer yet. Run `ollama serve` or open the Ollama app.",
        };
      }
    }
    const targetPull = requested || defaultOllamaModel;
    if (pull && !state.visionModels.includes(targetPull)) {
      await pullOllamaModel(targetPull, { request, signal });
      state = await ollamaStatus({ model: targetPull, request, signal });
    }
    return { ...state, installed: true, started };
  };
  if (startingOllama) return startingOllama;
  const p = (startingOllama = run().finally(() => {
    if (startingOllama === p) startingOllama = null;
  }));
  return p;
}
async function ready(name, request = fetch, signal) {
  if (name === "whisper" && packaged) {
    // Never look for another speech server when this installation is damaged.
    if (packaged.incomplete)
      throw new WhisperUnavailable(
        "Part of Mitra’s voice is missing. Install Mitra again to use it. You can still type.",
      );
    const url = await packaged.start().catch(() => {
      throw new WhisperUnavailable(
        "Voice couldn’t start. Try again, or reopen Mitra. You can still type.",
      );
    });
    signal?.throwIfAborted();
    return url;
  }
  const health = await get(name, "/health", request, signal).catch((error) => {
    if (name !== "whisper") return null;
    signal?.throwIfAborted();
    if (error instanceof WhisperUnavailable) throw error;
    if (error instanceof SyntaxError) throw new WhisperUnavailable();
    throw new WhisperUnavailable(
      error.name === "TimeoutError"
        ? "whisper-server at {url} timed out. Wait for the model to load, then refresh."
        : "Cannot reach whisper-server at {url}. Start it on this computer. You can still type.",
    );
  });
  if (name === "whisper") {
    if (health?.status !== "ok") throw new WhisperUnavailable();
    return;
  }
  if (
    health?.status !== "ok" ||
    (name === "minicpm" &&
      (health.engine !== "comni" ||
        (health.mitra_local !== true && health.opensky_local !== true)))
  ) {
    throw Error(
      "Start Studio’s loopback-only MiniCPM server on " +
        endpoint(name) +
        " first. See the local setup guide.",
    );
  }
}
// Only probe metadata when someone asks for a local recommendation. Listing
// tags alone cannot tell us whether a model is installed and vision-capable.
async function localSetup(request = fetch) {
  const [ollama, studio, speech] = await Promise.all([
    discover("ollama", request, false),
    discover("studio", request, false),
    whisperReady(request),
  ]);
  const preferred = ["qwen3-vl:2b-instruct", "qwen3-vl:4b-instruct"];
  const tags = [
    ...new Set([
      ...preferred.filter((id) => ollama.models.includes(id)),
      ...ollama.models,
    ]),
  ];
  // Keep the original concurrency and time budget across all batches.
  const deadline = AbortSignal.timeout(probeTimeout);
  const batchSize = 4;
  let model;
  for (let i = 0; i < tags.length && !deadline.aborted; i += batchSize) {
    const batch = tags.slice(i, i + batchSize);
    const checked = await Promise.allSettled(
      batch.map((id) => verifyOllama(id, request, deadline)),
    );
    model = batch.find((_, i) => checked[i].status === "fulfilled");
    if (model) break;
  }
  return {
    speech,
    ollama: model || "",
    studio: studio.models[0] || "",
  };
}
function whisperReady(request) {
  return ready("whisper", request).then(
    () => true,
    () => false,
  );
}
async function discover(provider, request = fetch, checkSpeech = true) {
  if (!["ollama", "studio", "minicpm"].includes(provider))
    throw Error("Unknown local provider.");
  const speech = provider !== "minicpm" && checkSpeech && whisperReady(request);
  const result = { models: [], error: "" };
  try {
    if (provider === "studio") result.models = [await studioModel(request)];
    else if (provider === "ollama") {
      const list = await get("ollama", "/api/tags", request);
      const models = Array.isArray(list?.models) ? list.models : [];
      result.models = models
        .filter(
          (m) =>
            m &&
            typeof m === "object" &&
            localModel(m.name) &&
            !m.remote_host &&
            !m.remote_model,
        )
        .map((m) => m.name);
      if (!result.models.length)
        result.error = "Install a local vision model in Ollama.";
    } else await ready("minicpm", request);
  } catch (e) {
    result.error =
      provider === "ollama"
        ? "Start Ollama to list installed models."
        : e.message;
  }
  return {
    ...result,
    speech: provider === "minicpm" ? !result.error : await speech,
  };
}
// Short utterances in these scripts are prone to homophones and romanization.
// Use nouns only. An echoed hint must never be an executable command.
const vocabulary = {
  ar: "الحاسوب، الآلة الحاسبة، المتصفح، البريد، الإعدادات، التقويم.",
  hi: "डेस्कटॉप, कैलकुलेटर, ब्राउज़र, ईमेल, सेटिंग्स, कैलेंडर।",
  ja: "デスクトップ、電卓、ブラウザ、メール、設定、カレンダー。",
  ko: "데스크톱, 계산기, 브라우저, 메일, 설정, 달력.",
};
// A request that hit its own deadline, not a turn the person cancelled.
// The message reports the limit, so it can't drift from the timer.
function timeoutError(error, signal, ms, text, tr) {
  if (error?.name !== "TimeoutError" || signal?.aborted) return error;
  const values = { seconds: ms / 1000 };
  return Error(tr ? tr(text, values) : translate("en", text, values), {
    cause: error,
  });
}
const whisperTimeout = 30000;
async function transcribe(wav, request, signal, language, tr) {
  const token = whisperLanguage(language);
  if (!token)
    throw Error(
      "Whisper has no speech model for this language. Type a command or choose another connection.",
    );
  // Start the server before the time limit for this clip begins.
  const server = packaged;
  const url = server
    ? await ready("whisper", request, signal)
    : endpoint("whisper");
  const form = new FormData();
  form.append(
    "file",
    new Blob([Buffer.from(wav.split(",")[1], "base64")], { type: "audio/wav" }),
    "command.wav",
  );
  form.append("response_format", "json");
  form.append("temperature", "0");
  form.append("language", language === "hi-Latn" ? "auto" : token);
  form.append("translate", "false");
  const hint = language === "hi-Latn" ? "" : vocabulary[token];
  if (hint) form.append("prompt", hint);
  const requestSignal = AbortSignal.any([
    signal,
    AbortSignal.timeout(whisperTimeout),
  ]);
  const timeout = (error) =>
    timeoutError(
      error,
      signal,
      whisperTimeout,
      "Local Whisper took more than {seconds} seconds. Try a shorter command or a smaller Whisper model.",
      tr,
    );
  const res = await request(url + "/inference", {
    method: "POST",
    body: form,
    redirect: "error",
    signal: requestSignal,
  }).catch((error) => {
    if (error.message === "fetch failed")
      throw Error(
        server
          ? "Voice stopped unexpectedly. Try again."
          : "Local Whisper disconnected. Restart whisper-server and try again.",
      );
    throw timeout(error);
  });
  if (!res.ok)
    throw Error("Local speech recognition failed. Check whisper-server.");
  const data = await res.json().catch((error) => {
    if (requestSignal.aborted || error?.name === "TimeoutError")
      throw timeout(requestSignal.reason ?? error);
    throw Error("Local speech recognition failed. Check whisper-server.");
  });
  const text = data?.text;
  if (typeof text !== "string") throw Error("Missing local transcript.");
  const trimmed = text
    .trim()
    .replace(/[.!?。]+$/u, "")
    .trim();
  if (hint && hint.replace(/[.。]+$/u, "") === trimmed) return "";
  return /^(?:\[.*\]|\(.*\)|♪.*|you|thank you|thanks for watching)$/i.test(
    trimmed,
  )
    ? ""
    : trimmed;
}
module.exports = {
  WhisperUnavailable,
  usePackagedWhisper,
  studioId,
  endpoint,
  localModel,
  ready,
  discover,
  localSetup,
  studioModel,
  verifyOllama,
  warmupOllama,
  ollamaBinary,
  ollamaStatus,
  pullOllamaModel,
  startOllama,
  transcribe,
  timeoutError,
};
