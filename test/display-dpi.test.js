const test = require("node:test");
const assert = require("node:assert/strict");
const { calibrateDisplay } = require("../app/display-dpi");
const { alignWindowsPointer } = require("../app/input-guard");

function fakeScreen({
  bounds = { x: 0, y: 0, width: 1280, height: 720 },
  scaleFactor = 1.5,
  cursor = { x: 200, y: 150 },
  physicalRect,
} = {}) {
  return {
    getPrimaryDisplay: () => ({
      bounds,
      workArea: bounds,
      scaleFactor,
    }),
    getAllDisplays: () => [{ bounds, workArea: bounds, scaleFactor }],
    dipToScreenRect: (_, r) =>
      physicalRect || {
        x: Math.round(r.x * scaleFactor),
        y: Math.round(r.y * scaleFactor),
        width: Math.round(r.width * scaleFactor),
        height: Math.round(r.height * scaleFactor),
      },
    dipToScreenPoint: (p) => ({
      x: Math.round(p.x * scaleFactor),
      y: Math.round(p.y * scaleFactor),
    }),
    screenToDipPoint: (p) => ({
      x: Math.round(p.x / scaleFactor),
      y: Math.round(p.y / scaleFactor),
    }),
    getCursorScreenPoint: () => cursor,
  };
}

test("calibrates 125%, 150%, 175%, and 200% Windows laptop DPI scales accurately", () => {
  for (const [scaleFactor, dipSize, physSize, dpi] of [
    [1, { width: 1920, height: 1080 }, { width: 1920, height: 1080 }, 96],
    [1.25, { width: 1536, height: 864 }, { width: 1920, height: 1080 }, 120],
    [1.5, { width: 1707, height: 1067 }, { width: 2560, height: 1600 }, 144],
    [1.75, { width: 1646, height: 1029 }, { width: 2880, height: 1800 }, 168],
    [2, { width: 1920, height: 1080 }, { width: 3840, height: 2160 }, 192],
  ]) {
    const screen = fakeScreen({
      bounds: { x: 0, y: 0, ...dipSize },
      scaleFactor,
      physicalRect: { x: 0, y: 0, ...physSize },
      cursor: { x: 200, y: 150 },
    });
    const driver = {
      cursorPos: () => ({
        x: Math.round(200 * scaleFactor),
        y: Math.round(150 * scaleFactor),
      }),
      displayMetrics: () => ({
        dpi,
        scale: scaleFactor,
        primaryWidth: physSize.width,
        primaryHeight: physSize.height,
      }),
    };
    const profile = calibrateDisplay({ screen, driver, platform: "win32" });
    assert.equal(profile.coordinateSpace, "physical");
    assert.equal(profile.dpi, dpi);
    assert.deepEqual(profile.physicalBounds, { x: 0, y: 0, ...physSize });
    assert.deepEqual(profile.uiaBounds(), { x: 0, y: 0, ...physSize });

    // Bottom-right corner (1000, 1000) clamps strictly inside physical bounds.
    const edge = profile.targetForPercent(1000, 1000);
    assert.deepEqual(edge.movePoint, {
      x: physSize.width - 1,
      y: physSize.height - 1,
    });
    assert.deepEqual(edge.logical, {
      x: dipSize.width - 1,
      y: dipSize.height - 1,
    });
  }
});

test("detects DPI-virtualized Windows coordinate space without moving mouse", () => {
  const screen = fakeScreen({
    bounds: { x: 0, y: 0, width: 1280, height: 720 },
    scaleFactor: 1.5,
    cursor: { x: 320, y: 240 },
    physicalRect: { x: 0, y: 0, width: 1920, height: 1080 },
  });
  const driver = {
    // Win32 GetCursorPos & GetSystemMetrics return logical DIPs under DPI virtualization.
    cursorPos: () => ({ x: 320, y: 240 }),
    displayMetrics: () => ({
      dpi: 96,
      scale: 1,
      primaryWidth: 1280,
      primaryHeight: 720,
    }),
  };
  const profile = calibrateDisplay({ screen, driver, platform: "win32" });
  assert.equal(profile.coordinateSpace, "logical");
  assert.deepEqual(profile.dipToMovePoint({ x: 500, y: 300 }), {
    x: 500,
    y: 300,
  });
  assert.deepEqual(profile.targetForPercent(500, 500).movePoint, {
    x: 640,
    y: 360,
  });
});

test("supports multi-monitor primary displays at negative or offset origins", () => {
  const bounds = { x: -1280, y: 0, width: 1280, height: 720 };
  const physicalRect = { x: -1920, y: 0, width: 1920, height: 1080 };
  const screen = fakeScreen({
    bounds,
    scaleFactor: 1.5,
    physicalRect,
    cursor: { x: -640, y: 360 },
  });
  const driver = {
    cursorPos: () => ({ x: -960, y: 540 }),
    displayMetrics: () => ({
      dpi: 144,
      scale: 1.5,
      primaryWidth: 1920,
      primaryHeight: 1080,
    }),
  };
  const profile = calibrateDisplay({ screen, driver, platform: "win32" });
  assert.equal(profile.coordinateSpace, "physical");
  const center = profile.targetForPercent(500, 500);
  assert.deepEqual(center.logical, { x: -640, y: 360 });
  assert.deepEqual(center.movePoint, { x: -960, y: 540 });
});

test("alignWindowsPointer honors calibrated physical target and native cursor verification", () => {
  const screen = fakeScreen({
    bounds: { x: 0, y: 0, width: 1536, height: 864 },
    scaleFactor: 1.25,
    physicalRect: { x: 0, y: 0, width: 1920, height: 1080 },
    cursor: { x: 601, y: 400 }, // 1 DIP off target due to fractional Electron rounding
  });
  const profile = calibrateDisplay({
    screen,
    driver: {
      cursorPos: () => ({ x: 750, y: 500 }),
      displayMetrics: () => ({ primaryWidth: 1920, primaryHeight: 1080 }),
    },
    platform: "win32",
  });
  const moves = [];
  // Native cursor IS physically at exact moveTarget (750, 500) -> accepted without pause.
  assert.doesNotThrow(() =>
    alignWindowsPointer(
      { x: 600, y: 400 },
      { x: 601, y: 400 },
      screen,
      (p) => moves.push(p),
      "standard",
      {
        calibration: profile,
        moveTarget: { x: 750, y: 500 },
        readNativeCursor: () => ({ x: 750, y: 500 }),
      },
    ),
  );
  assert.deepEqual(moves, []);

  // If the user physically moved the cursor away, native check fails closed.
  assert.throws(
    () =>
      alignWindowsPointer(
        { x: 600, y: 400 },
        { x: 601, y: 400 },
        screen,
        (p) => moves.push(p),
        "standard",
        {
          calibration: profile,
          moveTarget: { x: 750, y: 500 },
          readNativeCursor: () => ({ x: 900, y: 700 }),
        },
      ),
    /off target/,
  );
});

test("targetForPercent clamps negative, oversized, and non-finite inputs safely", () => {
  const screen = fakeScreen({
    bounds: { x: 0, y: 0, width: 1280, height: 720 },
    scaleFactor: 1.5,
    physicalRect: { x: 0, y: 0, width: 1920, height: 1080 },
  });
  const profile = calibrateDisplay({ screen, platform: "win32" });
  const bad = profile.targetForPercent(Number.NaN, -50);
  assert.deepEqual(bad.movePoint, { x: 0, y: 0 });
  const over = profile.targetForPercent(2500, 1500);
  assert.deepEqual(over.movePoint, { x: 1919, y: 1079 });
});
