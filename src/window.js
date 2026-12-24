import { showImagePreview } from "./image-preview.js";
import { createBackIcon, createPageNavigation } from "./sidepanel-navigation.js";
import { billingAllowsIndex, billingAllowsPlatform } from "./billing-access.js";
import { normalizeHistoryMode } from "./history-mode.js";
import { createSidepanelBilling } from "./sidepanel-billing.js";
import { createI18n } from "./i18n.js";
import { createSidepanelChapterReader } from "./sidepanel-chapter-reader.js";
import { createSidepanelConversationExport } from "./sidepanel-conversation-export.js";
import { matchesSearch } from "./window-search.js";
import { bindSearchInput } from "./search-input.js";
import { sendRuntimeMessage } from "./runtime-message.js";
import { createMarkerListReconciler } from "./marker-list-reconciler.js";
import { createMarkerStreamingIndicator } from "./marker-motion-suppression.js";
import { createSidepanelReleaseNotice, storeRatingUrl } from "./sidepanel-release-notice.js";
import { chapterAncestors } from "./sidepanel-chapter-state.js";
import { didWindowConversationChange } from "./window-source-state.js";
import { releaseNotesForUpdate } from "./release-notes.js";
import { SUPPORTED_PLATFORMS, createPlatformLinks, rememberPlatform } from "./supported-platforms.js";
import { createSidepanelOnboarding } from "./sidepanel-onboarding.js";
import { createSidepanelPlatformMenu } from "./sidepanel-platform-menu.js";
import { createVirtualList } from "./virtual-list.js";
import { createSidepanelConversationStatus } from "./sidepanel-conversation-status.js";

const RELEASE_NOTES_URL = "https://polaris-ai.work/release-notes/";
const PINNED_MARKERS_STORAGE_KEY = "polaris-pinned-markers";
const POSITIVE_ACTIONS_STORAGE_KEY = "polaris-positive-actions";
const RATING_JUMP_THRESHOLD = 10;
const RATING_EXPORT_THRESHOLD = 2;
const FREE_PIN_LIMIT_PER_ROUTE = 3;

