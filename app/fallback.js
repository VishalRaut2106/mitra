const { serviceName, modelName } = require("./ai");
const {
  defaults,
  slots,
  readKey,
  credentials,
  availableKey,
  modelSettings,
  validModel,
} = require("./providers");

const localOllamaPattern =
  /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):11434(?:\/|$)/i;

const isLocalOllama = (url) => localOllamaPattern.test(String(url || "").trim());

const standardConnections = [
  "openai",
  "google",
  "openrouter",
  "vercel",
  "deepseek",
  "trustedrouter",
];

function effectiveConnection(config, env = process.env) {
  const mode = config.provider || availableKey(config, env) || "";
  if (mode === "custom" && isLocalOllama(config.customBaseUrl)) return "ollama";
  return mode;
}

function isFallbackError(message) {
  if (typeof message !== "string" || !message.trim()) return false;
  if (/^(?:Action cancelled|Cancelled|Paused · )/.test(message)) return false;
  if (
    /microphone|Accessibility in Settings|Windows blocked input|Sign in with ChatGPT|Codex CLI|launch Codex/i.test(
      message,
    )
  )
    return false;
  if (
    /API key|provider key|\bsk-|didn’t accept your key|didn't accept your key/i.test(
      message,
    ) &&
    !/network|quota|rate limit|credits|over its limit/i.test(message)
  )
    return false;
  return /rate limit|quota|more credits|usage limit|over its limit|resource exhausted|too many requests|\b429\b|\b402\b|network|DNS|could not (?:reach|resolve)|timed out|timeout|refused|disconnected|lost the connection|ended early|fetch failed|connection failed|temporarily unavailable|isn’t answering|isn't answering|upload stalled|\b50[0234]\b|ECONNRESET|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EAI_AGAIN/i.test(
    message,
  );
}

function fallbackCandidates(config = {}, env = process.env) {
  const creds = credentials(config, env);
  const models = modelSettings(config, env);
  const primary = effectiveConnection(config, env);
  const list = [];
  const push = (provider, source, model = models[provider] || defaults[provider] || "") => {
    if (!provider || list.some((item) => item.provider === provider)) return;
    if (provider === primary) return;
    list.push({
      provider,
      model,
      label: serviceName(provider),
      modelLabel: modelName(model),
      source,
    });
  };

  for (const id of standardConnections) {
    const cred = creds[id];
    if (cred?.saved || cred?.env)
      push(id, cred.env ? "env" : "key", config.models?.[id] || models[id]);
  }
  const customUrl = config.customBaseUrl || creds.custom?.envBaseUrl;
  const customModel = config.models?.custom || defaults.custom;
  if (customUrl && customModel && !isLocalOllama(customUrl)) {
    push("custom", creds.custom?.env ? "env" : "server", customModel);
  }
  if (config.models?.chatgpt || config.provider === "chatgpt") {
    push("chatgpt", "account", config.models?.chatgpt || "gpt-6.1-terra");
  }
  push("ollama", "local", models.ollama);
  for (const extra of ["here", "studio", "minicpm", "api", "gemini", "routerlive"]) {
    if (config.fallbackProvider === extra && extra !== primary) {
      const cred = creds[extra];
      if (!slots[extra] || cred?.saved || cred?.env)
        push(extra, cred?.env ? "env" : cred?.saved ? "key" : "local", models[extra]);
    }
  }
  return list;
}

function resolveFallback(
  config = {},
  storage,
  env = process.env,
  activeProvider = null,
  activeModel = "",
) {
  const id = config.fallbackProvider;
  if (!id || !Object.hasOwn(defaults, id)) return null;
  const creds = credentials(config, env);
  const baseUrl =
    id === "custom" ? config.customBaseUrl || creds.custom?.envBaseUrl || "" : "";
  const effectiveId =
    id === "custom" && isLocalOllama(baseUrl) ? "ollama" : id;
  const primary = activeProvider || effectiveConnection(config, env);
  const models = modelSettings(config, env);
  const chosenModel =
    typeof config.fallbackModel === "string" && validModel(id, config.fallbackModel)
      ? config.fallbackModel
      : config.models?.[id] || models[id] || defaults[id] || "";

  if (effectiveId === primary && (!activeModel || chosenModel === activeModel))
    return null;

  let key = "";
  if (Object.hasOwn(slots, id)) {
    key = readKey(id, { ...config, customBaseUrl: baseUrl || config.customBaseUrl }, storage, env) || "";
    if (id === "custom") {
      if (!baseUrl) return null;
    } else if (!key) {
      return null;
    }
  }
  if ((id === "custom" || id === "studio") && !chosenModel) return null;
  return {
    provider: id,
    effectiveProvider: effectiveId,
    model: chosenModel,
    key,
    baseUrl: id === "custom" ? baseUrl : undefined,
    label: serviceName(id),
  };
}

function describeStep(step, note = "") {
  if (!step || typeof step !== "object") return "";
  const action = step.action;
  const target =
    typeof step.target === "string" && step.target.trim()
      ? `"${step.target.trim().slice(0, 60)}"`
      : step.x != null && step.y != null
        ? `(${Math.round(step.x)}, ${Math.round(step.y)})`
        : "";
  let base;
  switch (action) {
    case "open":
      base = `Opened ${step.text || "app"}`;
      break;
    case "click":
      base = target ? `Clicked ${target}` : "Clicked";
      break;
    case "double_click":
      base = target ? `Double-clicked ${target}` : "Double-clicked";
      break;
    case "right_click":
      base = target ? `Right-clicked ${target}` : "Right-clicked";
      break;
    case "type": {
      const text = String(step.text || "");
      const preview = text.length > 60 ? text.slice(0, 57) + "..." : text;
      base = `Typed ${JSON.stringify(preview)}`;
      break;
    }
    case "press":
      base = `Pressed ${step.text || "key"}`;
      break;
    case "scroll":
      base = `Scrolled ${(step.dy ?? 0) < 0 ? "up" : "down"}`;
      break;
    case "move":
      base = target ? `Moved pointer to ${target}` : "Moved pointer";
      break;
    case "wait":
      base = "Waited briefly";
      break;
    case "copy_region":
      base = "Copied screen region";
      break;
    case "record":
      base = "Recorded screen clip";
      break;
    case "numbers":
      base = `Selected control "${step.command || ""}"`;
      break;
    default:
      base = action || "Completed step";
  }
  return note ? `${base} (${note})` : base;
}

function buildFallbackPrompt(goal, succeededSteps = []) {
  const cleanGoal = typeof goal === "string" ? goal.trim() : "";
  const steps = Array.isArray(succeededSteps)
    ? succeededSteps.filter((s) => typeof s === "string" && s.trim())
    : [];
  const lines = [
    "Continue the user's task from this fresh screenshot.",
    cleanGoal
      ? `Original task goal: ${cleanGoal}`
      : "Original task goal: Continue assisting the user's active screen request.",
    steps.length
      ? "Steps already completed before the switch:\n" +
        steps.map((step, i) => `${i + 1}. ${step}`).join("\n")
      : "Steps already completed before the switch: None yet.",
    "The previous AI provider stopped because of a rate limit, quota limit, or network drop. Do not blindly repeat already-completed actions or stale clicks. Look at the fresh screenshot of the current screen and continue from here until the goal is done.",
  ];
  return lines.join("\n\n");
}

module.exports = {
  isFallbackError,
  fallbackCandidates,
  resolveFallback,
  describeStep,
  buildFallbackPrompt,
  effectiveConnection,
};
