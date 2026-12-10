import { releaseNotesForUpdate } from "./release-notes.js";

const STORAGE_KEY = "polaris-release-notice-version";
const TIP_STORAGE_KEY = "polaris-release-tip-dismissed";
const SVG_NS = "http://www.w3.org/2000/svg";

export const STORE_RATING_URLS = Object.freeze({
  chrome: "https://chromewebstore.google.com/detail/polaris-ai-chat-navigator/lkdbbnpcfkjdfnopecpbdaeegncdmajb/reviews",
  edge: "https://microsoftedge.microsoft.com/addons/detail/fiaclpfiiiphgijkinloimjidelcfhgi",
  firefox: "https://addons.mozilla.org/firefox/addon/polaris-ai-chat-navigator/reviews/"
});

function readExtensionUrl(runtime) {
  if (typeof runtime?.getURL !== "function") return "";
  try {
    return String(runtime.getURL("") || "");
  } catch {
    return "";
  }
}

export function storeRatingUrl(nav = globalThis.navigator, runtime = null) {
  if (readExtensionUrl(runtime).startsWith("moz-extension://")) {
    return STORE_RATING_URLS.firefox;
  }
  const brands = Array.isArray(nav?.userAgentData?.brands)
    ? nav.userAgentData.brands.map((entry) => entry?.brand)
    : [];
  const agent = String(nav?.userAgent || "");
  if (brands.includes("Microsoft Edge") || /\bEdg(?:A|iOS)?\//i.test(agent)) {
    return STORE_RATING_URLS.edge;
  }
  if (/Firefox\//i.test(agent)) {
    return STORE_RATING_URLS.firefox;
  }
  return STORE_RATING_URLS.chrome;
}

const CLOSE_ICON_PATH = "M6 6l12 12M18 6 6 18";

const ACTION_ICONS = {
  rate: {
    path: "M12 2.75l2.84 5.76 6.36.92-4.6 4.48 1.09 6.34L12 17.26 6.31 20.25 7.4 13.91 2.8 9.43l6.36-.92L12 2.75Z",
    mode: "fill"
  },
  email: {
    path: "M4 6.5h16v11H4zM4.5 7l7.5 6 7.5-6",
    mode: "stroke"
  },
  issue: {
    path: "M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.161-1.11-1.47-1.11-1.47-.908-.62.069-.608.069-.608 1.003.071 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.03-2.688-.103-.253-.447-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.748-1.026 2.748-1.026.546 1.379.202 2.398.1 2.65.64.7 1.029 1.595 1.029 2.688 0 3.848-2.339 4.695-4.566 4.944.359.31.678.921.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.481A10.019 10.019 0 0 0 22 12.017C22 6.484 17.523 2 12 2Z",
    mode: "fill"
  }
};

