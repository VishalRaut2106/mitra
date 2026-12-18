// Inspects the host desktop's display geometry, OS DPI metrics, and Win32
// cursor coordinate space at runtime so pointer math adapts automatically to
// every Windows/macOS/Linux laptop regardless of resolution or scaling %.

const point = (x, y) => ({ x: Math.round(x), y: Math.round(y) });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function clampPoint(bounds, p) {
  if (!bounds || bounds.width <= 0 || bounds.height <= 0)
    return point(p.x, p.y);
  return {
    x: clamp(Math.round(p.x), bounds.x, bounds.x + bounds.width - 1),
    y: clamp(Math.round(p.y), bounds.y, bounds.y + bounds.height - 1),
  };
}

function inside(bounds, p) {
  return (
    !!bounds &&
    p.x >= bounds.x &&
    p.y >= bounds.y &&
    p.x < bounds.x + bounds.width &&
    p.y < bounds.y + bounds.height
  );
}

function aspectMatches(a, b) {
  if (!a?.width || !a?.height || !b?.width || !b?.height) return false;
  return Math.abs(a.width / a.height - b.width / b.height) <= 0.025;
}

function inferPhysicalBounds(display, screen, nativeMetrics) {
  const bounds = display?.bounds || { x: 0, y: 0, width: 1920, height: 1080 };
  const scaleFactor =
    Number.isFinite(display?.scaleFactor) && display.scaleFactor > 0
      ? display.scaleFactor
      : 1;
  let electronPhys = null;
  if (typeof screen?.dipToScreenRect === "function") {
    try {
      const r = screen.dipToScreenRect(null, bounds);
      if (r && r.width > 0 && r.height > 0) electronPhys = r;
    } catch {
      electronPhys = null;
    }
  }
  const scaledFallback = {
    x: Math.round(bounds.x * scaleFactor),
    y: Math.round(bounds.y * scaleFactor),
    width: Math.max(1, Math.round(bounds.width * scaleFactor)),
    height: Math.max(1, Math.round(bounds.height * scaleFactor)),
  };
  const base = electronPhys || scaledFallback;
  if (
    nativeMetrics?.primaryWidth > 0 &&
    nativeMetrics?.primaryHeight > 0 &&
    bounds.x === 0 &&
    bounds.y === 0
  ) {
    const nativeRect = {
      x: base.x,
      y: base.y,
      width: nativeMetrics.primaryWidth,
      height: nativeMetrics.primaryHeight,
    };
    // Only replace base width/height when Win32 metrics are genuinely physical
    // (within 4px of Electron's physical bounds or matching native ratio >= scaled).
    if (
      Math.abs(nativeRect.width - base.width) <= 4 &&
      Math.abs(nativeRect.height - base.height) <= 4 &&
      aspectMatches(nativeRect, bounds)
    )
      return nativeRect;
  }
  return base;
}

function detectCoordinateSpace({
  platform,
  scaleFactor,
  logicalBounds,
  physicalBounds,
  electronCursor,
  electronPhysCursor,
  nativeCursor,
  nativeMetrics,
}) {
  if (platform !== "win32") return "logical";
  if (scaleFactor <= 1.05) return "physical";
  // Compare Win32 GetCursorPos against Electron DIP & Electron physical points
  // at the current resting pointer position without moving the mouse.
  if (nativeCursor && electronCursor) {
    const distDip = Math.hypot(
      nativeCursor.x - electronCursor.x,
      nativeCursor.y - electronCursor.y,
    );
    const physRef = electronPhysCursor || {
      x: Math.round(electronCursor.x * scaleFactor),
      y: Math.round(electronCursor.y * scaleFactor),
    };
    const distPhys = Math.hypot(
      nativeCursor.x - physRef.x,
      nativeCursor.y - physRef.y,
    );
    const gap = Math.hypot(
      physRef.x - electronCursor.x,
      physRef.y - electronCursor.y,
    );
    if (gap >= 4 && distDip <= 2 && distPhys > Math.max(4, gap * 0.4))
      return "logical";
    if (distPhys <= 3 && distDip > 2) return "physical";
  }
  // Fallback when cursor is at (0, 0): inspect primary screen metrics.
  if (
    nativeMetrics?.primaryWidth > 0 &&
    logicalBounds?.width > 0 &&
    physicalBounds?.width > logicalBounds.width &&
    Math.abs(nativeMetrics.primaryWidth - logicalBounds.width) <= 2 &&
    Math.abs(nativeMetrics.primaryWidth - physicalBounds.width) > 10
  )
    return "logical";
  return "physical";
}

