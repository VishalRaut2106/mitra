const test = require("node:test");
const assert = require("node:assert/strict");
const {
  studioModel,
  verifyOllama,
  discover,
  ollamaBinary,
  ollamaStatus,
  startOllama,
  transcribe,
} = require("../app/local-services");

const ok = (data) => ({ ok: true, json: async () => data });
const wav = "data:audio/wav;base64,UklGRg==";

test("studioModel and verifyOllama reject JSON null and non-array metadata cleanly", async () => {
  await assert.rejects(
    studioModel(async () => ok(null)),
    /MonstarX Studio/,
  );
  await assert.rejects(
    studioModel(async () => ok({ data: "bad" })),
    /MonstarX Studio/,
  );
  await assert.rejects(
    verifyOllama("qwen3-vl:2b", async () => ok(null)),
    /vision support/,
  );
  await assert.rejects(
    verifyOllama("qwen3-vl:2b", async () => ok({ capabilities: "vision" })),
    /vision support/,
  );
});

test("discover skips null or malformed Ollama model entries instead of failing discovery", async () => {
  const result = await discover(
    "ollama",
    async () =>
      ok({
        models: [
          null,
          { name: 123 },
          { name: "qwen3-vl:2b-instruct" },
          { name: "remote-tag", remote_host: "https://example.com" },
        ],
      }),
    false,
  );
  assert.equal(result.error, "");
  assert.deepEqual(result.models, ["qwen3-vl:2b-instruct"]);

  const nonArray = await discover(
    "ollama",
    async () => ok({ models: "bad" }),
    false,
  );
  assert.deepEqual(nonArray.models, []);
  assert.match(nonArray.error, /Install a local vision model/);
});

test("transcribe reports clean errors on JSON null and non-JSON 200 responses", async () => {
  await assert.rejects(
    transcribe(wav, async () => ok(null), new AbortController().signal, "en"),
    /Missing local transcript/,
  );
  await assert.rejects(
    transcribe(
      wav,
      async () => ({
        ok: true,
        json: async () => {
          throw new SyntaxError("Unexpected token <");
        },
      }),
      new AbortController().signal,
      "en",
    ),
    /Local speech recognition failed/,
  );
});

test("transcribe explains a Whisper timeout instead of the abort message", async () => {
  const timedOut = async () => {
    throw new DOMException(
      "The operation was aborted due to timeout",
      "TimeoutError",
    );
  };
  await assert.rejects(
    transcribe(wav, timedOut, new AbortController().signal, "en"),
    /Local Whisper took more than 30 seconds/,
  );
});

test("Whisper can time out while reading the response body", async () => {
  const request = async () => ({
    ok: true,
    async json() {
      throw new DOMException("deadline", "TimeoutError");
    },
  });
  await assert.rejects(
    transcribe(wav, request, new AbortController().signal, "en"),
    /Local Whisper took more than 30 seconds/,
  );
});

test("transcribe keeps the original error when the caller cancelled", async () => {
  const controller = new AbortController();
  controller.abort();
  const timedOut = new DOMException(
    "The operation was aborted due to timeout",
    "TimeoutError",
  );
  await assert.rejects(
    transcribe(
      wav,
      async () => {
        throw timedOut;
      },
      controller.signal,
      "en",
    ),
    (error) => error === timedOut,
  );
});

test("Hinglish transcription uses auto language detection without Devanagari bias", async () => {
  let sentBody = null;
  await transcribe(
    wav,
    async (_url, init) => {
      sentBody = init.body;
      return ok({ text: "notepad kholo" });
    },
    new AbortController().signal,
    "hi-Latn",
  ).catch(() => {});
  assert.ok(sentBody instanceof FormData);
  assert.equal(sentBody.get("language"), "auto");
  assert.equal(sentBody.get("prompt"), null);
});

test("startOllama spawns ollama serve when stopped and detects installed models cleanly", async () => {
  assert.equal(
    ollamaBinary({
      platform: "win32",
      env: { LOCALAPPDATA: "C:\\Users\\test\\AppData\\Local" },
      existsSync: (p) => p.endsWith("Ollama\\ollama.exe"),
    }),
    "C:\\Users\\test\\AppData\\Local\\Programs\\Ollama\\ollama.exe",
  );

  let polls = 0;
  let spawned = null;
  let unrefed = false;
  const started = await startOllama({
    model: "qwen3-vl:2b-instruct",
    request: async () => {
      polls += 1;
      if (polls === 1) throw Error("ECONNREFUSED");
      return ok({ models: [{ name: "qwen3-vl:2b-instruct" }] });
    },
    spawnFn: (bin, args, opts) => {
      spawned = { bin, args, opts };
      return {
        on: () => {},
        unref: () => {
          unrefed = true;
        },
      };
    },
    delay: async () => {},
  });
  assert.equal(started.running, true);
  assert.equal(started.started, true);
  assert.equal(started.hasModel, true);
  assert.equal(started.model, "qwen3-vl:2b-instruct");
  assert.equal(started.url, "http://127.0.0.1:11434/v1");
  assert.deepEqual(spawned.args, ["serve"]);
  assert.equal(spawned.opts.detached, process.platform !== "win32");
  assert.equal(spawned.opts.windowsHide, true);
  assert.equal(spawned.opts.shell, false);
  assert.equal(unrefed, true);

  const missing = await startOllama({
    request: async () => {
      throw Error("ECONNREFUSED");
    },
    spawnFn: () => {
      const listeners = {};
      queueMicrotask(() => listeners.error?.({ code: "ENOENT" }));
      return {
        on: (ev, fn) => {
          listeners[ev] = fn;
        },
        unref: () => {},
      };
    },
    delay: async () => {},
    timeoutMs: 500,
  });
  assert.equal(missing.running, false);
  assert.equal(missing.installed, false);
  assert.match(missing.error, /not installed/);

  const already = await ollamaStatus({
    request: async (url, opts) => {
      if (url.endsWith("/api/tags")) {
        return ok({
          models: [
            { name: "llama3.2:latest" },
            { name: "gemma3:4b" },
            { name: "llama3.2-vision:11b" },
          ],
        });
      }
      const body = JSON.parse(opts.body);
      return ok({
        capabilities:
          body.model === "llama3.2:latest"
            ? ["completion"]
            : ["completion", "vision"],
      });
    },
  });
  assert.equal(already.running, true);
  assert.deepEqual(already.visionModels, ["gemma3:4b", "llama3.2-vision:11b"]);
  assert.equal(already.model, "gemma3:4b");
  assert.equal(already.hasModel, true);

  const selected = await ollamaStatus({
    model: "llama3.2-vision:11b",
    request: async (url, opts) => {
      if (url.endsWith("/api/tags")) {
        return ok({
          models: [{ name: "gemma3:4b" }, { name: "llama3.2-vision:11b" }],
        });
      }
      return ok({ capabilities: ["completion", "vision"] });
    },
  });
  assert.equal(selected.model, "llama3.2-vision:11b");
  assert.equal(selected.hasModel, true);
});