export function createSidepanelReleaseNotice({ document, chrome, locale, t, navigator = document.defaultView?.navigator || globalThis.navigator, autoShowGate = Promise.resolve(true) }) {
  const manifest = chrome.runtime.getManifest();
  let pendingNotes = [];
  let dialog = null;
  let dismissCurrentDialog = null;
  let lastKnownVersion = null;
  let dismissedInSession = false;
  let automatic = false;
  let tipDismissed = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function createIcon(pathData, mode = "fill") {
    const icon = document.createElementNS(SVG_NS, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    if (mode === "stroke") icon.classList.add("is-stroke");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", pathData);
    icon.appendChild(path);
    return icon;
  }

  const recentNotes = releaseNotesForUpdate(null, manifest.version);
  const tip = element("aside", "release-notice-tip");
  tip.hidden = true;
  const tipHeader = element("div", "release-notice-tip-header");
  tipHeader.appendChild(element("h2", "release-notice-tip-title", t("releaseNotice.tipTitle", { version: manifest.version })));
  const tipClose = element("button", "release-notice-tip-close");
  tipClose.type = "button";
  tipClose.setAttribute("aria-label", t("releaseNotice.dismissTip"));
  tipClose.title = t("releaseNotice.dismissTip");
  tipClose.appendChild(createIcon(CLOSE_ICON_PATH));
  tipClose.addEventListener("click", () => {
    tipDismissed = true;
    tip.hidden = true;
    document.querySelector(".platform-link, .window-settings-button")?.focus({ preventScroll: true });
    void chrome.storage.local.set({ [TIP_STORAGE_KEY]: true }).catch((error) => {
      console.warn("[Polaris] Update tip dismissal could not be saved.", error);
    });
  });
  tipHeader.appendChild(tipClose);
  const highlights = element("ul", "release-notice-tip-highlights");
  for (const note of recentNotes) highlights.appendChild(element("li", "", (note[locale] || note.en).title));
  const tipAction = element("button", "release-notice-tip-action", t("releaseNotice.viewChangelog"));
  tipAction.type = "button";
  tipAction.addEventListener("click", () => open(recentNotes));
  tip.append(tipHeader, highlights, tipAction);

  function open(notes = releaseNotesForUpdate(null, manifest.version, 1), isAutomatic = false) {
    if (dialog?.open || !notes.length) return;
    automatic = isAutomatic;
    const returnFocus = document.activeElement;
    const currentDialog = element("dialog", "release-notice-dialog");
    dialog = currentDialog;
    currentDialog.setAttribute("aria-labelledby", "release-notice-title");
    const header = element("header", "release-notice-header");
    const title = element("h2", "release-notice-title", t("releaseNotice.title"));
    title.id = "release-notice-title";
    const close = element("button", "release-notice-close");
    close.type = "button";
    close.setAttribute("aria-label", t("releaseNotice.close"));
    close.title = t("releaseNotice.close");
    close.appendChild(createIcon(CLOSE_ICON_PATH));
    close.addEventListener("click", () => dismiss());
    header.append(title, close);
    currentDialog.append(header, element("p", "release-notice-summary", t("releaseNotice.summary", { version: manifest.version_name || manifest.version })));
    const content = element("div", "release-notice-notes");
    for (const note of notes) {
      const localized = note[locale] || note.en;
      const section = element("section", "release-notice-note");
      const heading = element("h3", "", `${note.version} · ${localized.title}`);
      const changes = element("ul", "");
      for (const change of localized.changes) changes.appendChild(element("li", "", change));
      section.append(heading, changes);
      content.appendChild(section);
    }
    currentDialog.append(content, element("p", "release-notice-feedback", t("releaseNotice.feedback")));
    const actions = element("div", "release-notice-actions");
    const acknowledge = element("button", "settings-diagnostic-primary release-notice-acknowledge", t("releaseNotice.acknowledge"));
    acknowledge.type = "button";
    acknowledge.autofocus = true;
    acknowledge.addEventListener("click", () => dismiss());
    actions.appendChild(acknowledge);
    const rateUrl = storeRatingUrl(navigator, chrome.runtime);
    for (const [kind, label, href] of [
      ["rate", t("releaseNotice.rateAction"), rateUrl],
      ["email", t("releaseNotice.emailAction"), "mailto:jefferyho.build@gmail.com"],
      ["issue", t("releaseNotice.issueAction"), "https://github.com/Jeffery-Ho/Polaris-AI-Chat-Navigator/issues"]
    ]) {
      const link = element("a", `release-notice-icon-link release-notice-${kind}`);
      link.href = href;
      if (href.startsWith("http")) {
        link.target = "_blank";
        link.rel = "noreferrer";
      }
      link.setAttribute("aria-label", label);
      link.title = label;
      const spec = ACTION_ICONS[kind];
      link.appendChild(createIcon(spec.path, spec.mode));
      actions.appendChild(link);
    }
    currentDialog.appendChild(actions);
    currentDialog.addEventListener("cancel", (event) => { event.preventDefault(); dismiss(); });
    let closed = false;
    function dismiss(markRead = true) {
      if (closed) return;
      closed = true;
      dismissedInSession = true;
      pendingNotes = [];
      if (currentDialog.open) currentDialog.close();
      currentDialog.remove();
      if (dialog === currentDialog) {
        dialog = null;
        dismissCurrentDialog = null;
      }
      const focus = returnFocus?.isConnected && returnFocus !== document.body
        ? returnFocus : document.querySelector(".settings-release-notes, .window-settings-back, .window-settings-button");
      focus?.focus({ preventScroll: true });
      if (markRead) {
        lastKnownVersion = manifest.version;
        void chrome.storage.local.set({ [STORAGE_KEY]: manifest.version }).catch((error) => {
          console.warn("[Polaris] Update notice read state could not be saved.", error);
        });
      }
    }
    dismissCurrentDialog = dismiss;
    currentDialog.addEventListener("close", () => dismiss());
    document.body.appendChild(currentDialog);
    currentDialog.showModal();
  }

  function showPending() {
    if (!dismissedInSession && pendingNotes.length && !document.hidden) open(pendingNotes, true);
  }

  document.addEventListener("visibilitychange", showPending);
  chrome.storage.onChanged?.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes[TIP_STORAGE_KEY]?.newValue === true) {
      tipDismissed = true;
      tip.hidden = true;
    }
    if (!changes[STORAGE_KEY]) return;
    const newVersion = changes[STORAGE_KEY].newValue;
    if (typeof newVersion !== "string") return;
    lastKnownVersion = newVersion;
    if (releaseNotesForUpdate(newVersion, manifest.version).length) return;
    pendingNotes = [];
    // Another sidepanel acknowledged this version. Do not interrupt manual review.
    if (automatic && dialog?.open) dismissCurrentDialog(false);
  });
  const ready = (async () => {
    let lastSeen = null;
    try {
      const stored = await chrome.storage.local.get([STORAGE_KEY, TIP_STORAGE_KEY]);
      lastSeen = typeof stored[STORAGE_KEY] === "string" ? stored[STORAGE_KEY] : null;
      tipDismissed ||= stored[TIP_STORAGE_KEY] === true;
    } catch (error) {
      console.warn("[Polaris] Update notice read state could not be loaded.", error);
    }
    tip.hidden = tipDismissed;
    // Onboarding replaces the automatic notice when it is shown in the same session.
    const allowAutomatic = await Promise.resolve(autoShowGate).catch(() => true);
    pendingNotes = dismissedInSession || !allowAutomatic ? [] : releaseNotesForUpdate(lastKnownVersion || lastSeen, manifest.version);
    showPending();
  })();
  return { ready, open: () => open(), tip };
}
