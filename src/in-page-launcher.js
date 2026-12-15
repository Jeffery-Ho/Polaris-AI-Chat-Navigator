import { createPointerDragLifecycle } from "./pointer-drag-lifecycle.js";

const LAUNCHER_ID = "polaris-sidepanel-launcher";
const LAUNCHER_DISMISS_KEY = "polaris-launcher-dismissed";
const LAUNCHER_POSITION_KEY = "polaris-launcher-position";
const LAUNCHER_HINT_THRESHOLD = 3;
const LAUNCHER_VIEWPORT_MARGIN = 8;
const DEFAULT_LAUNCHER_POSITION = Object.freeze({ right: 16, bottom: 84 });

function normalizePosition(value) {
  const right = Number(value?.right);
  const bottom = Number(value?.bottom);
  if (!Number.isFinite(right) || !Number.isFinite(bottom)) return null;
  return {
    right: Math.max(LAUNCHER_VIEWPORT_MARGIN, Math.round(right)),
    bottom: Math.max(LAUNCHER_VIEWPORT_MARGIN, Math.round(bottom))
  };
}

export function createInPageLauncher({ window: win, chrome, locale, onOpen, onDismiss, onOpenFallback }) {
  const doc = win.document;
  const label = (zh, en) => (locale === "zh" ? zh : en);
  const dragLifecycle = createPointerDragLifecycle({ threshold: 4 });
  let host = null;
  let enabled = true;
  let dismissed = false;
  let sidepanelOpen = false;
  let hasConversation = false;
  let headingCount = 0;
  let turnCount = 0;
  let retainedCount = 0;
  let offscreenCount = 0;
  let theme = "light";
  let allowed = true;
  let disposed = false;
  let position = null;
  let suppressNextClick = false;
  let suppressClickTimer = 0;
  let fontLoaded = false;

  function ensureBrandFont() {
    if (fontLoaded || typeof win.FontFace !== "function" || !doc.fonts?.add) return;
    const fontUrl = chrome.runtime?.getURL?.("fonts/Lora-SemiBoldItalic-Latin.woff2");
    if (!fontUrl) return;
    fontLoaded = true;
    try {
      const face = new win.FontFace("Polaris Lora", `url(${fontUrl}) format("woff2")`, {
        style: "italic",
        weight: "600"
      });
      doc.fonts.add(face);
      void face.load().catch(() => {});
    } catch {}
  }

  function formatMetrics() {
    const parts = [];
    if (turnCount > 0) parts.push(label(`${turnCount} 问`, `${turnCount} turns`));
    parts.push(label(`${headingCount} 节`, `${headingCount} sections`));
    if (retainedCount > 0) parts.push(label(`已存 ${retainedCount}`, `${retainedCount} saved`));
    else if (offscreenCount > 0) parts.push(label(`优化 ${offscreenCount}`, `${offscreenCount} optimized`));
    return parts.join(" · ");
  }

  function clampPosition(next, node = host) {
    const rect = node?.getBoundingClientRect?.();
    const width = rect?.width > 0 ? rect.width : (node?.offsetWidth || 120);
    const height = rect?.height > 0 ? rect.height : (node?.offsetHeight || 36);
    const viewportWidth = Math.max(width + LAUNCHER_VIEWPORT_MARGIN * 2, win.innerWidth || doc.documentElement?.clientWidth || 1280);
    const viewportHeight = Math.max(height + LAUNCHER_VIEWPORT_MARGIN * 2, win.innerHeight || doc.documentElement?.clientHeight || 800);
    const maxRight = Math.max(LAUNCHER_VIEWPORT_MARGIN, viewportWidth - width - LAUNCHER_VIEWPORT_MARGIN);
    const maxBottom = Math.max(LAUNCHER_VIEWPORT_MARGIN, viewportHeight - height - LAUNCHER_VIEWPORT_MARGIN);
    return {
      right: Math.max(LAUNCHER_VIEWPORT_MARGIN, Math.min(maxRight, Math.round(next.right))),
      bottom: Math.max(LAUNCHER_VIEWPORT_MARGIN, Math.min(maxBottom, Math.round(next.bottom)))
    };
  }

  function applyPosition(node = host, override = null) {
    if (!node) return;
    const target = override || position;
    if (!target) {
      node.style.removeProperty("right");
      node.style.removeProperty("bottom");
      return;
    }
    const clamped = clampPosition(target, node);
    node.style.right = `${clamped.right}px`;
    node.style.bottom = `${clamped.bottom}px`;
  }

  const ready = (async () => {
    try {
      const storedPosition = await chrome.storage?.local?.get?.(LAUNCHER_POSITION_KEY);
      position = normalizePosition(storedPosition?.[LAUNCHER_POSITION_KEY]);
      if (!onDismiss) {
        const storedDismiss = await chrome.storage?.local?.get?.(LAUNCHER_DISMISS_KEY);
        dismissed = Boolean(storedDismiss?.[LAUNCHER_DISMISS_KEY]);
      }
    } catch {
      dismissed = false;
    }
    try {
      const status = await chrome.runtime?.sendMessage?.({ type: "POLARIS_SIDEPANEL_STATUS" });
      if (status?.ok) sidepanelOpen = Boolean(status.open);
    } catch {}
    sync();
  })();

  function armClickSuppression() {
    suppressNextClick = true;
    win.clearTimeout(suppressClickTimer);
    suppressClickTimer = win.setTimeout(() => {
      suppressNextClick = false;
      suppressClickTimer = 0;
    }, 0);
  }

  function finishDrag(persistPosition, reason) {
    const result = dragLifecycle.finish({ persistPosition, reason });
    if (!result) return;
    const { drag } = result;
    host?.classList.remove("is-dragging");
    if (!drag.didDrag) return;
    armClickSuppression();
    if (result.persistPosition && drag.currentPosition) {
      position = clampPosition(drag.currentPosition);
      applyPosition();
      try {
        void chrome.storage?.local?.set?.({ [LAUNCHER_POSITION_KEY]: position });
      } catch {}
    } else {
      applyPosition();
    }
  }

  function handlePointerMove(event) {
    const movement = dragLifecycle.move(event);
    if (!movement) return;
    const { drag, deltaX, deltaY, didStart } = movement;
    if (!drag.didDrag) return;
    if (didStart) {
      host?.classList.add("is-dragging");
    }
    drag.currentPosition = clampPosition({
      right: drag.startPosition.right - deltaX,
      bottom: drag.startPosition.bottom - deltaY
    });
    applyPosition(host, drag.currentPosition);
    if (event.cancelable) event.preventDefault();
  }

  function handlePointerUp(event) {
    if (!dragLifecycle.active || dragLifecycle.active.pointerId !== event.pointerId) return;
    finishDrag(true, "pointerup");
  }

  function handlePointerCancel(event) {
    if (!dragLifecycle.active || dragLifecycle.active.pointerId !== event.pointerId) return;
    finishDrag(false, "pointercancel");
  }

  function handleWindowBlur() {
    if (dragLifecycle.active) finishDrag(false, "window-blur");
  }

  function handleWindowResize() {
    if (host && position) {
      position = clampPosition(position);
      applyPosition();
    }
  }

  win.addEventListener("pointermove", handlePointerMove, { passive: false });
  win.addEventListener("pointerup", handlePointerUp);
  win.addEventListener("pointercancel", handlePointerCancel);
  win.addEventListener("blur", handleWindowBlur);
  win.addEventListener("resize", handleWindowResize, { passive: true });

  function removeHost() {
    if (dragLifecycle.active) finishDrag(false, "host-removed");
    host?.remove();
    host = null;
  }

  function buildHost() {
    if (host?.isConnected || !doc.body) return host;
    const node = doc.createElement("div");
    node.id = LAUNCHER_ID;
    node.className = "polaris-launcher";
    node.dataset.pageTheme = theme === "dark" ? "dark" : "light";

    node.addEventListener("click", (event) => {
      if (!suppressNextClick) return;
      suppressNextClick = false;
      win.clearTimeout(suppressClickTimer);
      suppressClickTimer = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { capture: true });

    node.addEventListener("pointerdown", (event) => {
      if (disposed || dragLifecycle.active) return;
      if (event.isPrimary === false || (event.pointerType === "mouse" && event.button !== 0)) return;
      const rect = node.getBoundingClientRect?.();
      const startPosition = rect && (rect.width > 0 || rect.height > 0)
        ? clampPosition({
            right: (win.innerWidth || doc.documentElement?.clientWidth || 1280) - rect.right,
            bottom: (win.innerHeight || doc.documentElement?.clientHeight || 800) - rect.bottom
          }, node)
        : (position ? clampPosition(position, node) : { ...DEFAULT_LAUNCHER_POSITION });
      dragLifecycle.begin({
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startPosition,
        currentPosition: startPosition
      });
    });

    const openButton = doc.createElement("button");
    openButton.type = "button";
    openButton.className = "polaris-launcher-open";
    openButton.setAttribute("aria-label", label("打开 Polaris 侧边栏目录", "Open Polaris sidepanel outline"));
    openButton.title = label("点击打开 Polaris 侧边栏，拖动可调整位置", "Click to open Polaris sidepanel · Drag to move");

    const icon = doc.createElement("img");
    icon.className = "polaris-launcher-icon";
    icon.src = chrome.runtime?.getURL?.("icons/gpt-voyager-icon-96.png") || "";
    icon.alt = "";
    icon.width = 18;
    icon.height = 18;

    const brand = doc.createElement("span");
    brand.className = "polaris-launcher-brand polaris-wordmark";
    brand.textContent = "Polaris";

    const metrics = doc.createElement("span");
    metrics.className = "polaris-launcher-metrics";
    openButton.append(icon, brand, metrics);

    openButton.addEventListener("click", async () => {
      try {
        const result = await onOpen?.();
        if (result?.ok) {
          sidepanelOpen = true;
          sync();
          return;
        }
      } catch {}
      onOpenFallback?.(openButton);
    });

    const closeButton = doc.createElement("button");
    closeButton.type = "button";
    closeButton.className = "polaris-launcher-dismiss";
    closeButton.setAttribute("aria-label", label("隐藏此快捷入口", "Hide launcher"));
    closeButton.title = label("隐藏此快捷入口", "Hide launcher");
    const closeSvg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    closeSvg.setAttribute("viewBox", "0 0 24 24");
    closeSvg.setAttribute("aria-hidden", "true");
    const closePath = doc.createElementNS("http://www.w3.org/2000/svg", "path");
    closePath.setAttribute("d", "M6 6l12 12M18 6 6 18");
    closeSvg.appendChild(closePath);
    closeButton.appendChild(closeSvg);
    closeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      if (onDismiss) {
        enabled = false;
        removeHost();
        onDismiss();
      } else {
        dismissed = true;
        removeHost();
        try {
          void chrome.storage?.local?.set?.({ [LAUNCHER_DISMISS_KEY]: true });
        } catch {}
      }
    });

    node.append(openButton, closeButton);
    doc.body.appendChild(node);
    host = node;
    applyPosition(host);
    return host;
  }

  function sync() {
    if (disposed) return;
    const visible = enabled && !dismissed && !sidepanelOpen && allowed && hasConversation && headingCount >= LAUNCHER_HINT_THRESHOLD;
    if (!visible) {
      removeHost();
      return;
    }
    ensureBrandFont();
    const node = buildHost();
    if (!node) return;
    node.dataset.pageTheme = theme === "dark" ? "dark" : "light";
    applyPosition(node);
    const metricsNode = node.querySelector(".polaris-launcher-metrics");
    if (metricsNode) metricsNode.textContent = formatMetrics();
  }

  return {
    ready,
    update({
      hasConversation: nextHasConversation,
      headingCount: nextHeadingCount,
      turnCount: nextTurnCount,
      retainedCount: nextRetainedCount,
      offscreenCount: nextOffscreenCount,
      theme: nextTheme,
      allowed: nextAllowed,
      enabled: nextEnabled
    } = {}) {
      if (typeof nextHasConversation === "boolean") hasConversation = nextHasConversation;
      if (Number.isFinite(nextHeadingCount)) headingCount = nextHeadingCount;
      if (Number.isFinite(nextTurnCount)) turnCount = Math.max(0, nextTurnCount);
      if (Number.isFinite(nextRetainedCount)) retainedCount = Math.max(0, nextRetainedCount);
      if (Number.isFinite(nextOffscreenCount)) offscreenCount = Math.max(0, nextOffscreenCount);
      if (nextTheme === "dark" || nextTheme === "light") theme = nextTheme;
      if (typeof nextAllowed === "boolean") allowed = nextAllowed;
      if (typeof nextEnabled === "boolean") enabled = nextEnabled;
      sync();
    },
    setSidepanelOpen(open) {
      sidepanelOpen = Boolean(open);
      sync();
    },
    dispose() {
      disposed = true;
      win.clearTimeout(suppressClickTimer);
      win.removeEventListener("pointermove", handlePointerMove);
      win.removeEventListener("pointerup", handlePointerUp);
      win.removeEventListener("pointercancel", handlePointerCancel);
      win.removeEventListener("blur", handleWindowBlur);
      win.removeEventListener("resize", handleWindowResize);
      removeHost();
    }
  };
}
