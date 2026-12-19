const { test } = require("node:test");
const assert = require("node:assert/strict");

// Load the Windows driver against a recording user32.dll. Each test file runs
// in its own process, so the platform override stays here.
Object.defineProperty(process, "platform", { value: "win32" });
const sent = [];
const user32 = {
  func: (signature) =>
    signature.includes("SendInput")
      ? (count, input) => {
          sent.push(Buffer.from(input));
          return count;
        }
      : () => 1,
};
const koffi = require.resolve("koffi");
require.cache[koffi] = {
  id: koffi,
  filename: koffi,
  loaded: true,
  exports: { load: () => user32 },
};
const driver = require("../app/native");
const events = () =>
  sent.splice(0).map((b) => ({
    vk: b.readUInt16LE(8),
    flags: b.readUInt32LE(12),
    tag: process.arch === "x64" ? b.readBigUInt64LE(24) : BigInt(b.readUInt32LE(20)),
  }));

test("Windows marks navigation keys as extended so Shift survives Num Lock", () => {
  driver.press("shift+home");
  assert.deepEqual(
    events().map(({ vk, flags }) => ({ vk, flags })),
    [
      { vk: 16, flags: 0 },
      { vk: 36, flags: 1 },
      { vk: 36, flags: 3 },
      { vk: 16, flags: 2 },
    ],
  );
  driver.press("ctrl+shift+left");
  assert.deepEqual(
    events().map(({ vk, flags }) => ({ vk, flags })),
    [
      { vk: 17, flags: 0 },
      { vk: 16, flags: 0 },
      { vk: 37, flags: 1 },
      { vk: 37, flags: 3 },
      { vk: 16, flags: 2 },
      { vk: 17, flags: 2 },
    ],
  );
  const navigation = {
    pageup: 33,
    pagedown: 34,
    end: 35,
    home: 36,
    left: 37,
    up: 38,
    right: 39,
    down: 40,
    delete: 46,
  };
  for (const [name, vk] of Object.entries(navigation)) {
    driver.press(name);
    assert.deepEqual(
      events().map(({ vk, flags }) => ({ vk, flags })),
      [
        { vk, flags: 1 },
        { vk, flags: 3 },
      ],
    );
  }
  // Main keyboard keys and typed text keep their existing flags.
  for (const [name, vk] of [
    ["enter", 13],
    ["a", 65],
  ]) {
    driver.press(name);
    assert.deepEqual(
      events().map(({ vk, flags }) => ({ vk, flags })),
      [
        { vk, flags: 0 },
        { vk, flags: 2 },
      ],
    );
  }
  driver.type("!%&'(");
  for (const { vk, flags, tag } of events()) {
    assert.ok(vk === 0 && (flags === 4 || flags === 6));
    assert.equal(tag, 0x05c7d1fen);
  }
});

test("Windows pressChord sends ordered modifier holds for reliable copy and paste", async () => {
  await driver.pressChord("ctrl+c");
  assert.deepEqual(
    events().map(({ vk, flags, tag }) => ({ vk, flags, tag })),
    [
      { vk: 17, flags: 0, tag: 0x05c7d1fen },
      { vk: 67, flags: 0, tag: 0x05c7d1fen },
      { vk: 67, flags: 2, tag: 0x05c7d1fen },
      { vk: 17, flags: 2, tag: 0x05c7d1fen },
    ],
  );
});