function calibrateDisplay({
  screen,
  driver,
  platform = process.platform,
  compositor = false,
  compositorBounds = null,
} = {}) {
  const primary =
    !compositor && typeof screen?.getPrimaryDisplay === "function"
      ? screen.getPrimaryDisplay()
      : null;
  const logicalBounds = compositorBounds ||
    primary?.bounds || { x: 0, y: 0, width: 1920, height: 1080 };
  const workArea = primary?.workArea || logicalBounds;
  const scaleFactor =
    !compositor &&
    Number.isFinite(primary?.scaleFactor) &&
    primary.scaleFactor > 0
      ? primary.scaleFactor
      : 1;
  const allDisplays =
    !compositor && typeof screen?.getAllDisplays === "function"
      ? screen.getAllDisplays()
      : [];
  const nativeMetrics =
    platform === "win32" && typeof driver?.displayMetrics === "function"
      ? driver.displayMetrics()
      : null;
  const physicalBounds = compositor
    ? logicalBounds
    : inferPhysicalBounds(primary, screen, nativeMetrics);

  let electronCursor = null;
  let electronPhysCursor = null;
  if (!compositor && typeof screen?.getCursorScreenPoint === "function") {
    try {
      electronCursor = screen.getCursorScreenPoint();
      if (electronCursor && typeof screen?.dipToScreenPoint === "function")
        electronPhysCursor = screen.dipToScreenPoint(electronCursor);
    } catch {
      electronCursor = null;
    }
  }
  let nativeCursor = null;
  if (platform === "win32" && typeof driver?.cursorPos === "function") {
    try {
      nativeCursor = driver.cursorPos();
    } catch {
      nativeCursor = null;
    }
  }

  const coordinateSpace = compositor
    ? "logical"
    : detectCoordinateSpace({
        platform,
        scaleFactor,
        logicalBounds,
        physicalBounds,
        electronCursor,
        electronPhysCursor,
        nativeCursor,
        nativeMetrics,
      });

  const activeMoveBounds =
    coordinateSpace === "physical" ? physicalBounds : logicalBounds;
  const scaleX = physicalBounds.width / Math.max(1, logicalBounds.width);
  const scaleY = physicalBounds.height / Math.max(1, logicalBounds.height);
  const dpi = nativeMetrics?.dpi || Math.round(scaleFactor * 96);

  function dipToMovePoint(dip) {
    const rounded = point(dip.x, dip.y);
    if (coordinateSpace === "logical" || platform !== "win32" || compositor)
      return inside(logicalBounds, rounded)
        ? clampPoint(logicalBounds, rounded)
        : rounded;
    let phys;
    if (typeof screen?.dipToScreenPoint === "function") {
      const mapped = screen.dipToScreenPoint(rounded);
      phys = point(mapped.x, mapped.y);
    } else {
      phys = point(
        physicalBounds.x + (rounded.x - logicalBounds.x) * scaleX,
        physicalBounds.y + (rounded.y - logicalBounds.y) * scaleY,
      );
    }
    return inside(logicalBounds, rounded)
      ? clampPoint(physicalBounds, phys)
      : phys;
  }

  function movePointToDip(movePt) {
    const rounded = point(movePt.x, movePt.y);
    if (coordinateSpace === "logical" || platform !== "win32" || compositor)
      return rounded;
    if (typeof screen?.screenToDipPoint === "function") {
      const dip = screen.screenToDipPoint(rounded);
      return point(dip.x, dip.y);
    }
    return point(
      logicalBounds.x + (rounded.x - physicalBounds.x) / scaleX,
      logicalBounds.y + (rounded.y - physicalBounds.y) / scaleY,
    );
  }

  function targetForPercent(normX, normY) {
    const nx = clamp(Number.isFinite(normX) ? normX : 0, 0, 1000);
    const ny = clamp(Number.isFinite(normY) ? normY : 0, 0, 1000);
    const logical = {
      x:
        logicalBounds.x +
        Math.min(
          logicalBounds.width - 1,
          Math.round((nx * logicalBounds.width) / 1000),
        ),
      y:
        logicalBounds.y +
        Math.min(
          logicalBounds.height - 1,
          Math.round((ny * logicalBounds.height) / 1000),
        ),
    };
    const movePoint =
      coordinateSpace === "physical"
        ? {
            x:
              physicalBounds.x +
              Math.min(
                physicalBounds.width - 1,
                Math.round((nx * physicalBounds.width) / 1000),
              ),
            y:
              physicalBounds.y +
              Math.min(
                physicalBounds.height - 1,
                Math.round((ny * physicalBounds.height) / 1000),
              ),
          }
        : logical;
    const dipAtTarget = movePointToDip(movePoint);
    return {
      logical,
      movePoint,
      dipAtTarget: inside(logicalBounds, dipAtTarget) ? dipAtTarget : logical,
    };
  }

  function uiaBounds() {
    if (platform === "win32") return physicalBounds;
    return logicalBounds;
  }

  function summary() {
    return {
      logical: `${logicalBounds.width}x${logicalBounds.height}`,
      physical: `${physicalBounds.width}x${physicalBounds.height}`,
      scaleFactor,
      scalePercent: Math.round(scaleFactor * 100),
      dpi,
      coordinateSpace,
      monitors: allDisplays.length || 1,
      bounds: { ...logicalBounds },
      physicalBounds: { ...physicalBounds },
      workArea: { ...workArea },
      scaleX,
      scaleY,
    };
  }

  return {
    platform,
    logicalBounds,
    physicalBounds,
    activeMoveBounds,
    workArea,
    scaleFactor,
    scaleX,
    scaleY,
    dpi,
    coordinateSpace,
    monitors: allDisplays.length || 1,
    dipToMovePoint,
    movePointToDip,
    targetForPercent,
    uiaBounds,
    summary,
  };
}

module.exports = {
  calibrateDisplay,
  inferPhysicalBounds,
  detectCoordinateSpace,
};
