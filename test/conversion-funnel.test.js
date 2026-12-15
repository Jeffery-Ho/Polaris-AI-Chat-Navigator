import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { createInPageLauncher } from "../src/in-page-launcher.js";
import { createLongChatQuota } from "../src/long-chat-quota.js";

test("in-page launcher appears only when conversation has >= 3 headings, hides when sidepanel opens, and persists dismiss", async () => {
  const dom = new JSDOM("<body></body>", { url: "https://chatgpt.com/c/one" });
  const local = {};
  let opened = 0;
  let fallback = 0;
  const chrome = {
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      async sendMessage(msg) {
        if (msg.type === "POLARIS_SIDEPANEL_STATUS") return { ok: true, open: false };
        return { ok: false };
      }
    },
    storage: {
      local: {
        async get(key) { return { [key]: local[key] }; },
        async set(values) { Object.assign(local, values); }
      }
    }
  };
  const launcher = createInPageLauncher({
    window: dom.window,
    chrome,
    locale: "zh",
    onOpen: async () => { opened += 1; return { ok: true }; },
    onOpenFallback: () => { fallback += 1; }
  });
  await launcher.ready;
  launcher.update({ allowed: true, hasConversation: true, headingCount: 2 });
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher"), null);

  launcher.update({ allowed: true, hasConversation: true, headingCount: 5 });
  const node = dom.window.document.getElementById("polaris-sidepanel-launcher");
  assert.ok(node);
  const iconSrc = node.querySelector(".polaris-launcher-icon")?.getAttribute("src") || "";
  assert.equal(iconSrc, "chrome-extension://test/icons/gpt-voyager-icon-96.png");
  const manifest = JSON.parse(await readFile(new URL("../manifest.build.json", import.meta.url), "utf8"));
  assert.ok(manifest.web_accessible_resources[0].resources.includes("icons/gpt-voyager-icon-96.png"));
  assert.ok(manifest.web_accessible_resources[0].resources.includes("fonts/Lora-SemiBoldItalic-Latin.woff2"));
  assert.equal(node.querySelector(".polaris-launcher-brand").textContent, "Polaris");
  assert.match(node.querySelector(".polaris-launcher-metrics").textContent, /5 节/);

  node.querySelector(".polaris-launcher-open").click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(opened, 1);
  assert.equal(fallback, 0);
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher"), null);

  launcher.setSidepanelOpen(false);
  assert.ok(dom.window.document.getElementById("polaris-sidepanel-launcher"));

  dom.window.document.querySelector(".polaris-launcher-dismiss").click();
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher"), null);
  assert.equal(local["polaris-launcher-dismissed"], true);
  launcher.dispose();

  let dismissedCalls = 0;
  const controlled = createInPageLauncher({
    window: dom.window,
    chrome,
    locale: "en",
    onDismiss: () => { dismissedCalls += 1; }
  });
  await controlled.ready;
  controlled.update({ allowed: true, hasConversation: true, headingCount: 4, enabled: true });
  assert.ok(dom.window.document.getElementById("polaris-sidepanel-launcher"));
  dom.window.document.querySelector(".polaris-launcher-dismiss").click();
  assert.equal(dismissedCalls, 1);
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher"), null);
  controlled.update({ enabled: true });
  assert.ok(dom.window.document.getElementById("polaris-sidepanel-launcher"));
  controlled.update({ enabled: false });
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher"), null);
  controlled.dispose();

  const dragChrome = {
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      async sendMessage(msg) {
        if (msg.type === "POLARIS_SIDEPANEL_STATUS") return { ok: true, open: false };
        return { ok: false };
      }
    },
    storage: {
      local: {
        async get(key) { return { [key]: local[key] }; },
        async set(values) { Object.assign(local, values); }
      }
    }
  };
  let dragOpenCalls = 0;
  const draggable = createInPageLauncher({
    window: dom.window,
    chrome: dragChrome,
    locale: "zh",
    onOpen: async () => { dragOpenCalls += 1; return { ok: true }; },
    onDismiss: () => {}
  });
  await draggable.ready;
  draggable.update({ allowed: true, hasConversation: true, headingCount: 4, enabled: true });
  const pill = dom.window.document.getElementById("polaris-sidepanel-launcher");
  const openBtn = pill.querySelector(".polaris-launcher-open");
  Object.defineProperty(dom.window, "innerWidth", { value: 1200, configurable: true });
  Object.defineProperty(dom.window, "innerHeight", { value: 800, configurable: true });
  pill.getBoundingClientRect = () => ({ left: 1064, top: 680, right: 1184, bottom: 716, width: 120, height: 36 });

  const pointerEvent = (type, props) => Object.assign(new dom.window.Event(type, { bubbles: true, cancelable: true }), {
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    isPrimary: true,
    ...props
  });

  openBtn.dispatchEvent(pointerEvent("pointerdown", { clientX: 1120, clientY: 700 }));
  dom.window.dispatchEvent(pointerEvent("pointermove", { clientX: 1020, clientY: 600 }));
  assert.equal(pill.classList.contains("is-dragging"), true);
  assert.equal(pill.style.right, "116px");
  assert.equal(pill.style.bottom, "184px");

  dom.window.dispatchEvent(pointerEvent("pointerup", { clientX: 1020, clientY: 600 }));
  openBtn.click();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(dragOpenCalls, 0, "dragging should suppress the release click");
  assert.equal(pill.classList.contains("is-dragging"), false);
  assert.deepEqual(local["polaris-launcher-position"], { right: 116, bottom: 184 });

  openBtn.dispatchEvent(pointerEvent("pointerdown", { clientX: 1020, clientY: 600 }));
  dom.window.dispatchEvent(pointerEvent("pointermove", { clientX: 900, clientY: 500 }));
  dom.window.dispatchEvent(pointerEvent("pointercancel", { clientX: 900, clientY: 500 }));
  assert.equal(pill.style.right, "116px");
  assert.equal(pill.style.bottom, "184px");
  draggable.dispose();

  const restored = createInPageLauncher({
    window: dom.window,
    chrome: dragChrome,
    locale: "zh",
    onDismiss: () => {}
  });
  await restored.ready;
  restored.update({ allowed: true, hasConversation: true, headingCount: 4, enabled: true });
  const restoredPill = dom.window.document.getElementById("polaris-sidepanel-launcher");
  assert.equal(restoredPill.style.right, "116px");
  assert.equal(restoredPill.style.bottom, "184px");
  restored.dispose();
  dom.window.close();
});