export function initializeSidepanel() {
  const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";
  const root = document.getElementById("polaris-window");
  const { locale, t } = createI18n();
  let dismissPreview;
  let billingPage = null;
  let billingOrigin = null;
  const billing = createSidepanelBilling({ document, chrome, locale, onChange: () => render(),
    onPlatformEnabled: platform => { void platformMenu.switchTo(platform); },
    onOpenPage(page) {
      platformMenu.close();
      billingOrigin = { scrollY: window.scrollY, focus: document.activeElement };
      billingPage = page;
      document.body.classList.add("billing-open");
      root.hidden = true;
      root.inert = true;
      scrollControls.hidden = true;
      root.after(page);
      window.scrollTo({ top: 0, behavior: "auto" });
    },
    onClosePage() {
      const origin = billingOrigin;
      billingPage = null; billingOrigin = null;
      document.body.classList.remove("billing-open");
      root.hidden = false; root.inert = false; scrollControls.hidden = false;
      render();
      // The reader stays mounted; reconcile new entitlements before restoring position.
      window.scrollTo({ top: origin?.scrollY || 0, behavior: "auto" });
      if (origin?.focus?.isConnected) origin.focus.focus({ preventScroll: true });
      else if (origin?.focus?.dataset.settingsFocus) root.querySelector(`[data-settings-focus="${origin.focus.dataset.settingsFocus}"]`)?.focus({ preventScroll: true });
      else if (origin?.focus?.classList.contains("window-platform")) root.querySelector(".window-platform")?.focus({ preventScroll: true });
      else if (origin?.focus?.classList.contains("window-pro-button")) root.querySelector(".window-pro-button")?.focus({ preventScroll: true });
      updateScrollControls();
    }
  });
  const settingsDestinations = ["preferences", "license", "help", "feedback", "updates", "about"];
  const supportedPlatforms = SUPPORTED_PLATFORMS;
  const state = {
    snapshot: null,
    activeTab: "navigation",
    previousContentTab: "navigation",
    settingsPage: "menu",
    settingsScrollByPage: new Map(),
    settingsReturnPage: "",
    returnScrollY: 0,
    returnFocusTarget: "",
    markerQuery: "",
    searchScope: "all",
    chaptersOnlyPinned: false,
    searchOccurrenceIndex: 0,
    pinnedByRoute: {},
    positiveActions: { jumps: 0, exports: 0, dismissedAt: 0 },
    fullSearch: { key: "", items: [], total: 0, totalOccurrences: 0, hasMore: false, loading: false, failed: false },
    chapterQuery: "",
    chaptersStatus: "idle",
    treeChapters: [],
    sourceTabId: null,
    lastUsedPlatform: "",
    routeKey: "",
    navigationScrollY: 0,
    pendingMakerScrollY: null,
    pendingModeTarget: "",
    retainedReading: null,
    isChangingMode: false,
    longChatQuota: null,
    pinLimitRoute: "",
    dismissedLongChatPromptRoutes: new Set()
  };

  function pinnedSetForRoute(routeKey = state.routeKey) {
    const list = routeKey ? state.pinnedByRoute?.[routeKey] : null;
    return new Set(Array.isArray(list) ? list : []);
  }

  function isMarkerPinned(markerKey, routeKey = state.routeKey) {
    return Boolean(markerKey && pinnedSetForRoute(routeKey).has(markerKey));
  }

  function persistLocalPreference(key, value) {
    try {
      chrome.storage?.local?.set?.({ [key]: value })?.catch?.(() => {});
    } catch {
      // Ignore transient storage errors.
    }
  }

  function togglePinnedMarker(markerKey, routeKey = state.routeKey) {
    if (!markerKey || !routeKey) return;
    const next = { ...(state.pinnedByRoute || {}) };
    const set = new Set(Array.isArray(next[routeKey]) ? next[routeKey] : []);
    if (set.has(markerKey)) {
      set.delete(markerKey);
      if (state.pinLimitRoute === routeKey) state.pinLimitRoute = "";
    } else {
      const view = billing.getView();
      if (view?.available && view.fullAccess !== true && set.size >= FREE_PIN_LIMIT_PER_ROUTE) {
        state.pinLimitRoute = routeKey;
        render();
        return;
      }
      set.add(markerKey);
    }
    if (set.size) {
      delete next[routeKey];
      next[routeKey] = [...set];
      const routes = Object.keys(next);
      while (routes.length > 40) delete next[routes.shift()];
    } else {
      delete next[routeKey];
    }
    state.pinnedByRoute = next;
    persistLocalPreference(PINNED_MARKERS_STORAGE_KEY, next);
    render();
  }

  function recordPositiveAction(kind) {
    const prev = state.positiveActions || { jumps: 0, exports: 0, dismissedAt: 0 };
    const next = {
      jumps: prev.jumps + (kind === "jump" ? 1 : 0),
      exports: prev.exports + (kind === "export" ? 1 : 0),
      dismissedAt: prev.dismissedAt || 0
    };
    state.positiveActions = next;
    persistLocalPreference(POSITIVE_ACTIONS_STORAGE_KEY, next);
    if (!next.dismissedAt && (next.jumps === RATING_JUMP_THRESHOLD || next.exports === RATING_EXPORT_THRESHOLD)) {
      render();
    }
  }

  function shouldShowRatingNudge(snapshot) {
    const stats = state.positiveActions || {};
    if (stats.dismissedAt || !snapshot?.hasConversation) return false;
    return Number(stats.jumps) >= RATING_JUMP_THRESHOLD || Number(stats.exports) >= RATING_EXPORT_THRESHOLD;
  }

  function renderRatingNudge() {
    const banner = element("aside", "rating-nudge");
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", locale === "zh" ? "评价推荐" : "Rate Polaris");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "rating-nudge-icon");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const star = document.createElementNS(icon.namespaceURI, "path");
    star.setAttribute("d", "M12 2.75l2.84 5.76 6.36.92-4.6 4.48 1.09 6.34L12 17.26 6.31 20.25 7.4 13.91 2.8 9.43l6.36-.92L12 2.75Z");
    icon.append(star);
    const copy = element("p", "rating-nudge-copy", locale === "zh"
      ? "喜欢 Polaris？花几秒评个分，对我们非常重要！"
      : "Love Polaris? A quick rating makes a huge difference!");
    const rateLink = element("a", "rating-nudge-cta", locale === "zh" ? "立即评分 →" : "Rate Now →");
    rateLink.href = storeRatingUrl(navigator, chrome.runtime);
    rateLink.target = "_blank";
    rateLink.rel = "noopener noreferrer";
    rateLink.addEventListener("click", () => {
      state.positiveActions = { ...state.positiveActions, dismissedAt: Date.now() };
      persistLocalPreference(POSITIVE_ACTIONS_STORAGE_KEY, state.positiveActions);
      render();
    });
    const dismiss = element("button", "rating-nudge-close", "×");
    dismiss.type = "button";
    dismiss.title = locale === "zh" ? "关闭评分提醒" : "Dismiss rating reminder";
    dismiss.setAttribute("aria-label", dismiss.title);
    dismiss.addEventListener("click", () => {
      state.positiveActions = { ...state.positiveActions, dismissedAt: Date.now() };
      persistLocalPreference(POSITIVE_ACTIONS_STORAGE_KEY, state.positiveActions);
      render();
    });
    banner.append(icon, copy, dismiss, rateLink);
    return banner;
  }

  function loadLocalPreferences() {
    if (typeof chrome === "undefined" || typeof chrome.storage?.local?.get !== "function") return;
    Promise.resolve(chrome.storage.local.get([PINNED_MARKERS_STORAGE_KEY, POSITIVE_ACTIONS_STORAGE_KEY])).then((stored) => {
      if (!stored || typeof stored !== "object") return;
      let changed = false;
      if (stored[PINNED_MARKERS_STORAGE_KEY] && typeof stored[PINNED_MARKERS_STORAGE_KEY] === "object") {
        state.pinnedByRoute = stored[PINNED_MARKERS_STORAGE_KEY];
        changed = true;
      }
      if (stored[POSITIVE_ACTIONS_STORAGE_KEY] && typeof stored[POSITIVE_ACTIONS_STORAGE_KEY] === "object") {
        const s = stored[POSITIVE_ACTIONS_STORAGE_KEY];
        state.positiveActions = {
          jumps: Number(s.jumps) || 0,
          exports: Number(s.exports) || 0,
          dismissedAt: Number(s.dismissedAt) || 0
        };
        changed = true;
      }
      if (changed && state.snapshot) render();
    }).catch(() => {});
  }
  const platformMenu = createSidepanelPlatformMenu({ document, chrome, locale,
    getView: () => billing.getView(), getPlatform: () => activePlatform(state.snapshot)?.key,
    onManage: () => billing.open("platforms"),
    onRestricted: platform => billing.open("platform-access", { platform: platform.key }),
    onUpgrade: () => billing.open()
  });
  const markerStreamingIndicator = createMarkerStreamingIndicator({
    setActive(marker, isActive) {
      marker.classList.toggle("is-streaming", isActive);
    }
  });
  const windowMarkerListReconciler = createMarkerListReconciler({
    createRow: renderMarker,
    updateRow: updateWindowMarker
  });
  const chapterReader = createSidepanelChapterReader({
    document, locale,
    async onLoadChapter(markerKey, format = "blocks") {
      if (state.retainedReading?.markerKey === markerKey) return format === "text"
        ? { text: state.retainedReading.contents.map(part => part.text || "").join("\n\n") }
        : { contents: state.retainedReading.contents };
      const routeKey = state.routeKey; const tab = state.sourceTabId;
      const generation = state.snapshot?.conversationIndex?.generation;
      const result = await chrome.runtime.sendMessage({ type: "POLARIS_WINDOW_COMMAND", command: "get-index-chapter", markerKey, format,
        expectedTabId: tab, expectedRouteKey: routeKey, generation, expectResult: true });
      if (state.routeKey !== routeKey || state.sourceTabId !== tab || state.snapshot?.conversationIndex?.generation !== generation || !result?.ok) throw new Error("Source unavailable");
      if (format === "blocks" && result.revision !== state.snapshot?.conversationIndex?.revision) throw new Error("Source updated");
      return result;
    },
    onQueryChange(query) {
      state.chapterQuery = query;
      const input = root.querySelector(".window-search input");
      if (input) input.value = query;
    },
    async onCopy(text) {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
    },
    isPinned: (key) => isMarkerPinned(key),
    onTogglePin: (key) => togglePinnedMarker(key),
    async onLocate(markerKey) {
      if (state.snapshot?.conversationIndex) return locateIndexed(markerKey, "jump-to-chapter");
      const response = await chrome.runtime.sendMessage({
        type: "POLARIS_WINDOW_COMMAND", command: "jump-to-chapter", markerKey,
        expectedTabId: state.sourceTabId, expectedRouteKey: state.routeKey,
        generation: state.snapshot?.conversationIndex?.generation, expectResult: true
      });
      if (!response?.ok) {
        if (state.snapshot?.conversationIndex) { showIndexNotice(response?.reason); return; }
        throw new Error("Source unavailable");
      }
      recordPositiveAction("jump");
    }
  });
  const conversationExport = createSidepanelConversationExport({ document, locale, appName: chrome.i18n.getMessage("extName"),
    hasUnlimitedExports: () => billing.getView()?.fullAccess === true,
    getPriceLabel: () => billing.formatPrice(),
    onCheckout: () => billing.startCheckout(),
    onUpgrade: () => billing.open("upgrade"),
    onConsumeProAction: kind => chrome.runtime.sendMessage({ type: "POLARIS_BILLING", action: "pro-action-consume", kind }),
    onPositiveAction: () => recordPositiveAction("export"),
    async onQuota() {
      const result = await chrome.runtime.sendMessage({ type: "POLARIS_BILLING", action: "export-quota" });
      if (!result?.ok) throw new Error("Quota unavailable");
      const { unlimited, completed, limit, resetAt } = result.quota;
      return { locked: !unlimited && completed >= limit, resetAt };
    },
    onDownload: fields => chrome.runtime.sendMessage({ type: "POLARIS_BILLING", action: "export-file", ...fields }),
    async onRead({ pinnedOnly = false } = {}) {
      const routeKey = state.routeKey; const tabId = state.sourceTabId;
      const generation = state.snapshot?.conversationIndex?.generation;
      const selectedMarkerKeys = pinnedOnly ? [...pinnedSetForRoute(routeKey)] : null;
      const result = await chrome.runtime.sendMessage({ type: "POLARIS_WINDOW_COMMAND", command: "get-conversation-export",
        expectedTabId: tabId, expectedRouteKey: routeKey, generation,
        ...(selectedMarkerKeys ? { selectedMarkerKeys } : {}), expectResult: true });
      if (!result?.ok || state.sourceTabId !== tabId || state.routeKey !== routeKey
        || state.snapshot?.conversationIndex?.generation !== generation) throw new Error("Source unavailable");
      return result;
    }
  });
  const conversationStatus = createSidepanelConversationStatus({ document, locale,
    onChange: () => render(),
    onRetry: () => send({ command: "retry-conversation-index", expectedTabId: state.sourceTabId,
      expectedRouteKey: state.routeKey, generation: state.snapshot?.conversationIndex?.generation }),
    onResume: () => send({ command: "resume-conversation-backfill", expectedTabId: state.sourceTabId,
      expectedRouteKey: state.routeKey, generation: state.snapshot?.conversationIndex?.generation }),
    onPreferences: () => { openSettings(); openSettingsPage("preferences"); }
  });
  let sourceRetryTimer = 0;
  let virtualMarkers = null;
  let virtualMarkerElement = null;
  let searchTimer = 0;
  let noticeTimer = 0;
  let locateSequence = 0;
  const scrollControls = createScrollControls();
  root.after(scrollControls);

  function maxWindowScrollY() {
    const scroller = document.scrollingElement || document.documentElement;
    return Math.max(0, scroller.scrollHeight - (document.documentElement.clientHeight || window.innerHeight));
  }

  function activeMakerItem() {
    const key = state.snapshot?.activeMarkerKey;
    return key ? state.snapshot?.markerItems?.find((item) => item.markerKey === key) : null;
  }

  function locateActiveMaker() {
    const item = activeMakerItem();
    if (state.activeTab !== "navigation" || !item) return;
    if (state.markerQuery) {
      state.markerQuery = "";
      render();
    }
    if (virtualMarkers) {
      virtualMarkers.scrollToKey(item.key, { focus: true });
      return;
    }
    const target = Array.from(root.querySelectorAll(".maker-list > .maker-card"))
      .find((row) => row.dataset.markerRenderKey === item.key);
    if (!target) return;
    target.focus({ preventScroll: true });
    const headerBottom = root.querySelector(".window-search-bar")?.getBoundingClientRect().bottom || 0;
    window.scrollTo({
      top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerBottom - 12),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  }

  function updateScrollControls() {
    if (billingPage) { scrollControls.hidden = true; return; }
    if (!document?.documentElement) return;
    const current = scrollControls.querySelector('[data-scroll-action="current"]');
    current.hidden = state.activeTab !== "navigation";
    current.disabled = !activeMakerItem();
    const listRow = state.activeTab === "navigation"
      ? root.querySelector('.window-body > .navigation-panel > .maker-list .maker-card')
      : state.activeTab === "chapters"
        ? root.querySelector('.window-body > .chapter-tree-reader > .chapter-tree-list .chapter-tree-node')
        : null;
    scrollControls.hidden = !listRow && !(virtualMarkers && !current.hidden && !current.disabled);
    root.classList.toggle("has-scroll-controls", !scrollControls.hidden);
    if (scrollControls.hidden) return;
    const maxScrollY = maxWindowScrollY();
    scrollControls.querySelector('[data-scroll-edge="top"]').disabled = maxScrollY <= 1 || window.scrollY <= 1;
    scrollControls.querySelector('[data-scroll-edge="bottom"]').disabled = window.scrollY >= maxScrollY - 1;
  }

  function createScrollControls() {
    const group = element("div", "window-scroll-controls");
    group.hidden = true;
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", t("scroll.label"));
    for (const edge of ["top", "current", "bottom"]) {
      const button = element("button", "window-scroll-button");
      button.type = "button";
      if (edge === "current") button.dataset.scrollAction = edge;
      else button.dataset.scrollEdge = edge;
      button.title = t(`scroll.${edge}`);
      button.setAttribute("aria-label", button.title);
      button.disabled = true;
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("fill", "none");
      icon.setAttribute("stroke", "currentColor");
      icon.setAttribute("stroke-width", "1.8");
      icon.setAttribute("stroke-linecap", "round");
      icon.setAttribute("stroke-linejoin", "round");
      icon.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", edge === "current"
        ? "M12 3v3m0 12v3M3 12h3m12 0h3M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0"
        : edge === "top" ? "M12 19V7m-5 5 5-5 5 5M5 4h14" : "M12 5v12m-5-5 5 5 5-5M5 20h14");
      icon.appendChild(path);
      button.appendChild(icon);
      button.addEventListener("click", () => {
        if (edge === "current") { locateActiveMaker(); return; }
        window.scrollTo({
          top: edge === "top" ? 0 : maxWindowScrollY(),
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
        });
      });
      group.appendChild(button);
    }
    return group;
  }

  function cancelIndexedLocation() { locateSequence++; }

  const makerPositions = new Map();

  function rememberMakerPosition() {
    if (!state.routeKey || !state.snapshot?.hasConversation) return;
    const position = state.pendingMakerScrollY ?? (state.activeTab === "navigation" ? window.scrollY
      : state.activeTab === "settings" && state.previousContentTab === "navigation" ? state.returnScrollY
      : state.navigationScrollY);
    makerPositions.set(JSON.stringify([state.sourceTabId, state.routeKey]), position);
  }

  function resetVirtualMarkers() {
    virtualMarkers?.dispose(); virtualMarkers = null; virtualMarkerElement = null;
  }

  function showIndexNotice(reason, { markerKey = "" } = {}) {
    document.querySelector('.index-notice')?.remove();
    const copies = {
      "not-mounted": ["原文尚未加载，请在页面中加载后重试。", "The original message is not loaded. Load it on the page, then try again."],
      "anchor-not-found": ["已找到消息，但暂时无法定位到这一段。", "The message was found, but this section could not be located."],
      "ambiguous-anchor": ["这条消息中有多处相同内容，暂时无法确定要跳转的位置。", "This message has several matching sections, so the exact location could not be determined."],
      "ambiguous-message": ["有多条消息包含相同内容，暂时无法确定要跳转的位置。", "Several messages have the same content, so the exact message could not be determined."],
      "target-missing": ["目录内容已更新，请重新选择要跳转的位置。", "The outline has changed. Please select the section again."],
      "source-changed": ["对话已切换，请在当前对话中重新选择目录。", "The conversation has changed. Please select a section in the current conversation."]
    };
    const copy = copies[reason] || ["暂时无法跳转，请稍后重试。", "Could not jump to this message. Please try again."];
    const notice = element("div", "index-notice");
    notice.append(element("span", "", copy[locale === "zh" ? 0 : 1]));
    notice.setAttribute("role", "status"); document.body.append(notice);
    window.clearTimeout(noticeTimer);
    if (reason === "not-mounted" && markerKey && state.activeTab === "navigation" && canSearchConversation(state.snapshot)) {
      notice.firstElementChild.textContent = locale === "zh" ? "网页原文当前未挂载，已保留的内容仍可阅读。" : "The original is not on the page. You can still read the retained content.";
      const actions = element("div", "index-notice-actions");
      const read = element("button", "secondary-button index-notice-read", locale === "zh" ? "在大纲阅读" : "Read in Outline");
      read.type = "button"; read.addEventListener("click", () => { read.disabled = true; void openRetainedMessage(markerKey).catch(() => showIndexNotice("target-missing")); });
      const close = element("button", "secondary-button", locale === "zh" ? "关闭" : "Dismiss");
      close.type = "button"; close.addEventListener("click", () => { cancelIndexedLocation(); notice.remove(); });
      actions.append(read, close); notice.append(actions);
    } else noticeTimer = window.setTimeout(() => notice.remove(), 3000);
    return notice;
  }

  async function openRetainedMessage(markerKey) {
    const requestId = ++locateSequence;
    const tab = state.sourceTabId; const route = state.routeKey;
    const generation = state.snapshot?.conversationIndex?.generation;
    const result = await chrome.runtime.sendMessage({ type: "POLARIS_WINDOW_COMMAND", command: "read-retained-message", markerKey,
      expectedTabId: tab, expectedRouteKey: route, generation, expectResult: true });
    if (requestId !== locateSequence || state.sourceTabId !== tab || state.routeKey !== route || state.snapshot?.conversationIndex?.generation !== generation) return;
    document.querySelector(".index-notice")?.remove();
    if (!result?.ok || result.generation !== generation || !result.chapter) { showIndexNotice("target-missing"); return; }
    state.retainedReading = result.chapter;
    state.chapterQuery = "";
    state.pendingModeTarget = "";
    changeContentMode("chapters");
  }

  async function locateIndexed(markerKey, command = "jump-to-marker") {
    cancelIndexedLocation();
    document.querySelector('.index-notice')?.remove();
    window.clearTimeout(noticeTimer); noticeTimer = 0;
    const requestId = locateSequence;
    const tab = state.sourceTabId; const route = state.routeKey;
    const generation = state.snapshot?.conversationIndex?.generation;
    const response = await chrome.runtime.sendMessage({ type: "POLARIS_WINDOW_COMMAND", command, markerKey,
      expectedTabId: tab, expectedRouteKey: route, generation, expectResult: true });
    if (requestId !== locateSequence || state.sourceTabId !== tab || state.routeKey !== route || state.snapshot?.conversationIndex?.generation !== generation) return;
    if (response?.ok) { recordPositiveAction("jump"); return; }
    if (response?.reason === "navigation-cancelled") return;
    if (response?.reason === "not-mounted" && !state.markerQuery.trim()) return;
    showIndexNotice(response?.reason, { markerKey });
  }

  function resetFullSearch() {
    window.clearTimeout(searchTimer);
    searchTimer = 0;
    state.fullSearch = { key: "", items: [], total: 0, totalOccurrences: 0, hasMore: false, loading: false, failed: false };
  }

  function requestFullSearch(append = false) {
    const index = state.snapshot?.conversationIndex;
    if (!supportsIndexedSearch(state.snapshot) || !state.markerQuery.trim()) return;
    const role = state.searchScope === "user" ? "user" : state.searchScope === "assistant" ? "assistant" : "all";
    const key = JSON.stringify([state.sourceTabId, state.routeKey, index.generation, index.revision, state.markerQuery, role]);
    if (!append && state.fullSearch.key === key) return;
    const offset = append ? state.fullSearch.items.length : 0;
    if (!append) state.searchOccurrenceIndex = 0;
    state.fullSearch = { ...state.fullSearch, key, loading: true, failed: false, ...(append ? {} : { items: [], total: 0, totalOccurrences: 0, hasMore: false }) };
    window.clearTimeout(searchTimer);
    const query = state.markerQuery;
    const route = state.routeKey; const tab = state.sourceTabId;
    searchTimer = window.setTimeout(async () => {
      try {
        const result = await chrome.runtime.sendMessage({ type: "POLARIS_WINDOW_COMMAND", command: "search-conversation", query, offset, role,
          expectedTabId: tab, expectedRouteKey: route, generation: index.generation, expectResult: true });
        if (state.fullSearch.key !== key || state.routeKey !== route || state.sourceTabId !== tab) return;
        if (result?.generation !== undefined && state.snapshot?.conversationIndex?.generation !== result.generation) return;
        if (!Array.isArray(result?.items)) {
          state.fullSearch = { ...state.fullSearch, key, loading: false, failed: !append };
          render();
          return;
        }
        state.fullSearch = { key, items: append ? [...state.fullSearch.items, ...result.items] : result.items,
          total: result.total, totalOccurrences: result.totalOccurrences || 0, hasMore: result.hasMore, loading: false, failed: false };
        render();
      } catch {
        if (state.fullSearch.key === key) { state.fullSearch = { ...state.fullSearch, loading: false, failed: !append }; render(); }
      }
    }, append ? 0 : 150);
  }

  function changeContentMode(nextTab) {
    const previousTab = state.activeTab;
    if (previousTab === nextTab) return;
    if (previousTab === "navigation") state.navigationScrollY = window.scrollY;
    state.activeTab = nextTab;
    state.isChangingMode = ["navigation", "chapters"].includes(previousTab)
      && ["navigation", "chapters"].includes(nextTab);
    render();
    state.isChangingMode = false;
    if (nextTab === "navigation") window.scrollTo({ top: state.navigationScrollY, behavior: "auto" });
  }

  function selectContentTab(key) {
    cancelIndexedLocation();
    if (state.retainedReading) {
      state.retainedReading = null;
      if (key === state.activeTab) { render(); return; }
    }
    if (key === state.activeTab) {
      if (key === "navigation") state.pendingModeTarget = "";
      return;
    }
    if (key === "chapters" && state.snapshot?.hasConversation && state.chaptersStatus !== "ready") {
      state.pendingModeTarget = "chapters";
      if (state.chaptersStatus !== "loading") requestChapters();
      return;
    }
    state.pendingModeTarget = "";
    changeContentMode(key);
  }

  function requestSourceState() {
    send({ command: "refresh-state" });
  }

  function stopSourceRetry() {
    if (!sourceRetryTimer) return;
    window.clearInterval(sourceRetryTimer);
    sourceRetryTimer = 0;
  }

  function syncSourceRetry(snapshot) {
    const shouldRetry = !snapshot || Boolean(snapshot.supportedRoute && !snapshot.hasConversation);
    if (!shouldRetry) {
      stopSourceRetry();
      return;
    }
    if (!sourceRetryTimer) {
      sourceRetryTimer = window.setInterval(requestSourceState, 1200);
    }
  }

  function startSourceObserver() {
    const refresh = () => requestSourceState();
    chrome.tabs?.onActivated?.addListener?.(refresh);
    chrome.tabs?.onUpdated?.addListener?.((_tabId, changeInfo) => {
      if (changeInfo?.url || changeInfo?.status === "loading" || changeInfo?.status === "complete") {
        refresh();
      }
    });
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refresh();
    });
  }

  function send(message) {
    sendRuntimeMessage(chrome, { type: "POLARIS_WINDOW_COMMAND", ...message });
  }

  function requestChapters() {
    state.chaptersStatus = "loading";
    send({ command: "request-chapters", expectedTabId: state.sourceTabId, expectedRouteKey: state.routeKey,
      generation: state.snapshot?.conversationIndex?.generation });
  }

  function sendReady() {
    if (typeof chrome.runtime?.connect === "function") {
      try {
        const port = chrome.runtime.connect({ name: "polaris-sidepanel" });
        if (port && typeof chrome.windows?.getCurrent === "function") {
          Promise.resolve(chrome.windows.getCurrent()).then((win) => {
            if (Number.isInteger(win?.id)) port.postMessage?.({ windowId: win.id });
          }).catch(() => {});
        }
      } catch {
        // Connect may be unavailable in test environments without port support.
      }
    }
    sendRuntimeMessage(chrome, { type: "POLARIS_WINDOW_READY", windowType: "sidepanel" });
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function activePlatform(snapshot) {
    return supportedPlatforms.find(({ key }) => key === snapshot?.platform) || null;
  }

  function createSettingsIcon() {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "currentColor");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M19.43 12.98c.04-.32.07-.65.07-.98s-.02-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.37-.31-.6-.22l-2.49 1a7.12 7.12 0 0 0-1.69-.98L14.5 2.42C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.5.42L9.12 5.07c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.08-.48 0-.6.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.08.65-.08.98s.03.66.08.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.37.31.6.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.38-2.65a7.12 7.12 0 0 0 1.69-.98l2.49 1c.23.08.48 0 .6-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7Z");
    icon.appendChild(path);
    return icon;
  }

  function applyTheme(snapshot) {
    let theme = snapshot?.theme === "dark" ? "dark" : "light";
    try {
      theme = window.matchMedia(SYSTEM_THEME_QUERY).matches ? "dark" : "light";
    } catch {
      // Use the snapshot theme if matchMedia is unavailable.
    }
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
  }

  function startThemeObserver() {
    let mediaQueryList;
    try {
      mediaQueryList = window.matchMedia(SYSTEM_THEME_QUERY);
    } catch {
      return;
    }
    const refresh = () => applyTheme(state.snapshot || {});
    if (typeof mediaQueryList.addEventListener === "function") {
      mediaQueryList.addEventListener("change", refresh);
    } else if (typeof mediaQueryList.addListener === "function") {
      mediaQueryList.addListener(refresh);
    }
  }

  function render() {
    if (billingPage) { applyTheme(state.snapshot || {}); return; }
    if (state.activeTab !== "navigation") resetVirtualMarkers();
    const snapshot = state.snapshot || { markerItems: [], hasConversation: false, supportedRoute: false };
    const isLoading = !state.snapshot;
    const existingBody = root.querySelector(":scope > .window-body");
    const activeSearch = document.activeElement?.matches?.(".window-search input")
      ? {
          selectionStart: document.activeElement.selectionStart,
          selectionEnd: document.activeElement.selectionEnd
        }
      : null;
    const focusedTab = document.activeElement?.dataset?.windowTab || "";
    const focusedSettingsControl = document.activeElement?.dataset?.settingsFocus || "";
    const focusedPlatform = document.activeElement?.classList.contains("window-platform");
    applyTheme(snapshot);
    syncSourceRetry(state.snapshot);
    if (state.activeTab !== "chapters") chapterReader?.suspend();
    const body = renderBody(snapshot, { isLoading, existingBody });
    const showReadingStatus = conversationStatus.update({ ...snapshot.conversationIndex, title: snapshot.conversationTitle || snapshot.conversationIndex?.title }, {
      key: JSON.stringify([state.sourceTabId, state.routeKey, snapshot.conversationIndex?.generation]),
      enabled: state.activeTab !== "settings" && normalizeHistoryMode(snapshot.config?.historyMode) === "loaded"
      && !snapshot.conversationAwaiting && snapshot.conversationIndex
      && billingAllowsPlatform(billing.getView(), snapshot.platform) && indexAllowedForSnapshot(snapshot)
    });
    if (showReadingStatus) {
      body.querySelector(":scope > .long-chat-prompt")?.remove();
      body.querySelector(":scope > .rating-nudge")?.remove();
      if (body.firstElementChild !== conversationStatus.element) body.prepend(conversationStatus.element);
    } else {
      conversationStatus.element.remove();
      const showLongChatPrompt = state.activeTab === "navigation" && shouldShowLongChatPrompt(snapshot);
      if (showLongChatPrompt) {
        body.querySelector(":scope > .rating-nudge")?.remove();
        const nextPrompt = renderLongChatPrompt(snapshot);
        const existingPrompt = body.querySelector(":scope > .long-chat-prompt");
        if (existingPrompt) {
          if (!existingPrompt.isEqualNode(nextPrompt)) existingPrompt.replaceWith(nextPrompt);
        } else {
          body.prepend(nextPrompt);
        }
      } else {
        body.querySelector(":scope > .long-chat-prompt")?.remove();
        const showNudge = state.activeTab === "navigation" && shouldShowRatingNudge(snapshot);
        if (showNudge) {
          const nextNudge = renderRatingNudge();
          const existingNudge = body.querySelector(":scope > .rating-nudge");
          if (existingNudge) {
            if (!existingNudge.isEqualNode(nextNudge)) existingNudge.replaceWith(nextNudge);
          } else {
            body.prepend(nextNudge);
          }
        } else {
          body.querySelector(":scope > .rating-nudge")?.remove();
        }
      }
    }
    const showPinLimit = state.activeTab !== "settings" && Boolean(state.pinLimitRoute && state.pinLimitRoute === state.routeKey)
      && billing.getView()?.available && billing.getView()?.fullAccess !== true;
    if (showPinLimit) {
      const nextPinPrompt = renderPinLimitPrompt();
      const existingPinPrompt = body.querySelector(":scope > .pin-limit-prompt");
      if (existingPinPrompt) {
        if (!existingPinPrompt.isEqualNode(nextPinPrompt)) existingPinPrompt.replaceWith(nextPinPrompt);
      } else {
        body.prepend(nextPinPrompt);
      }
    } else {
      body.querySelector(":scope > .pin-limit-prompt")?.remove();
    }
    if (shouldShowSearchProNudge(snapshot)) {
      const nextSearchNudge = renderSearchProNudge();
      const existingSearchNudge = body.querySelector(":scope > .search-pro-nudge");
      if (existingSearchNudge) {
        if (!existingSearchNudge.isEqualNode(nextSearchNudge)) existingSearchNudge.replaceWith(nextSearchNudge);
      } else {
        body.append(nextSearchNudge);
      }
    } else {
      body.querySelector(":scope > .search-pro-nudge")?.remove();
    }
    const skeletonStatus = body.querySelector(".conversation-skeleton-status");
    if (skeletonStatus) skeletonStatus.hidden = Boolean(showReadingStatus);
    const showConversationActions = state.activeTab === "chapters" && snapshot.hasConversation && !snapshot.conversationAwaiting && !showReadingStatus
      && billingAllowsPlatform(billing.getView(), snapshot.platform);
    const exportReady = Boolean(showConversationActions && !isLoading && !snapshot.loading && !snapshot.conversationLoading && !snapshot.conversationStalled
      && (!snapshot.conversationIndex || snapshot.conversationIndex.phase === "complete" && snapshot.conversationIndex.backfill?.phase !== "running"));
    conversationExport.update({ key: `${state.sourceTabId}:${state.routeKey}:${snapshot.conversationIndex?.generation || "dom"}`,
      enabled: exportReady, complete: Boolean(snapshot.conversationIndex && snapshot.conversationIndex.coverage !== "loaded"),
      pinnedCount: pinnedSetForRoute(state.routeKey).size });
    if (showConversationActions) {
      if (body.firstElementChild !== conversationExport.element) body.prepend(conversationExport.element);
    }
    else conversationExport.element.remove();
    const header = renderHeader(snapshot);
    const searchBar = renderSearch(snapshot);
    const tabsBar = renderTabs();
    const oldHeader = root.querySelector(":scope > .window-header");
    const oldSearchBar = root.querySelector(":scope > .window-search-bar");
    const oldTabsBar = root.querySelector(":scope > .window-tabs-bar");
    const chrome = [header, searchBar, tabsBar].filter(Boolean);
    const oldChrome = [oldHeader, oldSearchBar, oldTabsBar].filter(Boolean);
    if (existingBody === body && oldHeader) {
      // Keep pressed search results attached during unchanged streaming snapshots.
      for (let i = 0; i < Math.max(chrome.length, oldChrome.length); i++) {
        const next = chrome[i];
        const prev = oldChrome[i];
        if (next && prev) { if (!prev.isEqualNode(next)) prev.replaceWith(next); }
        else if (next) body.before(next);
        else if (prev) prev.remove();
      }
    } else root.replaceChildren(...chrome, body);
    if (focusedTab) root.querySelector(`[data-window-tab="${focusedTab}"]`)?.focus({ preventScroll: true });
    if (focusedSettingsControl && state.activeTab === "settings") {
      root.querySelector(`[data-settings-focus="${focusedSettingsControl}"]`)?.focus({ preventScroll: true });
    }
    if (activeSearch && state.activeTab !== "settings") {
      focusSearchInput({ ...activeSearch, preventScroll: true });
    }
    platformMenu.refresh();
    if (focusedPlatform) root.querySelector(".window-platform")?.focus({ preventScroll: true });
    if (state.pendingMakerScrollY !== null && state.activeTab === "navigation"
      && body.querySelector(".maker-list") && !state.markerQuery.trim()) {
      const position = state.pendingMakerScrollY;
      window.scrollTo({ top: position, behavior: "instant" });
      state.navigationScrollY = window.scrollY;
      if (window.scrollY >= position - 1 || !snapshot.conversationLoading) state.pendingMakerScrollY = null;
      virtualMarkers?.refresh();
    }
    updateScrollControls();
  }

  function focusSearchInput({ selectionStart, selectionEnd, select = false, preventScroll = false } = {}) {
    const input = document.querySelector(".window-search input");
    if (!(input instanceof HTMLInputElement)) return;
    input.focus({ preventScroll });
    if (select) input.select();
    else input.setSelectionRange(selectionStart ?? input.value.length, selectionEnd ?? input.value.length);
  }

  function rememberViewState() {
    state.returnScrollY = window.scrollY;
    const focused = document.activeElement;
    if (focused?.matches?.(".window-search input")) {
      state.returnFocusTarget = "search";
    } else if (focused?.matches?.(".maker-card[data-marker-render-key]")) {
      state.returnFocusTarget = { selector: ".maker-card[data-marker-render-key]", key: focused.dataset.markerRenderKey, attribute: "markerRenderKey" };
    } else if (focused?.matches?.(".chapter-node-title[data-key], .chapter-node-dot[data-key]")) {
      state.returnFocusTarget = { selector: `.${focused.classList[0]}[data-key]`, key: focused.dataset.key, attribute: "key" };
    } else if (!state.returnFocusTarget && focused?.matches?.(".window-settings-button")) {
      state.returnFocusTarget = "settings";
    }
  }

  function restoreViewState() {
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: state.returnScrollY, behavior: "auto" });
      if (state.returnFocusTarget === "search") {
        focusSearchInput();
      } else if (state.returnFocusTarget === "settings") {
        document.querySelector(".window-settings-button")?.focus({ preventScroll: true });
      } else if (typeof state.returnFocusTarget === "object") {
        const { selector, key, attribute } = state.returnFocusTarget;
        [...root.querySelectorAll(selector)].find((node) => node.dataset[attribute] === key)?.focus({ preventScroll: true });
      }
      state.returnFocusTarget = "";
    });
  }

  function openSettings() {
    if (state.activeTab === "settings") return;
    cancelIndexedLocation(); state.pendingModeTarget = "";
    rememberViewState();
    state.previousContentTab = state.activeTab;
    state.activeTab = "settings";
    state.settingsPage = "menu";
    state.settingsScrollByPage.clear();
    state.settingsReturnPage = "";
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
    window.requestAnimationFrame(() => {
      document.querySelector(".window-settings-back")?.focus({ preventScroll: true });
    });
  }

  function closeSettings() {
    if (state.activeTab !== "settings") return;
    state.activeTab = state.previousContentTab;
    render();
    restoreViewState();
  }

  function openSettingsPage(page) {
    if (page === "license") { billing.open(); return; }
    if (page !== "menu" && !settingsDestinations.includes(page)) return;
    state.settingsScrollByPage.set(state.settingsPage, window.scrollY);
    if (page !== "menu") state.settingsReturnPage = page;
    state.settingsPage = page;
    render();
    window.scrollTo({ top: state.settingsScrollByPage.get(page) || 0, behavior: "auto" });
    window.requestAnimationFrame(() => {
      const target = page === "menu"
        ? root.querySelector(`[data-settings-destination="${state.settingsReturnPage}"]`)
        : root.querySelector(".window-settings-back");
      target?.focus({ preventScroll: true });
    });
  }

  function backFromSettings() {
    if (state.settingsPage !== "menu") openSettingsPage("menu");
    else closeSettings();
  }

  function renderHeader(snapshot) {
    if (state.activeTab === "settings") {
      const header = element("header", "window-header");
      const settingsNav = createPageNavigation(document, {
        title: t(`settings.page.${state.settingsPage}`),
        backLabel: state.settingsPage === "menu" ? t("settings.backToContent") : t("settings.backToMenu"),
        onBack: backFromSettings
      });
      settingsNav.querySelector("button").dataset.settingsFocus = "back";
      header.appendChild(settingsNav);
      return header;
    }
    const header = element("header", "window-header window-header--main");
    const identity = element("div", "window-identity");
    const brand = element("div", "window-brand");
    const icon = element("img", "window-logo");
    icon.src = chrome.runtime.getURL("icons/gpt-voyager-icon-96.png");
    icon.alt = "";
    brand.append(icon, element("div", "window-title polaris-wordmark", "Polaris"));
    identity.append(brand);
    const meta = element("div", "window-meta");
    const platformData = activePlatform(snapshot);
    if (platformData) {
      const platform = element("button", "window-platform");
      platform.type = "button";
      const platformLabel = `${platformData.label} · ${locale === "zh" ? "切换平台" : "Switch platform"}`;
      platform.setAttribute("aria-label", platformLabel);
      platform.title = platformLabel;
      platform.setAttribute("aria-expanded", String(platformMenu.isOpen()));
      platform.setAttribute("aria-haspopup", "dialog");
      platform.setAttribute("aria-controls", "window-platform-menu");
      const platformIcon = element("img", "window-platform-icon");
      platformIcon.src = chrome.runtime.getURL(platformData.favicon);
      platformIcon.alt = "";
      platform.appendChild(platformIcon);
      const chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      chevron.setAttribute("viewBox", "0 0 24 24"); chevron.setAttribute("aria-hidden", "true");
      const chevronPath = document.createElementNS(chevron.namespaceURI, "path");
      chevronPath.setAttribute("d", "m6 9 6 6 6-6"); chevron.append(chevronPath); platform.append(chevron);
      platform.addEventListener("click", () => platformMenu.toggle());
      platform.addEventListener("keydown", event => {
        if (event.key === "ArrowDown" && !platformMenu.isOpen()) { event.preventDefault(); platformMenu.toggle(); }
      });
      meta.append(platform);
    }
    const headerActions = element("div", "window-header-actions");
    const billingView = billing.getView();
    if (billingView?.available && billingView.tier !== "pro") {
      const proButton = element("button", "window-pro-button");
      proButton.type = "button";
      const proLabel = locale === "zh" ? "升级 Pro" : "Get Pro";
      const proTitle = locale === "zh" ? "了解并买断 Polaris Pro" : "Explore Polaris Pro";
      proButton.textContent = proLabel;
      proButton.setAttribute("aria-label", proTitle);
      proButton.title = proTitle;
      proButton.addEventListener("click", () => billing.open("upgrade"));
      headerActions.append(proButton);
    }
    const settingsButton = element(
      "button",
      `window-settings-button${state.activeTab === "settings" ? " is-active" : ""}`
    );
    settingsButton.type = "button";
    settingsButton.setAttribute("aria-label", locale === "zh" ? "设置" : "Settings");
    settingsButton.title = locale === "zh" ? "设置" : "Settings";
    settingsButton.setAttribute("aria-pressed", String(state.activeTab === "settings"));
    settingsButton.appendChild(createSettingsIcon());
    settingsButton.addEventListener("pointerdown", () => {
      if (state.activeTab !== "settings") rememberViewState();
    });
    settingsButton.addEventListener("click", () => {
      if (state.activeTab === "settings") closeSettings();
      else openSettings();
    });
    headerActions.append(settingsButton);
    identity.append(meta, headerActions);
    header.append(identity);
    return header;
  }

  function matchesPinnedScope(markerKey, routeKey = state.routeKey) {
    if (!markerKey) return false;
    const pinned = pinnedSetForRoute(routeKey);
    if (!pinned.size) return false;
    if (pinned.has(markerKey)) return true;
    const prefix = `${markerKey}:`;
    for (const key of pinned) {
      if (key.startsWith(prefix)) return true;
    }
    return false;
  }

  function filterMarkerItemsByScope(items, scope = state.searchScope) {
    if (!Array.isArray(items) || scope === "all") return items || [];
    if (scope === "user") return items.filter((item) => item.type === "user");
    if (scope === "assistant") return items.filter((item) => item.type === "ai" || item.type === "result");
    if (scope === "pinned") {
      return items.filter((item) => matchesPinnedScope(item.markerKey) || isMarkerPinned(item.key));
    }
    return items;
  }

  function computeSearchOccurrences(snapshot) {
    if (!snapshot?.hasConversation) return [];
    if (state.activeTab === "chapters") {
      const query = state.chapterQuery.trim();
      if (!query) return [];
      const nodes = state.retainedReading ? [state.retainedReading] : state.treeChapters;
      const byKey = new Map(nodes.map((node) => [node.markerKey, node]));
      const pinned = pinnedSetForRoute(state.routeKey);
      const matches = [];
      for (const node of nodes) {
        if (state.chaptersOnlyPinned && !pinned.has(node.markerKey)) continue;
        const pathText = chapterAncestors(byKey, node.markerKey).map((key) => byKey.get(key)?.title).join(" / ");
        if (matchesSearch(query, pathText)) matches.push({ kind: "chapter", key: node.markerKey, markerKey: node.markerKey });
      }
      return matches;
    }
    const query = state.markerQuery.trim();
    if (!query) return [];
    const fullSearch = supportsIndexedSearch(snapshot) && !state.fullSearch.failed;
    if (fullSearch) {
      const source = state.searchScope === "pinned"
        ? state.fullSearch.items.filter((item) => matchesPinnedScope(item.markerKey))
        : state.fullSearch.items;
      const matches = [];
      for (const item of source) {
        const snippets = Array.isArray(item.snippets) && item.snippets.length
          ? item.snippets
          : [{ parts: item.parts, matchIndex: 0 }];
        snippets.forEach((snippet, snippetIndex) => {
          const parts = Array.isArray(snippet) ? snippet : snippet?.parts;
          matches.push({ kind: "indexed", key: item.key, markerKey: item.markerKey, snippetIndex, parts });
        });
      }
      return matches;
    }
    const base = filterMarkerItemsByScope(snapshot.allMarkerItems || snapshot.markerItems || [], state.searchScope);
    return filterItems(base, query)
      .filter((item) => item.type !== "empty")
      .map((item) => ({ kind: "maker", key: item.key, markerKey: item.markerKey || "" }));
  }

  function activeSearchOccurrence(snapshot) {
    const occurrences = computeSearchOccurrences(snapshot);
    if (!occurrences.length) return null;
    const index = Math.max(0, Math.min(state.searchOccurrenceIndex, occurrences.length - 1));
    return occurrences[index];
  }

  function scrollMakerCardIntoView(key) {
    if (!key) return;
    if (virtualMarkers?.scrollToKey?.(key, { focus: false })) return;
    const target = Array.from(root.querySelectorAll(".maker-list > .maker-card"))
      .find((card) => card.dataset.markerRenderKey === key);
    if (!target) return;
    root.querySelectorAll("[data-search-located]").forEach((card) => delete card.dataset.searchLocated);
    target.dataset.searchLocated = "true";
    const headerBottom = root.querySelector(".window-search-bar")?.getBoundingClientRect().bottom || 0;
    window.scrollTo({
      top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerBottom - 12),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  }

  function stepSearchOccurrence(delta, snapshot) {
    const occurrences = computeSearchOccurrences(snapshot);
    if (!occurrences.length) return;
    state.searchOccurrenceIndex = (state.searchOccurrenceIndex + delta + occurrences.length) % occurrences.length;
    const current = occurrences[state.searchOccurrenceIndex];
    render();
    if (!current) return;
    if (current.kind === "chapter") {
      chapterReader.scrollToChapter(current.markerKey);
    } else {
      scrollMakerCardIntoView(current.key);
      if (current.kind === "indexed" && current.markerKey) {
        void locateIndexed(current.markerKey).catch(showIndexNotice);
      }
    }
  }

  function decorateIndexedItems(items, activeOcc) {
    const pinnedCount = pinnedSetForRoute(state.routeKey).size;
    if (!pinnedCount && !activeOcc) return items;
    return items.map((item) => {
      const pinned = isMarkerPinned(item.markerKey);
      const isCurrent = Boolean(activeOcc && activeOcc.kind === "indexed" && activeOcc.key === item.key);
      if (!pinned && !isCurrent) return item;
      return {
        ...item,
        isPinned: pinned,
        isSearchCurrent: isCurrent,
        parts: isCurrent && activeOcc.parts ? activeOcc.parts : item.parts
      };
    });
  }

  function createBranchBadgeSvg() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12-12a9 9 0 0 1-9 9");
    svg.appendChild(path);
    return svg;
  }

  function markerRowLabel(row, item, label) {
    // Badges inside a button row are not separately focusable, so the row itself announces the branch.
    if (!item.branch || row.tagName !== "BUTTON") return label;
    return `${label} · ${locale === "zh" ? "分支" : "Branch"} ${item.branch}`;
  }

  function syncMarkerBranchBadge(row, item, { indexed = false } = {}) {
    const existing = row.querySelector(":scope > .maker-branch-badge");
    const branch = typeof item?.branch === "string" ? item.branch : "";
    if (!branch || !["user", "ai"].includes(item?.type)) {
      existing?.remove();
      return;
    }
    const nestedInButton = row.tagName === "BUTTON";
    let badge = existing;
    if (!(badge instanceof HTMLElement) || (nestedInButton ? badge.tagName === "BUTTON" : badge.tagName !== "BUTTON")) {
      existing?.remove();
      badge = element(nestedInButton ? "span" : "button", "maker-branch-badge");
      if (!nestedInButton) badge.type = "button";
      badge.append(createBranchBadgeSvg(), element("span", "maker-branch-text"));
      badge.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const targetKey = badge.dataset.branchTargetKey || "";
        if (!targetKey) return;
        if (badge.dataset.branchIndexed === "true") {
          void locateIndexed(targetKey).catch(showIndexNotice);
        } else {
          send({ command: "jump-to-marker", markerKey: targetKey });
          recordPositiveAction("jump");
        }
      });
      const before = row.querySelector(":scope > .maker-retained-dot, :scope > .maker-pin-button");
      if (before) row.insertBefore(badge, before);
      else row.append(badge);
    }
    const targetKey = item.branchTargetKey || item.markerKey || "";
    badge.dataset.branch = branch;
    badge.dataset.branchTargetKey = targetKey;
    badge.dataset.branchIndexed = String(Boolean(indexed));
    badge.querySelector(".maker-branch-text").textContent = branch;
    const hint = locale === "zh"
      ? `分支 ${branch}${targetKey ? " · 点击定位消息" : ""}`
      : `Branch ${branch}${targetKey ? " · Click to locate message" : ""}`;
    badge.title = hint;
    if (!nestedInButton) badge.setAttribute("aria-label", hint);
  }

  function syncMarkerPinButton(row, markerKey, label) {
    const existing = row.querySelector(":scope > .maker-pin-button");
    if (!markerKey) { existing?.remove(); return; }
    const pinned = isMarkerPinned(markerKey);
    const nestedInButton = row.tagName === "BUTTON";
    let pin = existing;
    if (!(pin instanceof HTMLElement) || (nestedInButton ? pin.tagName === "BUTTON" : pin.tagName !== "BUTTON")) {
      existing?.remove();
      pin = element(nestedInButton ? "span" : "button", "maker-pin-button");
      if (nestedInButton) {
        pin.setAttribute("aria-hidden", "true");
      } else {
        pin.type = "button";
      }
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6-4.3-4.2 6-.9L12 3Z");
      svg.appendChild(path);
      pin.appendChild(svg);
      const activate = (event) => {
        event.preventDefault();
        event.stopPropagation();
        togglePinnedMarker(pin.dataset.markerKey || "");
      };
      pin.addEventListener("click", activate);
      row.append(pin);
    }
    pin.dataset.markerKey = markerKey;
    pin.classList.toggle("is-pinned", pinned);
    const actionLabel = pinned ? (locale === "zh" ? "取消星标" : "Unpin") : (locale === "zh" ? "星标" : "Pin");
    if (!nestedInButton) {
      pin.setAttribute("aria-pressed", String(pinned));
      pin.setAttribute("aria-label", label ? `${actionLabel}: ${label}` : actionLabel);
    }
    pin.title = actionLabel;
  }

  function renderSearch(snapshot) {
    if (state.activeTab === "settings") return null;
    const bar = element("div", "window-search-bar");
    const search = element("div", "window-search");
    const isChapterSearch = state.activeTab === "chapters";
    const isFullSearch = !isChapterSearch && supportsIndexedSearch(snapshot);
    const fullSearchLabel = canSearchConversation(snapshot)
      ? (locale === "zh" ? "搜索已加载消息" : "Search loaded messages")
      : (locale === "zh" ? "搜索页面正文" : "Search page messages");
    search.setAttribute("aria-label", isChapterSearch
      ? (locale === "zh" ? "搜索章节" : "Search chapters")
      : isFullSearch ? fullSearchLabel : (locale === "zh" ? "搜索 Maker" : "Search Makers"));
    const input = document.createElement("input");
    input.setAttribute("aria-label", search.getAttribute("aria-label"));
    input.type = "text";
    input.inputMode = "text";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.dir = "auto";
    input.lang = locale === "zh" ? "zh-CN" : "en";
    input.placeholder = isChapterSearch
      ? (locale === "zh" ? "搜索章节" : "Search chapters")
      : isFullSearch ? fullSearchLabel : (locale === "zh" ? "搜索 Maker" : "Search Makers");
    input.value = state.activeTab === "chapters" ? state.chapterQuery : state.markerQuery;
    search.dataset.query = input.value;
    const clear = element("button", "clear-search");
    clear.type = "button";
    clear.title = locale === "zh" ? "清除搜索" : "Clear search";
    clear.setAttribute("aria-label", clear.title);
    clear.hidden = !input.value;
    const clearIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    clearIcon.setAttribute("viewBox", "0 0 24 24");
    clearIcon.setAttribute("aria-hidden", "true");
    const clearPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    clearPath.setAttribute("d", "M6 6l12 12M18 6L6 18");
    clearIcon.appendChild(clearPath);
    clear.appendChild(clearIcon);
    clear.addEventListener("click", () => {
      cancelIndexedLocation(); document.querySelector(".index-notice")?.remove();
      state.searchOccurrenceIndex = 0;
      if (isChapterSearch) state.chapterQuery = "";
      else {
        state.markerQuery = "";
        resetFullSearch();
      }
      render();
      focusSearchInput();
    });
    bindSearchInput(input, {
      onInput: (value) => {
        cancelIndexedLocation(); document.querySelector(".index-notice")?.remove();
        clear.hidden = !value;
        state.searchOccurrenceIndex = 0;
        if (state.activeTab === "chapters") state.chapterQuery = value;
        else {
          state.markerQuery = value;
          if (!value.trim()) resetFullSearch();
        }
      },
      onCommit: () => {
        render();
        focusSearchInput();
      }
    });
    search.append(input, clear);
    if (!isChapterSearch && state.markerQuery.trim() && !snapshot.conversationIndex) {
      const results = element("div", "window-search-results");
      results.setAttribute("role", "list");
      results.setAttribute("aria-label", locale === "zh" ? "搜索结果" : "Search results");
      const items = filterItems(filterMarkerItemsByScope(snapshot.markerItems || [], state.searchScope), state.markerQuery)
        .filter((item) => item.type !== "empty");
      for (const item of items) {
        const row = element("div", "window-search-result-row");
        row.setAttribute("role", "listitem");
        const option = element("button", "window-search-result", item.title || item.preview || "Maker");
        option.type = "button";
        option.dataset.markerRenderKey = item.key;
        option.addEventListener("click", () => {
          state.markerQuery = "";
          render();
          const target = Array.from(root.querySelectorAll(".maker-list > .maker-card"))
            .find((card) => card.dataset.markerRenderKey === item.key);
          if (!target) return;
          root.querySelectorAll("[data-search-located]").forEach((card) => delete card.dataset.searchLocated);
          target.dataset.searchLocated = "true";
          target.focus({ preventScroll: true });
          const headerBottom = root.querySelector(".window-search-bar")?.getBoundingClientRect().bottom || 0;
          window.scrollTo({
            top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerBottom - 12),
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
          });
        });
        row.append(option);
        results.append(row);
      }
      if (!items.length) results.append(renderSearchEmpty(state.markerQuery));
      search.append(results);
      search.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        const options = Array.from(results.querySelectorAll("button"));
        const index = options.indexOf(document.activeElement);
        if (event.key === "Escape") {
          event.preventDefault();
          state.markerQuery = "";
          render();
          focusSearchInput({ preventScroll: true });
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const next = event.key === "ArrowDown" ? index + 1 : index < 0 ? options.length - 1 : index - 1;
          if (next < 0) input.focus({ preventScroll: true });
          else options[Math.min(next, options.length - 1)]?.focus({ preventScroll: true });
        } else if (event.key === "Enter" && event.target === input && !event.isComposing) {
          event.preventDefault();
          options[0]?.click();
        }
      });
    }
    bar.append(search);
    if (snapshot?.hasConversation) {
      const tools = element("div", "window-search-tools");
      const scopes = element("div", "search-scope-pills");
      scopes.setAttribute("role", "group");
      scopes.setAttribute("aria-label", locale === "zh" ? "筛选范围" : "Search scope");
      const scopeList = isChapterSearch
        ? [
            ["all", locale === "zh" ? "全部" : "All"],
            ["pinned", locale === "zh" ? "★ 星标" : "★ Pinned"]
          ]
        : [
            ["all", locale === "zh" ? "全部" : "All"],
            ["user", locale === "zh" ? "提问" : "You"],
            ["assistant", locale === "zh" ? "回答" : "AI"],
            ["pinned", locale === "zh" ? "★ 星标" : "★ Pinned"]
          ];
      const currentScope = isChapterSearch ? (state.chaptersOnlyPinned ? "pinned" : "all") : state.searchScope;
      for (const [scopeKey, label] of scopeList) {
        const pill = element("button", `search-scope-pill${currentScope === scopeKey ? " is-active" : ""}`, label);
        pill.type = "button";
        pill.dataset.searchScope = scopeKey;
        pill.setAttribute("aria-pressed", String(currentScope === scopeKey));
        pill.addEventListener("click", () => {
          state.searchOccurrenceIndex = 0;
          if (isChapterSearch) {
            state.chaptersOnlyPinned = scopeKey === "pinned";
          } else {
            state.searchScope = scopeKey;
          }
          render();
        });
        scopes.append(pill);
      }
      tools.append(scopes);

      if (input.value.trim()) {
        const occurrences = computeSearchOccurrences(snapshot);
        const reportedTotal = isFullSearch && !state.fullSearch.failed && state.searchScope !== "pinned"
          ? Math.max(occurrences.length, Number(state.fullSearch.totalOccurrences) || 0)
          : occurrences.length;
        const clamped = occurrences.length ? Math.min(state.searchOccurrenceIndex, occurrences.length - 1) : 0;
        const nav = element("div", "search-occurrence-nav");
        const prev = element("button", "search-nav-button", "‹");
        prev.type = "button";
        prev.dataset.searchNav = "prev";
        prev.setAttribute("aria-label", locale === "zh" ? "上一个匹配" : "Previous match");
        prev.title = prev.getAttribute("aria-label");
        prev.disabled = occurrences.length === 0;
        prev.addEventListener("click", () => stepSearchOccurrence(-1, snapshot));
        const counter = element("span", "search-nav-count", occurrences.length ? `${clamped + 1} / ${reportedTotal}` : "0 / 0");
        const next = element("button", "search-nav-button", "›");
        next.type = "button";
        next.dataset.searchNav = "next";
        next.setAttribute("aria-label", locale === "zh" ? "下一个匹配" : "Next match");
        next.title = next.getAttribute("aria-label");
        next.disabled = occurrences.length === 0;
        next.addEventListener("click", () => stepSearchOccurrence(1, snapshot));
        nav.append(prev, counter, next);
        tools.append(nav);
      }
      bar.append(tools);
    }
    return bar;
  }

  function renderTabs() {
    if (state.activeTab === "settings") return null;
    const bar = element("div", "window-tabs-bar");
    const tabs = element("nav", "window-tabs");
    [
      ["navigation", t("tab.navigation")],
      ["chapters", t("tab.chapters")]
    ].forEach(([key, label]) => {
      const button = element("button", `window-tab${state.activeTab === key ? " is-active" : ""}`);
      button.type = "button";
      button.dataset.windowTab = key;
      button.setAttribute("aria-pressed", String(state.activeTab === key));
      button.append(element("span", "window-tab-label", label));
      button.addEventListener("click", () => selectContentTab(key));
      tabs.appendChild(button);
    });
    bar.append(tabs);
    return bar;
  }

  function renderSearchEmpty(query) {
    const empty = element("div", "empty-search");
    empty.appendChild(element(
      "p",
      "empty-search-copy",
      locale === "zh" ? `没有匹配“${query}”的结果` : `No results for “${query}”`
    ));
    return empty;
  }

  function renderBody(snapshot, { isLoading = false, existingBody = null } = {}) {
    const canReuseBody = existingBody instanceof HTMLElement
      && existingBody.dataset.activeTab === state.activeTab;
    const body = canReuseBody ? existingBody : element("section", "window-body");
    body.dataset.activeTab = state.activeTab;
    body.classList.toggle("is-mode-transition", state.isChangingMode);
    if (state.activeTab === "settings") {
      const panel = renderSettings(snapshot, body.querySelector(":scope > .settings-panel"));
      if (panel.parentElement !== body) body.replaceChildren(panel);
      return body;
    }
    if (!billingAllowsPlatform(billing.getView(), snapshot.platform) && snapshot.platform && snapshot.platform !== "default") {
      const panel = element("section", "settings-section billing-settings");
      const platform = activePlatform(snapshot);
      const billingView = billing.getView();
      const priceLabel = billing.formatPrice();
      const pendingOrder = billingView?.hasPurchase && !["failed", "canceled"].includes(billingView.purchaseStatus);
      panel.append(element("h2", "settings-section-title", platform
        ? (locale === "zh" ? `${platform.label} 未在你的免费平台中` : `${platform.label} isn't one of your free platforms`)
        : (locale === "zh" ? "选择免费使用的平台" : "Choose your free platforms")));
      panel.append(element("p", "billing-copy", locale === "zh"
        ? "Free 可同时使用两个平台。一次买断 Pro 即可解锁全部平台与长对话模式，无需续费。"
        : "Free includes two platforms at a time. Buy Pro once to unlock every platform and long conversation mode."));
      const names = (billingView?.platforms || []).map(key => supportedPlatforms.find(item => item.key === key)?.label).filter(Boolean).join(", ");
      if (names) panel.append(element("p", "billing-copy", locale === "zh" ? `当前免费平台：${names}` : `Current free platforms: ${names}`));
      const upgradeLabel = pendingOrder
        ? (billingView.purchaseStatus === "paid" ? (locale === "zh" ? "重试激活 Pro" : "Retry Pro activation") : (locale === "zh" ? "继续付款 · 解锁全部平台" : "Continue checkout · All platforms"))
        : priceLabel
          ? (locale === "zh" ? `以 ${priceLabel} 买断 · 解锁全部平台` : `Buy Pro (${priceLabel}) · All platforms`)
          : (locale === "zh" ? "Get Pro · 使用全部平台" : "Get Pro · Use every platform");
      const upgrade = element("button", "settings-diagnostic-primary billing-action", upgradeLabel);
      upgrade.type = "button";
      upgrade.addEventListener("click", () => (pendingOrder || priceLabel ? billing.startCheckout() : billing.open("upgrade")));
      const choose = element("button", "secondary-button billing-action", locale === "zh" ? "选择或更换免费平台" : "Choose or change free platforms");
      choose.type = "button"; choose.addEventListener("click", () => billing.open(billingView?.platforms?.length === 2 ? "replace-platform" : "platforms", { platform: platform?.key }));
      const details = element("button", "billing-link", locale === "zh" ? "查看 Pro 方案详情" : "Compare Free & Pro");
      details.type = "button"; details.addEventListener("click", () => billing.open("upgrade"));
      panel.append(upgrade, choose, details); body.replaceChildren(panel); return body;
    }
    if (state.activeTab === "chapters") {
      const needsConversation = isLoading || snapshot.loading || snapshot.conversationLoading || snapshot.conversationStalled
        || snapshot.conversationAwaiting || !snapshot.hasConversation;
      if (needsConversation) chapterReader.suspend();
      const panel = needsConversation
        ? renderNavigation(snapshot, {
            isLoading,
            existingPanel: canReuseBody ? body.querySelector(":scope > .navigation-panel") : null
          })
        : renderChapters(snapshot);
      if (panel.parentElement !== body) body.replaceChildren(panel);
      return body;
    }
    const existingPanel = canReuseBody ? body.querySelector(":scope > .navigation-panel") : null;
    const panel = renderNavigation(snapshot, { isLoading, existingPanel });
    if (panel.parentElement !== body || body.lastElementChild !== panel) {
      body.replaceChildren(panel);
    }
    return body;
  }

  function withRecognitionHints(items, snapshot) {
    if (state.markerQuery.trim()) return items;
    const groups = new Set(snapshot.recognitionHintGroups || []);
    const title = locale === "zh"
      ? "未识别到目录项，可在设置中调整 Content recognition。"
      : "No entries recognized. Adjust Content recognition in Settings.";
    const result = [];
    for (const item of items) {
      result.push(item);
      if (item.type === "user" && item.isExpanded && groups.has(item.groupKey)) {
        result.push({ key: `recognition:${item.groupKey}`, type: "recognition", groupKey: item.groupKey, title });
      }
    }
    if (groups.has("") && !items.some((item) => item.type === "user")) {
      result.push({ key: "recognition:orphan", type: "recognition", title });
    }
    return result;
  }

  function openContentRecognition() { openSettings(); openSettingsPage("preferences"); }

  function renderNavigation(snapshot, { isLoading = false, existingPanel = null } = {}) {
    const panel = existingPanel instanceof HTMLElement
      ? existingPanel
      : element("div", "navigation-panel");
    if (snapshot.conversationAwaiting) {
      resetVirtualMarkers(); windowMarkerListReconciler.reset(); markerStreamingIndicator.reset();
      if (!panel.querySelector(":scope > .conversation-awaiting")) {
        const guide = element("div", "empty-state empty-state-compact conversation-awaiting");
        guide.setAttribute("role", "status");
        guide.append(element("h2", "empty-title", locale === "zh" ? "选择一个会话开始读取" : "Pick a chat to start reading"));
        guide.append(element("p", "empty-copy", locale === "zh"
          ? `展开 ${activePlatform(snapshot)?.label || "AI"} 左侧边栏，再选择一个会话。`
          : `Open the ${activePlatform(snapshot)?.label || "AI"} sidebar and pick a chat.`));
        panel.replaceChildren(guide);
      }
      return panel;
    }
    const readFailed = ["error", "partial"].includes(snapshot.conversationIndex?.phase);
    const emptyFailure = readFailed && !Number(snapshot.conversationIndex?.count);
    if (snapshot.conversationIndex && snapshot.hasConversation && (!snapshot.conversationLoading || snapshot.conversationIndex.count > 0) && !emptyFailure) {
      windowMarkerListReconciler.reset(); markerStreamingIndicator.reset();
      const searching = Boolean(state.markerQuery.trim());
      const indexedSearch = searching && supportsIndexedSearch(snapshot);
      if (indexedSearch) requestFullSearch();
      const fullSearch = indexedSearch && !state.fullSearch.failed;
      const scopedBase = filterMarkerItemsByScope(snapshot.markerItems || [], state.searchScope);
      const indexedSearchBase = filterMarkerItemsByScope(snapshot.allMarkerItems || snapshot.markerItems || [], state.searchScope);
      const rawItems = !searching
        ? (state.searchScope === "all" ? withRecognitionHints(scopedBase, snapshot) : scopedBase)
        : fullSearch
          ? (state.searchScope === "pinned" ? state.fullSearch.items.filter((item) => matchesPinnedScope(item.markerKey)) : state.fullSearch.items)
          : filterItems(indexedSearchBase, state.markerQuery);
      const activeOcc = activeSearchOccurrence(snapshot);
      const items = decorateIndexedItems(rawItems, activeOcc);
      let list = panel.querySelector(':scope > .maker-list');
      if (!list) { list = element("div", "maker-list"); panel.replaceChildren(list); }
      if (virtualMarkerElement !== list) {
        resetVirtualMarkers(); virtualMarkerElement = list;
        virtualMarkers = createVirtualList({ element: list, createRow: renderIndexedRow, updateRow: updateIndexedRow, estimateHeight: searching ? 100 : 48 });
      }
      virtualMarkers.setItems(items);
      panel.querySelector(':scope > .index-list-status')?.remove();
      const emptyFiltered = !searching && state.searchScope !== "all" && !items.length;
      if (!searching && !readFailed && !emptyFiltered) return panel;
      const status = element("div", "index-list-status"); status.setAttribute("role", "status");
      status.textContent = emptyFiltered
        ? (state.searchScope === "pinned"
          ? (locale === "zh" ? "当前对话还没有星标项。" : "No pinned items in this chat yet.")
          : (locale === "zh" ? "当前筛选条件下没有内容。" : "No matching items in this filter."))
        : fullSearch
          ? state.fullSearch.loading
            ? (canSearchConversation(snapshot)
              ? (locale === "zh" ? "正在搜索已加载消息…" : "Searching loaded messages…")
              : (locale === "zh" ? "正在搜索页面正文…" : "Searching page messages…"))
            : (canSearchConversation(snapshot)
              ? (locale === "zh" ? `已加载内容中 ${state.fullSearch.total} 条消息匹配` : `${state.fullSearch.total} matching loaded messages`)
              : (locale === "zh" ? `页面内 ${state.fullSearch.total} 条消息匹配` : `${state.fullSearch.total} matching page messages`))
          : searching ? (locale === "zh" ? `${items.length} 个 Maker 匹配` : `${items.length} matching Makers`) : indexStatusText(snapshot.conversationIndex);
      if (fullSearch && state.fullSearch.hasMore) {
        const more = element("button", "secondary-button", locale === "zh" ? "加载更多结果" : "More results"); more.type = "button"; more.disabled = state.fullSearch.loading;
        more.addEventListener("click", () => { requestFullSearch(true); render(); }); status.append(more);
      }
      panel.append(status);
      return panel;
    }
    resetVirtualMarkers();
    const awaitingConversation = !snapshot.hasConversation
      && (snapshot.supportedRoute || activePlatform(snapshot));
    if (isLoading || snapshot.loading || snapshot.conversationLoading || snapshot.conversationStalled || readFailed || awaitingConversation) {
      windowMarkerListReconciler.reset();
      markerStreamingIndicator.reset();
      const isReading = !readFailed && Boolean(isLoading || snapshot.loading || snapshot.conversationLoading
        || (snapshot.supportedRoute && isPotentialConversationRoute(snapshot.routeKey)));
      const loading = panel.querySelector(":scope > .conversation-skeleton") || renderConversationSkeleton();
      loading.classList.toggle("is-reading", isReading);
      const copy = readFailed
        ? (locale === "zh" ? "没有读取到这个会话，请刷新页面后重试" : "Couldn't read this chat. Refresh the page and try again.")
        : isReading
        ? (locale === "zh" ? "正在读取会话…" : "Reading conversation…")
        : (locale === "zh" ? "等待会话…" : "Waiting for a conversation…");
      const status = loading.querySelector(".conversation-skeleton-status");
      if (status.textContent !== copy) status.textContent = copy;
      if (panel.firstElementChild !== loading) panel.replaceChildren(loading);
      return panel;
    }
    if (!snapshot.supportedRoute || !snapshot.hasConversation) {
      windowMarkerListReconciler.reset();
      markerStreamingIndicator.reset();
      const empty = element("div", "empty-state");
      empty.append(element("h1", "empty-title", t("empty.title")));
      empty.append(element("p", "empty-copy", t("empty.copy")));
      empty.append(createPlatformLinks(document, chrome, { label: t("empty.platforms"), lastUsedLabel: t("empty.lastUsedPlatform") }));
      empty.append(releaseNotice.tip);
      panel.replaceChildren(empty);
      return panel;
    }

    const items = filterMarkerItemsByScope(withRecognitionHints(snapshot.markerItems || [], snapshot), state.searchScope);
    if (!items.length) {
      windowMarkerListReconciler.reset();
      markerStreamingIndicator.reset();
      const empty = element("div", "empty-state empty-state-compact");
      empty.appendChild(element("p", "empty-copy", state.searchScope === "pinned"
        ? (locale === "zh" ? "当前对话还没有星标项。" : "No pinned items in this chat yet.")
        : state.searchScope !== "all"
          ? (locale === "zh" ? "当前筛选条件下没有内容。" : "No matching items in this filter.")
          : (locale === "zh" ? "当前对话还没有 Maker。" : "No Makers in this conversation yet.")));
      panel.replaceChildren(empty);
      return panel;
    }
    const existingList = panel.querySelector(":scope > .maker-list");
    const list = existingList instanceof HTMLElement ? existingList : element("div", "maker-list");
    const hadRows = list.childElementCount > 0;
    const previousContentSignatures = new Map(
      Array.from(list.children).map((row) => [row.dataset.markerRenderKey, row.dataset.markerContentSignature || ""])
    );
    const renderItems = items.map(windowMarkerRenderItem);
    const { changed, changedKeys } = windowMarkerListReconciler.reconcile(list, renderItems);
    if (panel.firstElementChild !== list || panel.childElementCount !== 1) {
      panel.replaceChildren(list);
    }
    if (hadRows && changed) {
      const changedKeySet = new Set(changedKeys);
      const streamingItem = renderItems.findLast((item) => (
        item.type === "ai"
        && changedKeySet.has(item.key)
        && previousContentSignatures.get(item.key) !== markerContentSignature(item)
      ));
      const streamingMarker = streamingItem
        ? Array.from(list.children).find((row) => row.dataset.markerRenderKey === streamingItem.key)
        : null;
      markerStreamingIndicator.pulse(streamingMarker);
    }
    return panel;
  }

  function renderConversationSkeleton() {
    const loading = element("div", "conversation-skeleton");
    const status = element("p", "conversation-skeleton-status");
    status.setAttribute("role", "status");
    const list = element("div", "conversation-skeleton-list");
    list.setAttribute("aria-hidden", "true");
    [58, 57, 56, 54, 51].forEach((width, index) => {
      const row = element("div", "conversation-skeleton-row");
      const copy = element("div", "conversation-skeleton-copy");
      copy.style.width = `${width}%`;
      copy.append(element("span", "conversation-skeleton-line"));
      if (index < 2) copy.append(element("span", "conversation-skeleton-line conversation-skeleton-detail"));
      row.append(element("span", "conversation-skeleton-icon"), copy);
      list.append(row);
    });
    loading.append(status, list);
    return loading;
  }

  function updateIndexedRow(row, item) {
    row.indexItem = item;
    const pinned = Boolean(item.markerKey && isMarkerPinned(item.markerKey));
    row.className = `maker-card maker-card-${item.type === "result" ? "ai index-search-result" : item.type}${item.isExpanded ? " is-expanded" : ""}${item.markerKey && item.markerKey === state.snapshot?.activeMarkerKey ? " is-active" : ""}${item.retainedOnly ? " is-retained-only" : ""}${pinned ? " is-pinned" : ""}${item.isSearchCurrent ? " is-search-current" : ""}`;
    row.dataset.markerRenderKey = item.key;
    row.dataset.availability = item.retainedOnly ? "retained" : "mounted";
    row.setAttribute("aria-label", markerRowLabel(row, item, item.image ? (locale === "zh" ? "图片" : "Image") : item.title || item.preview || "Maker"));
    row.dataset.groupKey = item.groupKey || "";
    if (item.retainedOnly) row.title = locale === "zh" ? "已记忆（当前未在页面挂载），点击尝试定位" : "Retained in memory (unmounted on page); click to locate";
    else if (row.title) row.removeAttribute("title");
    const signature = JSON.stringify([item.title, item.preview, item.parts, item.count, item.isExpanded, item.remainder, item.image, item.thumbnailSrc, item.imageCount, item.isImageOnly, item.attachments, item.branch || "", item.branchTargetKey || "", Boolean(item.retainedOnly), pinned, Boolean(item.isSearchCurrent)]);
    if (row.dataset.indexSignature === signature) return;
    row.dataset.indexSignature = signature;
    const copy = element("span", "maker-copy");
    if (item.type === "result") {
      copy.append(element("span", "index-result-meta", `${item.role === "user" ? (locale === "zh" ? "你" : "You") : (activePlatform(state.snapshot)?.label || "AI")} · ${item.count}`));
      const snippet = element("span", "index-result-snippet");
      for (const part of item.parts || []) snippet.append(element(part.match ? "mark" : "span", "", part.text));
      copy.append(snippet);
    } else {
      const title = element("span", "maker-title", item.image ? (locale === "zh" ? "图片" : "Image") : item.title || item.preview || "Maker");
      if (item.type === "user") {
        const toggle = element("button", "maker-user-toggle"); toggle.type = "button";
        toggle.setAttribute("aria-expanded", String(Boolean(item.isExpanded)));
        toggle.append(title); copy.append(toggle);
      } else copy.append(title);
    }
    if (item.attachments?.length) {
      const labels = element("span", "maker-attachments");
      for (const file of item.attachments) {
        const type = /^[a-z0-9+-]{1,12}$/i.test(file.mimeType || "") ? file.mimeType.toUpperCase() : "";
        const label = element("button", "chapter-image-label maker-attachment", type && !file.name.toUpperCase().endsWith(`.${type}`) ? `${file.name} · ${type}` : file.name);
        label.type = "button";
        label.setAttribute("aria-label", `${locale === "zh" ? "定位附件" : "Locate attachment"}: ${file.name}`);
        label.disabled = !file.attachmentKey;
        label.addEventListener("click", (event) => {
          event.stopPropagation();
          if (file.attachmentKey) void locateIndexed(`index:${file.attachmentKey}`).catch(showIndexNotice);
        });
        labels.append(label);
      }
      copy.append(labels);
    }
    const existingThumbnail = row.querySelector(":scope > .maker-thumb");
    const retainedDot = item.retainedOnly && item.type !== "fold" && item.type !== "earlier"
      ? (() => { const dot = element("span", "maker-retained-dot"); dot.setAttribute("aria-hidden", "true"); return dot; })()
      : null;
    row.replaceChildren(...[existingThumbnail, copy, retainedDot].filter(Boolean));
    syncWindowMarkerThumbnail(row, item);
    if (item.type === "user" && item.imageCount > 1) {
      copy.append(element("span", "index-result-meta", locale === "zh" ? `${item.imageCount} 张图片` : `${item.imageCount} images`));
    }
    if (item.type === "user" || item.type === "fold") {
      const chevron = element("span", "maker-chevron"); chevron.setAttribute("aria-hidden", "true");
      if (item.type === "user") copy.querySelector(".maker-user-toggle").append(chevron);
      else { row.append(chevron); row.setAttribute("aria-expanded", String(Boolean(item.isExpanded))); }
    }
    syncMarkerBranchBadge(row, item, { indexed: true });
    if (item.markerKey && ["ai", "result", "user"].includes(item.type)) {
      syncMarkerPinButton(row, item.markerKey, item.title || item.preview || "");
    }
  }

  function renderIndexedRow(item) {
    const row = element(item.type === "user" ? "div" : "button", "maker-card");
    if (item.type === "user") row.setAttribute("role", "group");
    else row.type = "button";
    row.addEventListener("click", () => {
      const current = row.indexItem;
      if (current.type === "recognition") openContentRecognition();
      else if (current.type === "user") send({ command: "toggle-user-group", groupKey: current.groupKey });
      else if (current.type === "fold") send({ command: "toggle-fold-group", foldKey: current.foldKey });
      else if (current.type === "earlier") send({ command: "toggle-earlier-groups" });
      else if (current.retainedOnly && !state.markerQuery.trim() && canSearchConversation(state.snapshot)) {
        recordPositiveAction("jump");
        void openRetainedMessage(current.markerKey).catch(() => showIndexNotice("not-mounted", { markerKey: current.markerKey }));
      }
      else void locateIndexed(current.markerKey).catch(showIndexNotice);
    });
    row.addEventListener("keydown", (event) => {
      if (event.key.toLowerCase() === "p" && row.indexItem?.markerKey && ["ai", "result", "user"].includes(row.indexItem.type)) {
        event.preventDefault();
        togglePinnedMarker(row.indexItem.markerKey);
      }
    });
    updateIndexedRow(row, item);
    return row;
  }

  function indexAllowedForSnapshot(snapshot) {
    return billingAllowsIndex(billing.getView(), Boolean(snapshot?.longChatTrialActive));
  }

  function refreshLongChatQuota(routeKey = state.routeKey) {
    if (!routeKey || typeof chrome.runtime?.sendMessage !== "function") return;
    Promise.resolve(chrome.runtime.sendMessage({ type: "POLARIS_BILLING", action: "long-chat-quota", routeKey })).then((result) => {
      if (!result?.ok || !result.quota || state.routeKey !== routeKey) return;
      state.longChatQuota = result.quota;
      render();
    }).catch(() => {});
  }

  function shouldShowLongChatPrompt(snapshot) {
    const view = billing.getView();
    if (!view?.available || view.fullAccess === true || indexAllowedForSnapshot(snapshot)) return false;
    if (!snapshot?.hasConversation || !snapshot.routeKey || state.dismissedLongChatPromptRoutes.has(snapshot.routeKey)) return false;
    const index = snapshot.conversationIndex;
    const hasUnmountedHistory = Boolean(index && index.coverage === "loaded" && Number(index.count) >= 6);
    const hasLongMountedChat = (snapshot.markerItems || []).filter((item) => item.type === "user").length >= 8;
    return hasUnmountedHistory || hasLongMountedChat;
  }

  async function activateLongChatTrial(button) {
    if (button) button.disabled = true;
    try {
      const result = await chrome.runtime.sendMessage({
        type: "POLARIS_WINDOW_COMMAND",
        command: "activate-long-chat-trial",
        expectedTabId: state.sourceTabId,
        expectedRouteKey: state.routeKey,
        backfillConsent: "granted",
        expectResult: true
      });
      if (result?.ok) {
        refreshLongChatQuota();
        requestSourceState();
        return;
      }
    } catch {}
    if (button) button.disabled = false;
    refreshLongChatQuota();
  }

  function renderPinLimitPrompt() {
    const priceLabel = billing.formatPrice();
    const banner = element("aside", "long-chat-prompt pin-limit-prompt");
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", locale === "zh" ? "星标数量上限提示" : "Pin limit reached");
    const header = element("div", "long-chat-prompt-header");
    header.append(element("strong", "long-chat-prompt-title", locale === "zh"
      ? `单对话免费可星标 ${FREE_PIN_LIMIT_PER_ROUTE} 个重点`
      : `Free includes ${FREE_PIN_LIMIT_PER_ROUTE} pins per chat`));
    const close = element("button", "long-chat-prompt-close");
    close.type = "button";
    close.setAttribute("aria-label", locale === "zh" ? "关闭" : "Dismiss");
    close.title = close.getAttribute("aria-label");
    const closeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    closeSvg.setAttribute("viewBox", "0 0 24 24");
    closeSvg.setAttribute("aria-hidden", "true");
    const closePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    closePath.setAttribute("d", "M6 6l12 12M18 6 6 18");
    closeSvg.appendChild(closePath);
    close.appendChild(closeSvg);
    close.addEventListener("click", () => { state.pinLimitRoute = ""; render(); });
    header.append(close);

    const copy = element("p", "long-chat-prompt-copy", priceLabel
      ? (locale === "zh"
        ? `一次买断 Polaris Pro（${priceLabel}），即可无限星标、局部精选导出、一键续聊与导出 PDF。`
        : `Buy Polaris Pro once (${priceLabel}) for unlimited pins, pinned-only exports, Handoff, and PDF views.`)
      : (locale === "zh"
        ? "解锁 Polaris Pro 即可无限星标、局部精选导出与无限长对话。"
        : "Unlock Polaris Pro for unlimited pins, pinned exports, and long conversations."));
    const actions = element("div", "long-chat-prompt-actions");
    const cta = element("button", "settings-diagnostic-primary long-chat-prompt-cta", priceLabel
      ? (locale === "zh" ? `以 ${priceLabel} 买断 Pro` : `Unlock Pro · ${priceLabel}`)
      : (locale === "zh" ? "解锁 Polaris Pro" : "Unlock Polaris Pro"));
    cta.type = "button";
    cta.addEventListener("click", () => {
      state.pinLimitRoute = "";
      if (priceLabel) billing.startCheckout();
      else billing.open("upgrade");
    });
    actions.append(cta);
    banner.append(header, copy, actions);
    return banner;
  }

  function shouldShowSearchProNudge(snapshot) {
    if (state.activeTab !== "navigation" || !snapshot?.hasConversation) return false;
    if (!state.markerQuery.trim()) return false;
    if (canSearchConversation(snapshot)) return false;
    const view = billing.getView();
    if (!view?.available || view.fullAccess === true) return false;
    const hasUnmountedHistory = Boolean(snapshot.conversationIndex?.coverage === "loaded");
    const hasMultipleTurns = (snapshot.markerItems || []).filter((item) => item.type === "user").length >= 4;
    return hasUnmountedHistory || hasMultipleTurns;
  }

  function renderSearchProNudge() {
    const canTryFree = state.longChatQuota ? !state.longChatQuota.locked : true;
    const priceLabel = billing.formatPrice();
    const banner = element("aside", "search-pro-nudge");
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", locale === "zh" ? "全文检索升级提示" : "Full-history search");
    banner.append(element("p", "search-pro-nudge-copy", canTryFree
      ? (locale === "zh" ? "当前仅检索页面已显示内容；开启长对话模式可全文搜索已折叠历史。" : "Searching visible messages only; enable Long chat mode to search all loaded history.")
      : (locale === "zh"
        ? `当前仅检索页面已显示内容；买断 Pro${priceLabel ? `（${priceLabel}）` : ""}即可全文检索全部长对话历史。`
        : `Searching visible messages only; get Pro${priceLabel ? ` (${priceLabel})` : ""} to search full long-chat history.`)));
    const action = element("button", "secondary-button search-pro-nudge-cta", canTryFree
      ? (locale === "zh" ? "免费开启全文搜索" : "Try full search free")
      : (priceLabel ? (locale === "zh" ? `以 ${priceLabel} 解锁 Pro` : `Get Pro · ${priceLabel}`) : (locale === "zh" ? "解锁 Pro" : "Unlock Pro")));
    action.type = "button";
    action.addEventListener("click", () => {
      if (canTryFree) void activateLongChatTrial(action);
      else if (priceLabel) billing.startCheckout();
      else billing.open("upgrade");
    });
    banner.append(action);
    return banner;
  }

  function renderLongChatPrompt(snapshot) {
    const quota = state.longChatQuota;
    const canTryFree = quota ? !quota.locked : true;
    const priceLabel = billing.formatPrice();
    const banner = element("aside", "long-chat-prompt");
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", locale === "zh" ? "长对话模式提示" : "Long conversation mode");

    const header = element("div", "long-chat-prompt-header");
    header.append(element("strong", "long-chat-prompt-title", canTryFree
      ? (locale === "zh" ? "长对话内容可能随滚动折叠" : "Earlier messages may unload as you scroll")
      : (locale === "zh" ? "今日免费长对话体验已用完" : "Daily free long-chat trial used")));
    const close = element("button", "long-chat-prompt-close");
    close.type = "button";
    close.setAttribute("aria-label", locale === "zh" ? "暂不提示" : "Dismiss");
    close.title = locale === "zh" ? "暂不提示" : "Dismiss";
    const closeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    closeSvg.setAttribute("viewBox", "0 0 24 24");
    closeSvg.setAttribute("aria-hidden", "true");
    const closePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    closePath.setAttribute("d", "M6 6l12 12M18 6 6 18");
    closeSvg.appendChild(closePath);
    close.appendChild(closeSvg);
    close.addEventListener("click", () => {
      if (snapshot.routeKey) state.dismissedLongChatPromptRoutes.add(snapshot.routeKey);
      render();
    });
    header.append(close);

    const copy = element("p", "long-chat-prompt-copy", canTryFree
      ? (locale === "zh"
        ? "免费开启本对话的「长对话模式」，保留已加载目录、全文搜索与屏外防卡顿（每日可免费体验 1 个长会话）。"
        : "Try Long conversation mode free on this chat to keep loaded history, search all messages, and reduce lag (1 free chat per day).")
      : (locale === "zh"
        ? `一次买断 Pro${priceLabel ? `（${priceLabel}）` : ""}即可在所有长对话中无限使用，并解锁全部 11 个平台。`
        : `Unlock unlimited long chats and all 11 platforms with a one-time Pro purchase${priceLabel ? ` (${priceLabel})` : ""}.`));

    const actions = element("div", "long-chat-prompt-actions");
    if (canTryFree) {
      const tryButton = element("button", "settings-diagnostic-primary long-chat-prompt-cta", locale === "zh" ? "免费开启长对话模式" : "Try free on this chat");
      tryButton.type = "button";
      tryButton.addEventListener("click", () => { void activateLongChatTrial(tryButton); });
      actions.append(tryButton);
    } else {
      const proButton = element("button", "settings-diagnostic-primary long-chat-prompt-cta", priceLabel
        ? (locale === "zh" ? `以 ${priceLabel} 买断 Pro` : `Get Pro · ${priceLabel}`)
        : (locale === "zh" ? "解锁 Polaris Pro" : "Unlock Polaris Pro"));
      proButton.type = "button";
      proButton.addEventListener("click", () => (priceLabel ? billing.startCheckout() : billing.open("upgrade")));
      actions.append(proButton);
    }

    banner.append(header, copy, actions);
    return banner;
  }

  function supportsIndexedSearch(snapshot) {
    return Boolean(snapshot?.hasConversation && snapshot?.conversationIndex && Number(snapshot.conversationIndex.count) > 0);
  }

  function canSearchConversation(snapshot) {
    return Boolean(snapshot?.conversationIndex && indexAllowedForSnapshot(snapshot)
      && normalizeHistoryMode(snapshot.config?.historyMode) === "loaded");
  }

  function indexStatusText(index) {
    if (!index) return locale === "zh" ? "仅显示页面上已加载的内容" : "Showing messages already loaded on the page";
    const count = Number(index.count) || 0;
    if (["partial", "error"].includes(index.phase)) return locale === "zh"
      ? `已索引 ${count} 条已加载消息，部分页面内容暂时无法解析`
      : `${count} loaded messages indexed. Some page content could not be parsed.`;
    return locale === "zh" ? `已索引 ${count} 条已加载消息` : `${count} loaded messages indexed`;
  }

  function renderIndexSettings(snapshot) {
    const section = element("section", "settings-section index-settings");
    section.append(element("h2", "settings-section-title", locale === "zh" ? "长对话阅读" : "Long conversations"));
    const current = element("div", "index-current");
    const status = element("p", "index-current-status"); status.setAttribute("role", "status");
    current.append(element("h3", "index-current-title"), status); section.append(current);
    const cards = element("fieldset", "index-mode-cards");
    const legend = element("legend", "sr-only", locale === "zh" ? "读取方式" : "How to load messages"); cards.append(legend);
    for (const [mode, title, description] of [
      ["default", locale === "zh" ? "标准模式" : "Standard mode", locale === "zh" ? "只显示页面当前的消息" : "Only messages on the page"],
      ["loaded", locale === "zh" ? "长对话模式" : "Long conversation mode", locale === "zh" ? "保留已加载消息，可搜索与导出" : "Keep loaded messages to search and export"]
    ]) {
      const card = element("label", "index-mode-card");
      const input = document.createElement("input"); input.type = "radio"; input.name = "history-mode"; input.value = mode;
      input.dataset.settingsFocus = `history-${mode}`;
      input.addEventListener("change", async () => {
        if (input.checked && mode === "loaded" && !indexAllowedForSnapshot(state.snapshot)) {
          if (state.longChatQuota && !state.longChatQuota.locked && state.routeKey) {
            input.disabled = true;
            try {
              const res = await chrome.runtime.sendMessage({
                type: "POLARIS_WINDOW_COMMAND",
                command: "activate-long-chat-trial",
                expectedTabId: state.sourceTabId,
                expectedRouteKey: state.routeKey,
                expectResult: true
              });
              input.disabled = false;
              if (res?.ok) {
                refreshLongChatQuota();
                if (!state.snapshot?.config?.backfillConsent) {
                  consent.hidden = false;
                  consent.querySelector("button")?.focus({ preventScroll: true });
                }
                return;
              }
            } catch {
              input.disabled = false;
            }
          }
          input.checked = false; billing.open(); return;
        }
        if (input.checked) {
          // Automatic backfill needs the user's own decision before it can run.
          if (mode === "loaded" && !state.snapshot?.config?.backfillConsent
            && normalizeHistoryMode(state.snapshot?.config?.historyMode) !== "loaded") {
            consent.hidden = false; consent.querySelector("button")?.focus({ preventScroll: true });
            return;
          }
          enableMode(mode, {});
        }
      });
      const heading = element("strong", "", title);
      if (mode === "loaded") heading.append(" ", element("span", "index-mode-badge", locale === "zh" ? "推荐" : "Recommended"));
      const copy = element("span", "index-mode-copy"); copy.append(heading, element("span", "", description));
      card.append(input, copy); cards.append(card);
    }
    function enableMode(mode, patch) {
      consent.hidden = true;
      if (mode === "loaded" && normalizeHistoryMode(state.snapshot?.config?.historyMode) !== "loaded") {
        if (state.previousContentTab === "navigation") state.returnScrollY = 0;
        state.returnFocusTarget = "settings";
        closeSettings();
      }
      send({ command: "update-config", patch: { historyMode: mode, ...patch } });
    }
    const disclosure = locale === "zh"
      ? "自动补齐只在你打开的自己的对话中运行：在遮罩下滚动网页自身的消息列表，让已下发到浏览器的更早消息显示出来，再读进本页内存，结束后恢复阅读位置。不调用网站接口、不读取凭据、不在后台标签页运行；分享页不补齐。内容不写入磁盘、不同步，操作网页即可停止。"
      : "Automatic backfill runs only in your own open chat: beneath a cover it scrolls the page's own message list so earlier messages already delivered to your browser render, reads them into this page's memory, then restores your place. It never calls website APIs, reads credentials or runs in background tabs, and skips shared chats. Content is never written to disk or synchronized; use the page to stop it.";
    const consent = element("div", "index-reset-confirm"); consent.hidden = true; consent.dataset.backfillConsent = "true";
    consent.append(element("p", "index-current-status", disclosure));
    const consentActions = element("div", "index-notice-actions");
    const grant = element("button", "secondary-button", locale === "zh" ? "开启自动补齐" : "Turn on automatic backfill");
    grant.type = "button"; grant.addEventListener("click", () => enableMode("loaded", { backfillConsent: "granted" }));
    const decline = element("button", "secondary-button", locale === "zh" ? "暂不，仅保留已加载内容" : "Not now, keep loaded messages only");
    decline.type = "button"; decline.addEventListener("click", () => enableMode("loaded", { backfillConsent: "declined" }));
    consentActions.append(grant, decline); consent.append(consentActions);
    const autoLabel = element("label", "index-backfill-toggle"); autoLabel.dataset.backfillToggle = "true";
    const auto = document.createElement("input"); auto.type = "checkbox";
    auto.addEventListener("change", () => send({ command: "update-config", patch: { backfillConsent: auto.checked ? "granted" : "declined" } }));
    const autoCopy = element("span", "index-mode-copy");
    autoCopy.append(element("strong", "", locale === "zh" ? "自动补齐更早消息" : "Automatically backfill earlier messages"),
      element("span", "", locale === "zh" ? "在遮罩下加载更早消息，不调用网站接口" : "Loads earlier messages beneath a cover, without website APIs"));
    autoLabel.append(auto, autoCopy);
    const containmentLabel = element("label", "index-backfill-toggle"); containmentLabel.dataset.renderContainmentToggle = "true";
    const containment = document.createElement("input"); containment.type = "checkbox";
    containment.addEventListener("change", () => send({ command: "update-config", patch: { renderContainment: containment.checked } }));
    const containmentCopy = element("span", "index-mode-copy");
    containmentCopy.append(element("strong", "", locale === "zh" ? "屏外消息渲染优化" : "Off-screen rendering optimization"),
      element("span", "", locale === "zh" ? "对远离视口的已加载消息启用 CSS 渲染隔离，减轻长对话卡顿" : "Apply CSS content-visibility to far off-screen messages to reduce long-chat lag"));
    containmentLabel.append(containment, containmentCopy);
    section.append(cards, consent, autoLabel, containmentLabel);
    const retry = element("button", "secondary-button", locale === "zh" ? "重试读取" : "Retry reading");
    retry.type = "button"; retry.dataset.indexRetry = "true"; retry.dataset.settingsFocus = "retry-conversation-index";
    retry.addEventListener("click", () => send({ command: "retry-conversation-index", expectedTabId: state.sourceTabId,
      expectedRouteKey: state.routeKey, generation: state.snapshot?.conversationIndex?.generation }));
    section.append(retry);
    const rebuild = element("button", "secondary-button", locale === "zh" ? "清除并重建当前索引" : "Clear and rebuild this index");
    rebuild.type = "button"; rebuild.dataset.indexRebuild = "true"; rebuild.dataset.settingsFocus = "rebuild-conversation-index";
    const confirmation = element("div", "index-reset-confirm"); confirmation.hidden = true; confirmation.dataset.indexResetConfirm = "true";
    confirmation.append(element("p", "index-current-status", locale === "zh"
      ? "将清除本页保留的历史，仅按当前页面已加载内容重建。网页已移除的消息将从目录、搜索和导出中移除。"
      : "Retained history will be cleared. Only messages currently loaded on the page will be indexed again. Unmounted messages will leave the outline, search and exports."));
    const resetActions = element("div", "index-notice-actions");
    const apply = element("button", "secondary-button", locale === "zh" ? "确认清除并重建" : "Confirm clear and rebuild");
    apply.type = "button"; apply.dataset.indexResetApply = "true";
    const cancel = element("button", "secondary-button", locale === "zh" ? "取消" : "Cancel");
    cancel.type = "button"; cancel.dataset.indexResetCancel = "true";
    const resetStatus = element("p", "index-current-status"); resetStatus.dataset.indexResetStatus = "true"; resetStatus.setAttribute("role", "status");
    let resetTarget = null;
    rebuild.addEventListener("click", () => {
      resetTarget = { expectedTabId: state.sourceTabId, expectedRouteKey: state.routeKey, generation: state.snapshot?.conversationIndex?.generation };
      confirmation.dataset.target = JSON.stringify(resetTarget); confirmation.hidden = false; resetStatus.textContent = "";
    });
    cancel.addEventListener("click", () => { confirmation.hidden = true; resetTarget = null; rebuild.focus({ preventScroll: true }); });
    apply.addEventListener("click", async () => {
      if (!resetTarget || confirmation.hidden) return;
      const target = resetTarget; resetTarget = null; confirmation.hidden = true;
      rebuild.disabled = true; rebuild.dataset.busy = "true";
      resetStatus.textContent = locale === "zh" ? "正在重建当前索引…" : "Rebuilding this index…";
      try {
        const result = await chrome.runtime.sendMessage({ type: "POLARIS_WINDOW_COMMAND", command: "rebuild-conversation-index", ...target, expectResult: true });
        if (state.sourceTabId !== target.expectedTabId || state.routeKey !== target.expectedRouteKey) return;
        resetStatus.textContent = result?.ok ? (locale === "zh" ? "已按当前页面重建索引。" : "Index rebuilt from the current page.")
          : (locale === "zh" ? "暂时无法重建，请重试。" : "Could not rebuild. Please try again.");
      } catch {
        if (state.sourceTabId === target.expectedTabId && state.routeKey === target.expectedRouteKey)
          resetStatus.textContent = locale === "zh" ? "暂时无法重建，请重试。" : "Could not rebuild. Please try again.";
      }
      finally { rebuild.dataset.busy = "false"; syncIndexSettings(section, state.snapshot || snapshot); }
    });
    resetActions.append(apply, cancel); confirmation.append(resetActions);
    section.append(rebuild, confirmation, resetStatus);
    syncIndexSettings(section, snapshot);
    return section;
  }

  function syncIndexSettings(panel, snapshot) {
    const index = snapshot.conversationIndex;
    const section = panel.matches(".index-settings") ? panel : panel.querySelector(".index-settings");
    if (!section) return;
    const currentTitle = section.querySelector(".index-current-title");
    currentTitle.textContent = snapshot.conversationTitle || (locale === "zh" ? "当前对话" : "Current chat");
    currentTitle.title = currentTitle.textContent;
    section.querySelector(".index-current-status").textContent = indexStatusText(index);
    section.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.checked = input.value === (indexAllowedForSnapshot(snapshot) ? normalizeHistoryMode(snapshot.config?.historyMode) : "default");
      input.closest("label").classList.toggle("is-selected", input.checked);
    });
    const toggle = section.querySelector("[data-backfill-toggle]");
    const inLongMode = normalizeHistoryMode(snapshot.config?.historyMode) === "loaded" && indexAllowedForSnapshot(snapshot);
    toggle.hidden = !inLongMode;
    toggle.querySelector("input").checked = snapshot.config?.backfillConsent === "granted";
    const containmentToggle = section.querySelector("[data-render-containment-toggle]");
    if (containmentToggle) {
      containmentToggle.hidden = !inLongMode;
      containmentToggle.querySelector("input").checked = Boolean(snapshot.config?.renderContainment);
    }
    const retry = section.querySelector("[data-index-retry]");
    retry.hidden = !index || !["error", "partial"].includes(index.phase);
    retry.disabled = index?.phase === "loading";
    const rebuild = section.querySelector("[data-index-rebuild]");
    rebuild.hidden = !index;
    rebuild.disabled = index?.phase === "loading" || rebuild.dataset.busy === "true";
    const confirmation = section.querySelector("[data-index-reset-confirm]");
    const target = JSON.stringify({ expectedTabId: state.sourceTabId, expectedRouteKey: state.routeKey, generation: index?.generation });
    if (confirmation.dataset.target !== target) {
      confirmation.hidden = true; confirmation.dataset.target = target;
      if (rebuild.dataset.busy !== "true") section.querySelector("[data-index-reset-status]").textContent = "";
    }
  }

  function isPotentialConversationRoute(routeKey) {
    if (!routeKey) return false;
    try {
      const path = new URL(routeKey).pathname.replace(/\/+$/, "") || "/";
      return !["/", "/new", "/app", "/chat", "/ai_chat"].includes(path);
    } catch {
      return false;
    }
  }

  function filterItems(items, query) {
    if (!String(query || "").trim()) return items;
    return items.filter((item) => matchesSearch(query, item.title || item.preview || ""));
  }

  function windowMarkerRenderItem(item) {
    const pinned = isMarkerPinned(item.markerKey);
    const activeOcc = state.markerQuery.trim() ? activeSearchOccurrence(state.snapshot) : null;
    const isSearchCurrent = Boolean(activeOcc && activeOcc.kind === "maker" && activeOcc.key === item.key);
    return {
      ...item,
      isActive: Boolean(item.markerKey && item.markerKey === state.snapshot?.activeMarkerKey),
      isPinned: pinned,
      isSearchCurrent,
      signature: JSON.stringify([
        item.type,
        item.title,
        item.preview,
        item.remainder,
        item.ariaLabel,
        item.isExpanded,
        item.thumbnailSrc,
        item.imageCount,
        item.branch || "",
        item.branchTargetKey || "",
        item.markerKey && item.markerKey === state.snapshot?.activeMarkerKey,
        pinned,
        isSearchCurrent
      ])
    };
  }

  function markerContentSignature(item) {
    return JSON.stringify([item.type, item.title, item.preview, item.remainder]);
  }

  function syncWindowMarkerThumbnail(button, item) {
    let image = button.querySelector(":scope > .maker-thumb");
    if (item.type !== "user" || !item.thumbnailSrc) {
      image?.remove();
      return;
    }
    if (!(image instanceof HTMLImageElement)) {
      image = element("img", "maker-thumb");
      image.alt = "";
      image.addEventListener("load", () => {
        image.classList.remove("is-loading");
      });
      image.addEventListener("error", () => {
        image.remove();
      });
      image.tabIndex = 0;
      image.setAttribute("role", "button");
      image.setAttribute("aria-label", t("userMarker.openImage"));
      image.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        image.click();
      });
      image.addEventListener("click", (event) => {
        event.stopPropagation();
        dismissPreview?.();
        dismissPreview = showImagePreview(image, document.body, t, () => { dismissPreview = null; });
      });
      button.insertBefore(image, button.querySelector(":scope > .maker-copy"));
    }
    if (image.getAttribute("src") !== item.thumbnailSrc) {
      image.classList.add("is-loading");
      image.src = item.thumbnailSrc;
    }
  }

  function updateWindowMarker(button, item) {
    if (item.type === "empty") {
      button.className = "empty-search";
      button.dataset.markerRenderKey = item.key;
      button.textContent = item.message || "";
      return;
    }
    const wasStreaming = button.classList.contains("is-streaming");
    const pinned = Boolean(item.isPinned || isMarkerPinned(item.markerKey));
    button.className = `maker-card maker-card-${item.type}${item.isExpanded ? " is-expanded" : ""}${item.isActive ? " is-active" : ""}${pinned ? " is-pinned" : ""}${item.isSearchCurrent ? " is-search-current" : ""}`;
    button.classList.toggle("is-streaming", wasStreaming);
    button.dataset.markerRenderKey = item.key;
    button.dataset.markerContentSignature = markerContentSignature(item);
    button.dataset.itemType = item.type;
    button.dataset.markerKey = item.markerKey || "";
    button.dataset.groupKey = item.groupKey || "";
    button.dataset.foldKey = item.foldKey || "";
    button.setAttribute("aria-label", markerRowLabel(button, item, item.ariaLabel || item.title || item.preview || "Maker"));
    if (item.type === "fold") button.setAttribute("aria-expanded", String(Boolean(item.isExpanded)));
    const primaryText = item.title || item.preview || "";
    const title = button.querySelector(":scope .maker-title");
    if (item.type !== "user" || !title.textContent) {
      title.textContent = primaryText;
    }
    let remainder = button.querySelector(":scope .maker-remainder");
    if (item.type === "fold") {
      if (!(remainder instanceof HTMLElement)) {
        remainder = element("span", "maker-remainder");
        button.appendChild(remainder);
      }
      remainder.textContent = t("fold.more");
    } else {
      remainder?.remove();
    }
    syncWindowMarkerThumbnail(button, item);
    syncMarkerBranchBadge(button, item, { indexed: false });
    syncMarkerPinButton(button, ["ai", "user"].includes(item.type) ? item.markerKey : "", primaryText);
  }

  function renderMarker(item) {
    if (item.type === "empty") return element("p", "empty-search", item.message);
    const button = element("button", "maker-card");
    button.type = "button";
    const copy = element("span", "maker-copy");
    copy.append(element("span", "maker-title"));
    if (item.type === "ai") {
      const loader = element("img", "maker-streaming-loader");
      loader.src = chrome.runtime.getURL("icons/loader-2.svg");
      loader.alt = "";
      loader.setAttribute("aria-hidden", "true");
      button.append(loader);
    }
    button.append(copy);
    if (item.type === "user" || item.type === "fold") {
      const chevron = element("span", "maker-chevron");
      chevron.setAttribute("aria-hidden", "true");
      if (item.type === "fold") button.prepend(chevron);
      else button.append(chevron);
    }
    button.addEventListener("click", () => {
      const itemType = button.dataset.itemType;
      if (itemType === "recognition") openContentRecognition();
      if (itemType === "ai") {
        send({ command: "jump-to-marker", markerKey: button.dataset.markerKey || "" });
        recordPositiveAction("jump");
      }
      if (itemType === "user") send({ command: "toggle-user-group", groupKey: button.dataset.groupKey || "" });
      if (itemType === "fold") send({ command: "toggle-fold-group", foldKey: button.dataset.foldKey || "" });
      if (itemType === "earlier") send({ command: "toggle-earlier-groups" });
    });
    button.addEventListener("keydown", (event) => {
      if (event.key.toLowerCase() === "p" && button.dataset.markerKey && ["ai", "user"].includes(button.dataset.itemType)) {
        event.preventDefault();
        togglePinnedMarker(button.dataset.markerKey);
      }
    });
    updateWindowMarker(button, item);
    return button;
  }

  function renderChapters(snapshot) {
    const retained = state.retainedReading;
    const activeOcc = state.activeTab === "chapters" && state.chapterQuery.trim()
      ? activeSearchOccurrence(snapshot)
      : null;
    const view = chapterReader.update({
      conversationKey: `${state.sourceTabId}:${state.routeKey}:${snapshot.conversationIndex?.generation || "dom"}${retained ? `:retained:${retained.markerKey}` : ""}`,
      nodes: retained ? [retained] : state.treeChapters,
      preferredKey: retained?.markerKey || snapshot.activeMarkerKey,
      query: state.chapterQuery,
      onlyPinned: state.chaptersOnlyPinned,
      activeMatchKey: activeOcc?.markerKey || "",
      ready: Boolean(retained) || state.chaptersStatus === "ready" || !snapshot.hasConversation,
      virtualized: Boolean(snapshot.conversationIndex),
      contentRevision: snapshot.conversationIndex?.revision || 0
    });
    if (retained) {
      const wrapper = element("div", "retained-reading");
      const bar = element("div", "retained-reading-status");
      bar.append(element("span", "", locale === "zh" ? "已保留的内容" : "Retained content"));
      const back = element("button", "secondary-button retained-reading-back", locale === "zh" ? "返回目录" : "Back to TOC");
      back.type = "button"; back.addEventListener("click", () => { state.retainedReading = null; changeContentMode("navigation"); });
      bar.append(back); wrapper.append(bar, view); return wrapper;
    }
    return view;
  }

  function renderSettings(snapshot, existingPanel) {
    if (existingPanel?.dataset.settingsPage === state.settingsPage) {
      if (state.settingsPage === "preferences") { syncSettingsPreferences(existingPanel, snapshot); syncIndexSettings(existingPanel, snapshot); }
      return existingPanel;
    }
    const panel = state.settingsPage === "preferences" ? renderSettingsPreferences(snapshot) : element("div", "settings-panel");
    panel.dataset.settingsPage = state.settingsPage;
    if (state.settingsPage === "license") billing.mountSettings(panel);
    if (state.settingsPage === "menu") {
      const entry = element("section", "settings-pro-entry");
      billing.mountSettingsEntry(entry);
      panel.appendChild(entry);
      const menu = element("nav", "settings-section settings-menu settings-home-menu");
      menu.setAttribute("aria-label", t("settings.page.menu"));
      for (const page of settingsDestinations.filter((page) => page !== "license")) {
        const row = element("button", "settings-menu-row");
        row.type = "button";
        row.dataset.settingsDestination = page;
        row.dataset.settingsFocus = `page-${page}`;
        row.append(createSettingsMenuIcon(page), element("span", "settings-menu-label", t(`settings.page.${page}`)));
        row.addEventListener("click", () => openSettingsPage(page));
        menu.appendChild(row);
      }
      menu.appendChild(settingsExternalLink(t("settings.privacy"), "https://polaris-ai.work/privacy.html", "privacy", createSettingsMenuIcon("privacy")));
      panel.appendChild(menu);
    } else if (state.settingsPage === "help") renderSettingsHelp(panel);
    else if (state.settingsPage === "feedback") renderSettingsFeedback(panel);
    else if (state.settingsPage === "updates") renderSettingsUpdates(panel);
    else if (state.settingsPage === "about") renderSettingsAbout(panel);
    return panel;
  }

  function createSettingsMenuIcon(page) {
    // Preferences and updates use Lucide paths from Iconify; see icons/LICENSE-lucide.txt.
    const paths = {
      license: ["M12 3 3 7v5c0 5 4 8 9 10 5-2 9-5 9-10V7l-9-4Z", "m8 12 3 3 5-6"],
      preferences: ["M10 5H3m9 14H3M14 3v4m2 10v4m5-9h-9m9 7h-5m5-14h-7m-6 5v4m0-2H3"],
      help: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2.5-2.5 4 M12 17h.01"],
      feedback: ["M4 5h16v12H8l-4 3V5Z"],
      updates: ["M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594zM20 2v4m2-2h-4", "M6 20a2 2 0 1 0-4 0a2 2 0 1 0 4 0Z"],
      about: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M12 11v5 M12 8h.01"],
      privacy: ["M12 2 4 5v6c0 5 3.4 8.7 8 11 4.6-2.3 8-6 8-11V5l-8-3Z", "M9 12l2 2 4-4"]
    };
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.classList.add("settings-menu-icon");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    for (const d of paths[page]) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      icon.appendChild(path);
    }
    return icon;
  }

  function renderSettingsPreferences(snapshot) {
    const panel = element("div", "settings-panel");
    const config = snapshot.config || {};
    panel.append(renderIndexSettings(snapshot));
    const displaySection = element("section", "settings-section");
    displaySection.appendChild(element("h2", "settings-section-title", locale === "zh" ? "目录显示" : "Outline display"));
    [["maxVisibleUserGroups", locale === "zh" ? "显示最近几轮对话" : "Recent turns to show", 1, 80], ["foldThreshold", locale === "zh" ? "每组目录条数" : "Outline items per group", 2, 80]].forEach(([key, label, min, max]) => {
      const wrapper = element("label", "settings-range");
      const line = element("span", "settings-range-line");
      line.append(element("span", "settings-label", label), element("output", "settings-value", String(config[key] ?? min)));
      const input = document.createElement("input");
      input.type = "range";
      input.dataset.configKey = key;
      input.dataset.settingsFocus = key;
      input.setAttribute("aria-label", label);
      input.min = String(min);
      input.max = String(max);
      input.value = String(config[key] ?? min);
      input.addEventListener("input", () => { line.querySelector("output").textContent = input.value; send({ command: "update-config", patch: { [key]: Number(input.value) } }); });
      wrapper.append(line, input);
      displaySection.appendChild(wrapper);
    });
    const launcherToggle = element("label", "index-backfill-toggle");
    launcherToggle.dataset.launcherToggle = "true";
    const launcherInput = document.createElement("input");
    launcherInput.type = "checkbox";
    launcherInput.dataset.settingsFocus = "showInPageLauncher";
    launcherInput.checked = config.showInPageLauncher !== false;
    launcherInput.addEventListener("change", () => send({ command: "update-config", patch: { showInPageLauncher: launcherInput.checked } }));
    const launcherCopy = element("span", "index-mode-copy");
    launcherCopy.append(
      element("strong", "", locale === "zh" ? "显示页内快捷入口" : "Show in-page launcher"),
      element("span", "", locale === "zh" ? "侧栏关闭时，在长对话右下角显示悬浮打开按钮" : "Show a floating button on long chats when the sidepanel is closed")
    );
    launcherToggle.append(launcherInput, launcherCopy);
    displaySection.appendChild(launcherToggle);
    panel.appendChild(displaySection);
    const recognitionSection = element("section", "settings-section");
    recognitionSection.appendChild(element("h2", "settings-section-title", locale === "zh" ? "内容识别" : "Content recognition"));
    const types = element("fieldset", "settings-types");
    types.appendChild(element("legend", "settings-legend", locale === "zh" ? "Maker 类型" : "Maker types"));
    [["strong", locale === "zh" ? "粗体文本" : "Bold text"], ["orderedList", locale === "zh" ? "有序列表" : "Ordered list"], ["unorderedList", locale === "zh" ? "无序列表" : "Unordered list"]].forEach(([key, label]) => {
      const checkbox = element("label", "settings-check");
      const input = document.createElement("input");
      input.type = "checkbox";
      const platform = snapshot.platform || "default";
      const configKey = key === "strong" ? "enabledStrongByPlatform" : key === "orderedList" ? "enabledOrderedListByPlatform" : "enabledUnorderedListByPlatform";
      input.dataset.configKey = configKey;
      input.dataset.settingsFocus = key;
      input.checked = Boolean(config[configKey]?.[platform]);
      input.addEventListener("change", () => send({ command: "update-config", patch: { [configKey]: { [state.snapshot?.platform || "default"]: input.checked } } }));
      checkbox.append(input, element("span", "settings-check-label", label));
      types.appendChild(checkbox);
    });
    recognitionSection.appendChild(types);
    const levels = element("fieldset", "settings-types");
    levels.appendChild(element("legend", "settings-legend", locale === "zh" ? "标题级别" : "Heading levels"));
    const platform = snapshot.platform || "default";
    const selectedLevels = Array.isArray(config.enabledLevelsByPlatform?.[platform])
      ? config.enabledLevelsByPlatform[platform]
      : [1, 2, 3];
    [1, 2, 3, 4].forEach((level) => {
      const checkbox = element("label", "settings-check");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = selectedLevels.includes(level);
      input.value = String(level);
      input.dataset.headingLevel = String(level);
      input.dataset.settingsFocus = `heading-${level}`;
      input.disabled = input.checked && selectedLevels.length <= 1;
      input.addEventListener("change", () => {
        const nextLevels = [...levels.querySelectorAll("input:checked")].map((control) => Number(control.value));
        if (!nextLevels.length) { input.checked = true; return; }
        levels.querySelectorAll("input").forEach((control) => { control.disabled = control.checked && nextLevels.length === 1; });
        send({ command: "update-config", patch: { enabledLevelsByPlatform: { [state.snapshot?.platform || "default"]: nextLevels } } });
      });
      checkbox.append(input, element("span", "settings-check-label", `H${level}`));
      levels.appendChild(checkbox);
    });
    recognitionSection.appendChild(levels);
    panel.appendChild(recognitionSection);
    const actions = element("div", "settings-footer");
    actions.appendChild(settingsCommandButton(t("settings.preferences.reset"), "reset-config"));
    recognitionSection.appendChild(actions);
    return panel;
  }

  function settingsCommandButton(label, command) {
    const button = element("button", "secondary-button", label);
    button.type = "button";
    button.dataset.settingsFocus = command;
    button.addEventListener("click", () => send({ command }));
    return button;
  }

  function syncSettingsPreferences(panel, snapshot) {
    const config = snapshot.config || {};
    const platform = snapshot.platform || "default";
    panel.querySelectorAll('input[type="range"]').forEach((input) => {
      input.value = String(config[input.dataset.configKey] ?? input.min);
      input.closest("label").querySelector("output").textContent = input.value;
    });
    panel.querySelectorAll('input[type="checkbox"][data-config-key]').forEach((input) => {
      input.checked = Boolean(config[input.dataset.configKey]?.[platform]);
    });
    const launcherInput = panel.querySelector("[data-launcher-toggle] input");
    if (launcherInput) launcherInput.checked = config.showInPageLauncher !== false;
    const selectedLevels = config.enabledLevelsByPlatform?.[platform] || [1, 2, 3];
    panel.querySelectorAll("[data-heading-level]").forEach((input) => {
      input.checked = selectedLevels.includes(Number(input.dataset.headingLevel));
      input.disabled = input.checked && selectedLevels.length === 1;
    });
  }

  function renderSettingsHelp(panel) {
    const guide = element("section", "settings-section settings-onboarding");
    const guideCopy = element("div", "");
    guideCopy.append(element("h2", "settings-section-title", t("settings.help.onboardingTitle")), element("p", "settings-onboarding-copy", t("settings.help.onboardingCopy")));
    const guideButton = element("button", "secondary-button", t("settings.help.onboardingAction"));
    guideButton.type = "button";
    guideButton.dataset.settingsFocus = "onboarding";
    guideButton.addEventListener("click", () => onboarding.open());
    guide.append(guideCopy, guideButton);
    panel.appendChild(guide);
    const section = element("section", "settings-section");
    section.appendChild(element("h2", "settings-section-title", t("settings.help.stepsTitle")));
    const steps = element("ol", "settings-diagnostic-steps");
    for (const [index, imageName] of ["reproduce", "download", "attach", "send"].entries()) {
      const step = element("li", "settings-diagnostic-step");
      step.appendChild(element("p", "settings-step-text", t(`settings.help.step${index + 1}`)));
      const image = element("img", "settings-step-image");
      image.src = chrome.runtime.getURL(`icons/diagnostics-${imageName}.png`);
      image.alt = "";
      image.width = 640;
      image.height = 240;
      step.appendChild(image);
      steps.appendChild(step);
    }
    section.appendChild(steps);
    const actions = element("div", "settings-footer settings-diagnostic-actions");
    const status = element("p", "settings-diagnostic-status");
    status.setAttribute("role", "status");
    async function runDiagnostic(command) {
      try {
        const result = await chrome.runtime.sendMessage({
          type: "POLARIS_WINDOW_COMMAND", command, expectResult: true,
          expectedTabId: state.sourceTabId, expectedRouteKey: state.routeKey
        });
        const successKey = command === "send-diagnostics"
          ? "settings.diagnostics.sendSuccess" : "settings.diagnostics.downloadSuccess";
        status.textContent = result?.diagnosticStatus || t(result?.ok ? successKey : "settings.diagnostics.failure");
      } catch {
        status.textContent = t("settings.diagnostics.failure");
      }
    }
    const sendButton = element("button", "settings-diagnostic-primary", t("settings.help.send"));
    sendButton.type = "button";
    sendButton.dataset.settingsFocus = "send-diagnostics";
    sendButton.addEventListener("click", () => { void runDiagnostic("send-diagnostics"); });
    const downloadButton = element("button", "secondary-button", t("settings.help.download"));
    downloadButton.type = "button";
    downloadButton.dataset.settingsFocus = "download-diagnostics";
    downloadButton.addEventListener("click", () => { void runDiagnostic("download-diagnostics"); });
    actions.append(sendButton, downloadButton);
    section.appendChild(actions);
    section.appendChild(status);
    const fallback = element("p", "settings-diagnostic-fallback", `${t("settings.help.emailFallback")} `);
    const email = element("a", "settings-email", "jefferyho.build@gmail.com");
    email.href = "mailto:jefferyho.build@gmail.com";
    email.dataset.settingsFocus = "diagnostic-email";
    fallback.appendChild(email);
    section.appendChild(fallback);
    panel.appendChild(section);
  }

  function settingsExternalLink(label, href, focusKey, leadingIcon = null) {
    const link = element("a", "settings-menu-row settings-external-link", leadingIcon ? "" : label);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.dataset.settingsFocus = focusKey;
    const icon = createBackIcon(document);
    icon.classList.add("settings-external-icon");
    icon.querySelector("path").setAttribute("d", "M15 3h6v6m0-6-9 9M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5");
    if (leadingIcon) link.append(leadingIcon, element("span", "settings-menu-label", label));
    link.appendChild(icon);
    return link;
  }

  function settingsSocialIcon(brand) {
    const icon = element("span", `settings-social-icon settings-social-${brand}`);
    icon.setAttribute("aria-hidden", "true");
    icon.style.setProperty("--settings-social-icon", `url("${chrome.runtime.getURL(`icons/social-${brand}.svg`)}")`);
    return icon;
  }

  function renderSettingsFeedback(panel) {
    const section = element("section", "settings-section settings-menu");
    section.append(
      settingsExternalLink(t("settings.feedback.github"), "https://github.com/Jeffery-Ho/Polaris-AI-Chat-Navigator/issues", "feedback-github"),
      settingsExternalLink(t("settings.feedback.email"), "mailto:jefferyho.build@gmail.com", "feedback-email")
    );
    panel.appendChild(section);
    const links = element("nav", "settings-feedback-icons");
    links.setAttribute("aria-label", t("contact.label"));
    for (const [brand, href] of [
      ["x", "https://x.com/JefferyHo_"],
      ["xiaohongshu", "https://xhslink.com/m/3wXO9kRBrLO"],
      ["discord", "https://discord.gg/cdrM7Xqmzh"]
    ]) {
      const label = t(`settings.feedback.${brand}`);
      const link = element("a", "settings-feedback-icon-link");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.title = label;
      link.setAttribute("aria-label", label);
      link.dataset.settingsFocus = `feedback-${brand}`;
      link.appendChild(settingsSocialIcon(brand));
      links.appendChild(link);
    }
    panel.appendChild(links);
  }

  function renderSettingsUpdates(panel) {
    const manifest = chrome.runtime.getManifest();
    for (const note of releaseNotesForUpdate(null, manifest.version, 3)) {
      const localized = note[locale] || note.en;
      const section = element("section", "settings-section settings-update-note");
      section.appendChild(element("h2", "settings-section-title", `${note.version} · ${localized.title}`));
      const changes = element("ul", "settings-update-changes");
      for (const change of localized.changes) changes.appendChild(element("li", "", change));
      section.appendChild(changes);
      panel.appendChild(section);
    }
    const allUpdates = element("a", "settings-link settings-updates-all", t("settings.updates.viewAll"));
    allUpdates.href = RELEASE_NOTES_URL;
    allUpdates.target = "_blank";
    allUpdates.rel = "noreferrer";
    panel.appendChild(allUpdates);
  }

  function renderSettingsAbout(panel) {
    const identity = element("section", "settings-section settings-about-identity");
    const icon = element("img", "settings-app-icon");
    icon.src = chrome.runtime.getURL("icons/gpt-voyager-icon-96.png");
    icon.alt = "";
    icon.width = 40;
    icon.height = 40;
    const manifest = chrome.runtime.getManifest();
    identity.append(icon, element("h2", "settings-app-name polaris-wordmark", "Polaris"), element("p", "settings-app-version", manifest.version_name || manifest.version));
    panel.appendChild(identity);
    const credit = element("p", "settings-about-copy");
    const [creditStart, creditEnd] = t("settings.about.developerCredit").split("{heart}");
    const heart = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    heart.classList.add("settings-about-heart");
    heart.setAttribute("viewBox", "0 0 24 24");
    heart.setAttribute("role", "img");
    heart.setAttribute("aria-label", t("settings.about.love"));
    const heartPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    heartPath.setAttribute("d", "M12 21s-7-4.35-9.5-8.5C.38 8.93 2.71 5 6.5 5c2.08 0 4.04 1.08 5.5 2.72C13.46 6.08 15.42 5 17.5 5c3.79 0 6.12 3.93 4 7.5C19 16.65 12 21 12 21Z");
    heart.appendChild(heartPath);
    credit.append(creditStart, heart, creditEnd);
    const story = element("section", "settings-about-story");
    story.append(
      element("h2", "settings-about-heading settings-about-headline", t("settings.about.headline")),
      element("p", "settings-about-copy", t("settings.about.description1")),
      element("h2", "settings-about-heading", t("settings.about.developer")),
      credit,
      element("h2", "settings-about-heading", t("settings.about.thanks")),
      element("p", "settings-about-copy", t("settings.about.thanksCopy")),
      element("p", "settings-about-copy settings-about-thanks-names", "011, Bunny, Kina, Bahar, Kalaso, 大气球")
    );
    panel.appendChild(story);
    const platforms = element("section", "settings-section");
    platforms.appendChild(element("h2", "settings-section-title", t("settings.about.platforms")));
    const list = element("ul", "settings-platforms");
    for (const { label, favicon } of supportedPlatforms) {
      const item = element("li", "settings-platform");
      const image = element("img", "settings-platform-icon");
      image.src = chrome.runtime.getURL(favicon);
      image.alt = "";
      image.width = 20;
      image.height = 20;
      item.append(image, element("span", "", label));
      list.appendChild(item);
    }
    platforms.appendChild(list);
    panel.appendChild(platforms);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== "string") return;
    if (message.type === "POLARIS_EXPORT_QUOTA_CHANGED" || message.type === "POLARIS_BILLING_UPDATED") {
      void conversationExport.refreshQuota();
    }
    if (message.type === "POLARIS_WINDOW_STATE" && message.snapshot) {
      const nextTabId = message.tabId ?? null;
      const changedConversation = didWindowConversationChange(state, message);
      const changedIndex = state.snapshot?.conversationIndex?.generation !== message.snapshot.conversationIndex?.generation;
      const changedHistoryMode = normalizeHistoryMode(state.snapshot?.config?.historyMode) !== normalizeHistoryMode(message.snapshot.config?.historyMode);
      if (changedConversation || !message.snapshot.routeKey) rememberMakerPosition();
      if (changedConversation || changedHistoryMode) {
        const saved = changedConversation && message.snapshot.routeKey
          ? makerPositions.get(JSON.stringify([nextTabId, message.snapshot.routeKey])) : undefined;
        state.pendingMakerScrollY = saved ?? (normalizeHistoryMode(message.snapshot.config?.historyMode) === "loaded" ? 0 : null);
        if (state.pendingMakerScrollY !== null) {
          state.navigationScrollY = state.pendingMakerScrollY;
          if (state.activeTab === "navigation" || state.previousContentTab === "navigation") state.returnScrollY = state.pendingMakerScrollY;
        }
      }
      if (changedConversation || changedIndex) {
        state.retainedReading = null;
        document.querySelector(".index-notice")?.remove();
        cancelIndexedLocation();
        state.markerQuery = ""; state.chapterQuery = ""; state.searchOccurrenceIndex = 0; state.chaptersOnlyPinned = false; state.searchScope = "all"; state.pinLimitRoute = "";
        state.fullSearch = { key: "", items: [], total: 0, totalOccurrences: 0, hasMore: false, loading: false, failed: false };
        window.clearTimeout(searchTimer);
        if (changedConversation) resetVirtualMarkers();
        state.treeChapters = [];
        dismissPreview?.();
        state.chaptersStatus = "idle";
        windowMarkerListReconciler.reset();
        markerStreamingIndicator.reset();
      }
      state.sourceTabId = nextTabId;
      state.routeKey = message.snapshot.routeKey || "";
      state.snapshot = message.snapshot;
      if (changedConversation) {
        state.longChatQuota = null;
        refreshLongChatQuota(state.routeKey);
      }
      const platform = activePlatform(message.snapshot);
      if (message.snapshot.supportedRoute && platform && state.lastUsedPlatform !== platform.key) {
        state.lastUsedPlatform = platform.key;
        billing.rememberPlatform(platform.key);
        void rememberPlatform(chrome, platform.key).catch((error) => {
          console.warn("[Polaris] Last-used platform could not be saved.", error);
        });
      }
      if (!message.snapshot.hasConversation && state.pendingModeTarget === "chapters") {
        state.pendingModeTarget = "";
        changeContentMode("chapters");
      }
      if ((state.activeTab === "chapters" || state.pendingModeTarget === "chapters")
        && state.chaptersStatus === "idle" && message.snapshot.hasConversation) requestChapters();
      render();
      if (message.expectAck && typeof sendResponse === "function") {
        sendResponse({
          accepted: true,
          hasConversation: Boolean(message.snapshot.hasConversation),
          markerCount: Array.isArray(message.snapshot.markerItems) ? message.snapshot.markerItems.length : 0
        });
      }
    }
    if (message.type === "POLARIS_WINDOW_CHAPTERS") {
      if (message.tabId != null && message.tabId !== state.sourceTabId) return;
      if (message.routeKey && message.routeKey !== state.routeKey) return;
      if (message.generation && message.generation !== state.snapshot?.conversationIndex?.generation) return;
      state.treeChapters = Array.isArray(message.treeChapters) ? message.treeChapters : [];
      state.chaptersStatus = "ready";
      if (state.pendingModeTarget === "chapters" && state.activeTab === "navigation") {
        state.pendingModeTarget = "";
        changeContentMode("chapters");
      } else render();
    }
  });

  const onboarding = createSidepanelOnboarding({ document, chrome, locale, t, platforms: supportedPlatforms,
    platformChoice: { ready: billing.ready, getView: () => billing.getView(), getCurrentPlatform: () => activePlatform(state.snapshot)?.key,
      save: platforms => billing.selectPlatforms(platforms),
      checkoutInline: () => billing.checkoutInline(),
      onCheckout: () => billing.startCheckout(),
      onUpgrade: () => billing.open("upgrade"),
      onRedeem: () => billing.open("redeem") }
  });
  const releaseNotice = createSidepanelReleaseNotice({ document, chrome, locale, t, autoShowGate: onboarding.ready.then((shown) => !shown) });
  loadLocalPreferences();
  render();
  startThemeObserver();
  startSourceObserver();
  window.setInterval(() => {
    if (state.activeTab === "chapters" && !document.hidden && state.snapshot?.hasConversation) {
      send({ command: "request-chapters", onlyIfChanged: true });
    }
  }, 1500);
  let scrollAnchor = Math.max(0, window.scrollY);
  function updateSearchStuck() {
    const header = root.querySelector(":scope > .window-header--main");
    const y = Math.max(0, window.scrollY);
    if (!header || !root.querySelector(":scope > .window-search-bar") || y === 0) {
      root.removeAttribute("data-search-stuck");
      scrollAnchor = y;
    } else if (Math.abs(y - scrollAnchor) >= 6) {
      root.toggleAttribute("data-search-stuck", y > scrollAnchor && y >= header.offsetHeight);
      scrollAnchor = y;
    }
    if (header) {
      const height = header.offsetHeight + "px";
      if (root.style.getPropertyValue("--window-header-height") !== height) {
        root.style.setProperty("--window-header-height", height);
      }
    }
  }
  function updateWindowScrollState() { updateSearchStuck(); updateScrollControls(); }
  window.addEventListener("scroll", () => {
    if (state.activeTab === "navigation") state.navigationScrollY = window.scrollY;
    updateWindowScrollState();
  }, { passive: true });
  window.addEventListener("resize", updateWindowScrollState);
  new window.MutationObserver(updateWindowScrollState).observe(root, { childList: true, subtree: true });
  if (typeof window.ResizeObserver === "function") {
    new window.ResizeObserver(updateWindowScrollState).observe(root);
  }
  window.addEventListener("keydown", (event) => {
    if (document.querySelector("dialog[open]")) return;
    if (billing.isOpen()) {
      if (event.key === "Escape") { event.preventDefault(); billing.back(); }
      return;
    }
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "f") {
      event.preventDefault();
      if (event.shiftKey) {
        state.chapterQuery = "";
        selectContentTab("chapters");
      }
      render();
      focusSearchInput({ select: true });
    }
    if (event.key === "Escape") {
      if (state.activeTab === "settings") {
        backFromSettings();
      }
    }
  });
  void sendReady();
}
