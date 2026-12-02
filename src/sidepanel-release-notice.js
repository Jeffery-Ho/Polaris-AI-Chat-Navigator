import { releaseNotesForUpdate } from "./release-notes.js";

const STORAGE_KEY = "polaris-release-notice-version";
const TIP_STORAGE_KEY = "polaris-release-tip-dismissed";

export function createSidepanelReleaseNotice({ document, chrome, locale, t, autoShowGate = Promise.resolve(true) }) {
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

  const recentNotes = releaseNotesForUpdate(null, manifest.version);
  const tip = element("aside", "release-notice-tip");
  tip.hidden = true;
  const tipHeader = element("div", "release-notice-tip-header");
  tipHeader.appendChild(element("h2", "release-notice-tip-title", t("releaseNotice.tipTitle", { version: manifest.version })));
  const tipClose = element("button", "release-notice-tip-close");
  tipClose.type = "button";
  tipClose.setAttribute("aria-label", t("releaseNotice.dismissTip"));
  tipClose.title = t("releaseNotice.dismissTip");
  const closeIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  closeIcon.setAttribute("viewBox", "0 0 24 24");
  closeIcon.setAttribute("aria-hidden", "true");
  const closePath = document.createElementNS(closeIcon.namespaceURI, "path");
  closePath.setAttribute("d", "m6 6 12 12M6 18 18 6");
  closeIcon.appendChild(closePath);
  tipClose.appendChild(closeIcon);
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
    const dialogCloseIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    dialogCloseIcon.setAttribute("viewBox", "0 0 24 24");
    dialogCloseIcon.setAttribute("aria-hidden", "true");
    const dialogClosePath = document.createElementNS(dialogCloseIcon.namespaceURI, "path");
    dialogClosePath.setAttribute("d", "M6 6l12 12M18 6 6 18");
    dialogCloseIcon.appendChild(dialogClosePath);
    close.appendChild(dialogCloseIcon);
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
    for (const [label, href] of [
      [t("support.aria"), "https://polaris-ai.work/entry/extension/"],
      [t("releaseNotice.emailAction"), "mailto:jefferyho.build@gmail.com"],
      [t("releaseNotice.issueAction"), "https://github.com/Jeffery-Ho/Polaris-AI-Chat-Navigator/issues"]
    ]) {
      const link = element("a", "settings-link", label);
      link.href = href;
      link.target = "_blank";
      link.rel = "noreferrer";
      if (href.includes("/entry/extension/")) {
        link.classList.add("release-notice-support");
        link.setAttribute("aria-label", label);
        link.title = label;
        link.textContent = "";
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("aria-hidden", "true");
        const heart = document.createElementNS("http://www.w3.org/2000/svg", "path");
        heart.setAttribute("d", "M12 21s-7-4.35-9.5-8.5C.38 8.93 2.71 5 6.5 5c2.08 0 4.04 1.08 5.5 2.72C13.46 6.08 15.42 5 17.5 5c3.79 0 6.12 3.93 4 7.5C19 16.65 12 21 12 21Z");
        icon.appendChild(heart);
        link.appendChild(icon);
      }
      actions.appendChild(link);
    }
    const acknowledge = element("button", "settings-diagnostic-primary release-notice-acknowledge", t("releaseNotice.acknowledge"));
    acknowledge.type = "button";
    acknowledge.autofocus = true;
    acknowledge.addEventListener("click", () => dismiss());
    actions.appendChild(acknowledge);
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
