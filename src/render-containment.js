// Optional, local-only CSS rendering containment for far off-screen mounted
// conversation turns. Never alters DOM structure, never touches active editors,
// and restores original inline styles whenever suspended or disabled.

const INTERACTIVE_SELECTOR = 'textarea, input, [contenteditable="true"], .ProseMirror';

export function createRenderContainment({ window: win, getContainers, marginFactor = 1.5 }) {
  const doc = win.document;
  let enabled = false;
  let suspended = false;
  let disposed = false;
  let frameId = 0;
  const applied = new Map();

  function restoreNode(node, saved) {
    if (!node?.style) return;
    if (saved.contentVisibility.value) {
      node.style.setProperty("content-visibility", saved.contentVisibility.value, saved.contentVisibility.priority);
    } else {
      node.style.removeProperty("content-visibility");
    }
    if (saved.intrinsicSize.value) {
      node.style.setProperty("contain-intrinsic-block-size", saved.intrinsicSize.value, saved.intrinsicSize.priority);
    } else {
      node.style.removeProperty("contain-intrinsic-block-size");
    }
  }

  function restoreAll() {
    for (const [node, saved] of applied) {
      restoreNode(node, saved);
    }
    applied.clear();
  }

  function applyNode(node, height) {
    if (!applied.has(node)) {
      applied.set(node, {
        contentVisibility: {
          value: node.style.getPropertyValue("content-visibility"),
          priority: node.style.getPropertyPriority("content-visibility")
        },
        intrinsicSize: {
          value: node.style.getPropertyValue("contain-intrinsic-block-size"),
          priority: node.style.getPropertyPriority("contain-intrinsic-block-size")
        }
      });
    }
    const intrinsicHeight = Math.max(48, Math.round(height || 0));
    node.style.setProperty("content-visibility", "auto");
    node.style.setProperty("contain-intrinsic-block-size", `auto ${intrinsicHeight}px`);
  }

  function refresh() {
    frameId = 0;
    if (disposed || !enabled || suspended) {
      restoreAll();
      return;
    }
    const viewportHeight = Math.max(200, win.innerHeight || doc.documentElement?.clientHeight || 800);
    const margin = viewportHeight * marginFactor;
    const minTop = -margin;
    const maxBottom = viewportHeight + margin;
    const activeElement = doc.activeElement;
    const containers = (typeof getContainers === "function" ? getContainers() : []) || [];
    const currentSet = new Set();

    for (const node of containers) {
      if (!node || !node.isConnected || !node.style || typeof node.getBoundingClientRect !== "function") continue;
      currentSet.add(node);
      if (activeElement && (node === activeElement || node.contains?.(activeElement))) {
        if (applied.has(node)) { restoreNode(node, applied.get(node)); applied.delete(node); }
        continue;
      }
      if (typeof node.querySelector === "function" && node.querySelector(INTERACTIVE_SELECTOR)) {
        if (applied.has(node)) { restoreNode(node, applied.get(node)); applied.delete(node); }
        continue;
      }
      const rect = node.getBoundingClientRect();
      const nearViewport = rect.bottom >= minTop && rect.top <= maxBottom;
      if (nearViewport || rect.height <= 0) {
        if (applied.has(node)) { restoreNode(node, applied.get(node)); applied.delete(node); }
      } else {
        applyNode(node, rect.height);
      }
    }

    for (const [node, saved] of [...applied.entries()]) {
      if (!currentSet.has(node) || !node.isConnected) {
        restoreNode(node, saved);
        applied.delete(node);
      }
    }
  }

  function schedule() {
    if (disposed || !enabled || suspended || frameId) return;
    if (typeof win.requestAnimationFrame === "function") {
      frameId = win.requestAnimationFrame(refresh);
    } else {
      frameId = win.setTimeout(refresh, 16);
    }
  }

  function cancelFrame() {
    if (!frameId) return;
    if (typeof win.cancelAnimationFrame === "function") win.cancelAnimationFrame(frameId);
    else win.clearTimeout(frameId);
    frameId = 0;
  }

  function attachListeners() {
    win.addEventListener("scroll", schedule, true);
    win.addEventListener("resize", schedule, { passive: true });
  }

  function detachListeners() {
    win.removeEventListener("scroll", schedule, true);
    win.removeEventListener("resize", schedule);
  }

  return {
    configure(nextEnabled) {
      if (disposed) return;
      const flag = Boolean(nextEnabled);
      if (flag === enabled) {
        if (flag && !suspended) refresh();
        return;
      }
      enabled = flag;
      if (enabled) {
        attachListeners();
        if (!suspended) refresh();
      } else {
        cancelFrame();
        detachListeners();
        restoreAll();
      }
    },
    setSuspended(nextSuspended) {
      if (disposed) return;
      const flag = Boolean(nextSuspended);
      if (flag === suspended) return;
      suspended = flag;
      if (suspended) {
        cancelFrame();
        restoreAll();
      } else if (enabled) {
        refresh();
      }
    },
    refresh,
    appliedCount: () => applied.size,
    dispose() {
      if (disposed) return;
      disposed = true;
      enabled = false;
      suspended = false;
      cancelFrame();
      detachListeners();
      restoreAll();
    }
  };
}