test("long chat daily quota allows 1 free conversation per day, allows repeats on same route, and resets next day", async () => {
  const local = {};
  let current = new Date(2026, 11, 14, 10, 0, 0);
  let fullAccess = false;
  const quota = createLongChatQuota({
    storage: {
      async get(key) { return { [key]: local[key] }; },
      async set(values) { Object.assign(local, values); }
    },
    getAccess: async () => ({ fullAccess }),
    now: () => current
  });

  const q0 = await quota.getQuota("https://chatgpt.com/c/1:");
  assert.equal(q0.locked, false);
  assert.equal(q0.remaining, 1);

  const c1 = await quota.consume("https://chatgpt.com/c/1:");
  assert.equal(c1.ok, true);
  assert.equal(c1.quota.active, true);
  assert.equal(c1.quota.remaining, 0);

  const c1Repeat = await quota.consume("https://chatgpt.com/c/1:");
  assert.equal(c1Repeat.ok, true);

  const c2 = await quota.consume("https://chatgpt.com/c/2:");
  assert.equal(c2.ok, false);
  assert.equal(c2.error, "long_chat_limit_reached");
  assert.equal(c2.quota.locked, true);

  current = new Date(2026, 11, 15, 0, 1, 0);
  const nextDay = await quota.consume("https://chatgpt.com/c/2:");
  assert.equal(nextDay.ok, true);

  fullAccess = true;
  const pro = await quota.consume("https://chatgpt.com/c/3:");
  assert.equal(pro.ok, true);
  assert.equal(pro.quota.unlimited, true);
});

test("in-page launcher displays brand wordmark and core metrics in zh and en", async () => {
  const dom = new JSDOM("<body></body>", { url: "https://chatgpt.com/c/metrics" });
  const local = {};
  const chrome = {
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      async sendMessage() { return { ok: true, open: false }; }
    },
    storage: {
      local: {
        async get(key) { return { [key]: local[key] }; },
        async set(values) { Object.assign(local, values); }
      }
    }
  };
  const launcherZh = createInPageLauncher({ window: dom.window, chrome, locale: "zh" });
  await launcherZh.ready;
  launcherZh.update({ allowed: true, hasConversation: true, turnCount: 18, headingCount: 9, retainedCount: 12, offscreenCount: 6 });
  assert.equal(dom.window.document.querySelector(".polaris-launcher-brand").textContent, "Polaris");
  assert.equal(dom.window.document.querySelector(".polaris-launcher-metrics").textContent, "18 问 · 9 节 · 已存 12");

  launcherZh.update({ allowed: true, hasConversation: true, turnCount: 10, headingCount: 4, retainedCount: 0, offscreenCount: 3 });
  assert.equal(dom.window.document.querySelector(".polaris-launcher-metrics").textContent, "10 问 · 4 节 · 优化 3");
  launcherZh.dispose();

  const launcherEn = createInPageLauncher({ window: dom.window, chrome, locale: "en" });
  await launcherEn.ready;
  launcherEn.update({ allowed: true, hasConversation: true, turnCount: 12, headingCount: 7, retainedCount: 12, theme: "dark" });
  assert.equal(dom.window.document.querySelector(".polaris-launcher-metrics").textContent, "12 turns · 7 sections · 12 saved");
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher").dataset.pageTheme, "dark");
  launcherEn.update({ theme: "light" });
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher").dataset.pageTheme, "light");
  launcherEn.update({ allowed: false, hasConversation: false, headingCount: 0 });
  assert.equal(dom.window.document.getElementById("polaris-sidepanel-launcher"), null);
  launcherEn.dispose();
  dom.window.close();
});
