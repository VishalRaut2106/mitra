const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isFallbackError,
  fallbackCandidates,
  resolveFallback,
  describeStep,
  buildFallbackPrompt,
} = require("../app/fallback");
const { setOption } = require("../app/options");

const mockStorage = {
  decryptString: (buf) => buf.toString("utf8"),
};

test("isFallbackError matches quota, rate limit, and network drops only", () => {
  for (const msg of [
    "OpenAI rate limit reached. Try again shortly.",
    "Gemini Live rate limit reached. Try again shortly.",
    "OpenRouter needs more credits.",
    "Google timed out. Try again.",
    "The response from OpenAI ended early. Check your connection.",
    "Could not reach OpenAI. Check your network or proxy settings.",
    "Gemini Live disconnected. Start again to reconnect.",
    "OpenAI usage limit exceeded.",
    "fetch failed",
  ]) {
    assert.equal(isFallbackError(msg), true, msg);
  }

  for (const msg of [
    "",
    "Paused · You took control",
    "Action cancelled",
    "Cancelled",
    "Check your OpenAI API key.",
    "OpenAI didn’t accept your key.",
    "Allow Accessibility in Settings to control apps.",
    "Check that the microphone is on.",
  ]) {
    assert.equal(isFallbackError(msg), false, msg);
  }
});

test("resolveFallback reuses per-provider encrypted keys and skips when unset or identical", () => {
  const secret = Buffer.from("sk-proj-primary").toString("base64");
  const routerSecret = Buffer.from("sk-or-backup").toString("base64");

  const config = {
    provider: "openai",
    secret,
    routerSecret,
    models: { openai: "gpt-6.1-terra", openrouter: "anthropic/claude-haiku-5.5" },
  };

  assert.equal(resolveFallback(config, mockStorage, {}), null);

  const resolved = resolveFallback(
    { ...config, fallbackProvider: "openrouter" },
    mockStorage,
    {},
    "openai",
    "gpt-6.1-terra",
  );
  assert.deepEqual(resolved, {
    provider: "openrouter",
    effectiveProvider: "openrouter",
    model: "anthropic/claude-haiku-5.5",
    key: "sk-or-backup",
    baseUrl: undefined,
    label: "OpenRouter",
  });

  // Refuses provider without saved key or env key
  assert.equal(
    resolveFallback(
      { ...config, fallbackProvider: "deepseek" },
      mockStorage,
      {},
      "openai",
      "gpt-6.1-terra",
    ),
    null,
  );

  // Supports env var keys cleanly
  const envResolved = resolveFallback(
    { ...config, fallbackProvider: "deepseek" },
    mockStorage,
    { DEEPSEEK_API_KEY: "sk-deepseek-env" },
    "openai",
    "gpt-6.1-terra",
  );
  assert.equal(envResolved.provider, "deepseek");
  assert.equal(envResolved.key, "sk-deepseek-env");

  // Prevents falling back onto the exact same active provider and model
  assert.equal(
    resolveFallback(
      { ...config, fallbackProvider: "openai" },
      mockStorage,
      {},
      "openai",
      "gpt-6.1-terra",
    ),
    null,
  );
});

test("fallbackCandidates lists saved backup providers excluding primary", () => {
  const config = {
    provider: "openai",
    secret: "enc1",
    geminiSecret: "enc2",
    routerSecret: "enc3",
    models: {
      openai: "gpt-6.1-terra",
      google: "gemini-4-neon",
      openrouter: "google/gemini-4-neon",
    },
  };
  const candidates = fallbackCandidates(config, { DEEPSEEK_API_KEY: "ds-key" });
  const ids = candidates.map((c) => c.provider);
  assert.equal(ids.includes("openai"), false);
  assert.equal(ids.includes("google"), true);
  assert.equal(ids.includes("openrouter"), true);
  assert.equal(ids.includes("deepseek"), true);
  assert.equal(ids.includes("ollama"), true);
});

test("describeStep and buildFallbackPrompt preserve goal and completed steps without blind replay", () => {
  const steps = [
    describeStep({ action: "open", text: "Notepad" }),
    describeStep({ action: "click", target: "Untitled", x: 300, y: 200 }),
    describeStep({ action: "type", text: "Hello Mitra" }),
  ];
  assert.deepEqual(steps, [
    "Opened Notepad",
    'Clicked "Untitled"',
    'Typed "Hello Mitra"',
  ]);

  const prompt = buildFallbackPrompt("Open Notepad and write Hello Mitra", steps);
  assert(prompt.includes("Original task goal: Open Notepad and write Hello Mitra"));
  assert(prompt.includes("1. Opened Notepad"));
  assert(prompt.includes('2. Clicked "Untitled"'));
  assert(prompt.includes('3. Typed "Hello Mitra"'));
  assert(prompt.includes("fresh screenshot"));
  assert(prompt.includes("Do not blindly repeat"));
});

test("setOption validates fallbackProvider and fallbackModel", () => {
  const next = setOption({}, "fallbackProvider", "openrouter");
  assert.equal(next.fallbackProvider, "openrouter");
  assert.equal(setOption(next, "fallbackProvider", "").fallbackProvider, "");
  assert.equal(
    setOption(next, "fallbackModel", "anthropic/claude-haiku-5.5").fallbackModel,
    "anthropic/claude-haiku-5.5",
  );
  assert.throws(() => setOption({}, "fallbackProvider", "unknown-ai"));
  assert.throws(() => setOption({}, "fallbackModel", "   "));
  assert.throws(() => setOption({}, "fallbackModel", "bad\nmodel"));
});
