import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createI18n } from "../src/i18n.js";
import { createSidepanelOnboarding, ONBOARDING_STORAGE_KEY, ONBOARDING_VERSION } from "../src/sidepanel-onboarding.js";

async function boot({ stored = {}, locale = "zh", reducedMotion = false, readError = false, writeError = false, platformChoice } = {}) {
  const dom = new JSDOM('<body><button class="window-settings-button">设置</button></body>', { pretendToBeVisual: true });
  const { window } = dom;
  window.matchMedia = (query) => ({ matches: reducedMotion && query === "(prefers-reduced-motion: reduce)" });
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new window.Event("close")); };
  const local = { ...stored };
  const writes = [];
  const chrome = {
    runtime: { getManifest: () => ({ version: "0.74.0" }), getURL: (path) => `chrome-extension://polaris/${path}` },
    storage: { local: {
      async get() { if (readError) throw new Error("unavailable"); return { ...local }; },
      async set(values) { if (writeError) throw new Error("unavailable"); writes.push(values); Object.assign(local, values); }
    } }
  };
  const { t } = createI18n(locale === "zh" ? "zh-CN" : "en");
  const warnings = [];
  const warn = console.warn;
  console.warn = (...args) => warnings.push(args);
  const onboarding = createSidepanelOnboarding({ document: window.document, chrome, locale, t, platformChoice });
  const shown = await onboarding.ready;
  console.warn = warn;
  const doc = window.document;
  return { dom, doc, onboarding, shown, writes, warnings, dialog: () => doc.querySelector(".onboarding-dialog[open]") };
}

function advance(context, milliseconds) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 20) {
    context.mock.timers.tick(Math.min(20, milliseconds - elapsed));
  }
}

test("切换步骤后移入移出鼠标，旧演示不会重播覆盖当前步骤", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const s = await boot();
  try {
    const dialog = s.dialog();
    dialog.querySelector(".onboarding-next").click();
    const figure = dialog.querySelector(".onboarding-figure");
    figure.dispatchEvent(new s.dom.window.Event("pointerenter"));
    figure.dispatchEvent(new s.dom.window.Event("pointerleave"));
    advance(context, 5500);
    assert.equal(dialog.dataset.step, "jump");
    assert.ok(figure.classList.contains("ob-figure-jump"), figure.className);
    assert.ok(figure.querySelector("[data-ob=maker-b]"));
    dialog.querySelector(".onboarding-close").click();
    figure.dispatchEvent(new s.dom.window.Event("pointerleave"));
    advance(context, 6000);
    assert.equal(s.dialog(), null);
  } finally { s.dom.window.close(); }
});

test("暂停演示时清除点击状态", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const s = await boot({ locale: "en" });
  try {
    const dialog = s.dialog();
    dialog.querySelectorAll(".onboarding-dot")[3].click();
    const figure = dialog.querySelector(".onboarding-figure");
    advance(context, 1540);
    assert.ok(figure.querySelector(".is-demo-press"));
    figure.dispatchEvent(new s.dom.window.Event("pointerenter"));
    assert.equal(figure.querySelector(".is-demo-press"), null);
    assert.equal(figure.querySelector(".ob-cursor.is-pressed"), null);
  } finally { s.dom.window.close(); }
});

test("暂停演示时取消尚未完成的逐字输入", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const s = await boot({ locale: "en" });
  try {
    const dialog = s.dialog();
    dialog.querySelectorAll(".onboarding-dot")[3].click();
    const figure = dialog.querySelector(".onboarding-figure");
    advance(context, 1920);
    const query = figure.querySelector("[data-ob=query]");
    assert.equal(query.textContent, "d");
    figure.dispatchEvent(new s.dom.window.Event("pointerenter"));
    advance(context, 1000);
    assert.equal(query.textContent, "d");
  } finally { s.dom.window.close(); }
});

test("快速切换全部步骤再恢复播放，演示始终属于当前步骤", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const s = await boot();
  try {
    const dialog = s.dialog();
    const figure = dialog.querySelector(".onboarding-figure");
    const dots = dialog.querySelectorAll(".onboarding-dot");
    for (const index of [1, 2, 3, 0, 2, 1, 3]) dots[index].click();
    figure.dispatchEvent(new s.dom.window.Event("pointerenter"));
    figure.dispatchEvent(new s.dom.window.Event("pointerleave"));
    for (let elapsed = 0; elapsed < 12000; elapsed += 200) {
      advance(context, 200);
      assert.ok(figure.classList.contains("ob-figure-search"), figure.className);
      assert.equal(figure.querySelectorAll(".ob-cursor").length, 1);
    }
  } finally { s.dom.window.close(); }
});

test("切步和关闭时取消未完成的逐字输入及循环任务", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const s = await boot({ locale: "en" });
  try {
    const dialog = s.dialog();
    dialog.querySelectorAll(".onboarding-dot")[3].click();
    advance(context, 1920);
    const query = dialog.querySelector("[data-ob=query]");
    assert.equal(query.textContent, "d");
    dialog.querySelectorAll(".onboarding-dot")[2].click();
    advance(context, 1000);
    assert.equal(query.textContent, "d");
    const figure = dialog.querySelector(".onboarding-figure");
    dialog.querySelector(".onboarding-close").click();
    const stopped = figure.innerHTML;
    advance(context, 6000);
    assert.equal(figure.innerHTML, stopped);
  } finally { s.dom.window.close(); }
});

test("首次打开自动展示引导，关闭后同时记录引导与更新说明已读", async () => {
  const s = await boot();
  try {
    assert.equal(s.shown, true);
    const dialog = s.dialog();
    assert.ok(dialog);
    assert.equal(dialog.querySelector(".onboarding-eyebrow").textContent, "新手引导");
    assert.equal(dialog.querySelectorAll(".platform-link").length, 11);
    const previous = dialog.querySelector(".onboarding-header .onboarding-previous");
    assert.ok(previous);
    assert.ok(previous.querySelector("svg"));
    assert.equal(previous.getAttribute("aria-label"), "上一步");
    assert.equal(previous.hidden, true);
    assert.equal(dialog.querySelector(".onboarding-footer .onboarding-previous"), null);
    assert.equal(s.doc.activeElement, dialog.querySelector(".onboarding-next"));
    dialog.querySelector(".onboarding-close").click();
    assert.equal(s.dialog(), null);
    assert.deepEqual(s.writes, [{ [ONBOARDING_STORAGE_KEY]: ONBOARDING_VERSION, "polaris-release-notice-version": "0.74.0" }]);
    assert.equal(s.doc.activeElement, s.doc.querySelector(".window-settings-button"));
  } finally { s.dom.window.close(); }
});

test("已看过当前引导版本时不自动展示，手动打开仍可用", async () => {
  const s = await boot({ stored: { [ONBOARDING_STORAGE_KEY]: ONBOARDING_VERSION } });
  try {
    assert.equal(s.shown, false);
    assert.equal(s.dialog(), null);
    s.onboarding.open();
    s.onboarding.open();
    assert.equal(s.doc.querySelectorAll(".onboarding-dialog").length, 1);
  } finally { s.dom.window.close(); }
});

test("下一步、上一步、圆点与方向键切换卡片，最后一张开始使用后关闭", async () => {
  const s = await boot({ locale: "en" });
  try {
    const dialog = s.dialog();
    const next = dialog.querySelector(".onboarding-next");
    const title = () => dialog.querySelector(".onboarding-title").textContent;
    next.click();
    assert.equal(title(), "Jump with Makers");
    assert.equal(dialog.querySelector('[aria-current="step"]'), dialog.querySelectorAll(".onboarding-dot")[1]);
    dialog.querySelector(".onboarding-previous").click();
    assert.equal(title(), "Works with 11 AI platforms");
    dialog.dispatchEvent(new s.dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    assert.equal(dialog.dataset.step, "jump");
    dialog.querySelectorAll(".onboarding-dot")[3].click();
    assert.equal(title(), "Search Makers and chapters");
    assert.equal(dialog.querySelector(".onboarding-skip").hidden, true);
    assert.equal(next.textContent, "Get started");
    next.click();
    assert.equal(s.dialog(), null);
    assert.equal(s.writes.length, 1);
  } finally { s.dom.window.close(); }
});

test("跳过与 Esc 都会关闭并记为已读", async () => {
  const skip = await boot();
  try {
    skip.dialog().querySelector(".onboarding-skip").click();
    assert.equal(skip.dialog(), null);
    assert.equal(skip.writes.length, 1);
  } finally { skip.dom.window.close(); }
  const escape = await boot();
  try {
    escape.dialog().dispatchEvent(new escape.dom.window.Event("cancel", { cancelable: true }));
    assert.equal(escape.dialog(), null);
    assert.equal(escape.writes.length, 1);
  } finally { escape.dom.window.close(); }
});

test("每张卡片都有操作演示光标，减少动效时直接展示结果", async () => {
  const s = await boot();
  try {
    const dialog = s.dialog();
    for (let index = 0; index < 4; index += 1) {
      assert.ok(dialog.querySelector(".onboarding-figure .ob-cursor"), `step ${index + 1}`);
      if (index < 3) dialog.querySelector(".onboarding-next").click();
    }
  } finally { s.dom.window.close(); }
  const reduced = await boot({ reducedMotion: true });
  try {
    const dialog = reduced.dialog();
    assert.equal(dialog.querySelector(".ob-cursor"), null);
    dialog.querySelectorAll(".onboarding-dot")[1].click();
    assert.ok(dialog.querySelector("[data-ob=scroll]").classList.contains("is-jumped"));
    dialog.querySelectorAll(".onboarding-dot")[2].click();
    assert.ok(dialog.querySelector("[data-ob=view]").classList.contains("is-tree"));
    dialog.querySelectorAll(".onboarding-dot")[3].click();
    assert.equal(dialog.querySelector("[data-ob=query]").textContent, "部署");
    assert.ok(dialog.querySelector("[data-ob=match]").classList.contains("is-match"));
  } finally { reduced.dom.window.close(); }
});

test("演示按脚本推进悬停与点击状态", async () => {
  const s = await boot();
  try {
    const dialog = s.dialog();
    dialog.querySelectorAll(".onboarding-dot")[1].click();
    await new Promise((resolve) => setTimeout(resolve, 2000));
    assert.ok(dialog.querySelector("[data-ob=maker-b]").classList.contains("is-demo-hover"));
    assert.ok(dialog.querySelector("[data-ob=scroll]").classList.contains("is-jumped"));
    assert.ok(dialog.querySelector(".ob-cursor").classList.contains("is-visible"));
  } finally { s.dom.window.close(); }
});

test("存储读取失败时不展示也不抛错，写入失败只记录警告", async () => {
  const failedRead = await boot({ readError: true });
  try {
    assert.equal(failedRead.shown, false);
    assert.equal(failedRead.dialog(), null);
    assert.equal(failedRead.warnings.length, 1);
  } finally { failedRead.dom.window.close(); }
  const failedWrite = await boot({ writeError: true });
  try {
    failedWrite.dialog().querySelector(".onboarding-close").click();
    assert.equal(failedWrite.dialog(), null);
  } finally { failedWrite.dom.window.close(); }
});

test("非 Pro 引导在选平台前展示 Pro 对比介绍页，主按钮原地发起结账不切走弹窗，次按钮进入选平台", async () => {
  for (const locale of ["zh", "en"]) {
    let checkouts = 0;
    const view = { tier: "free", fullAccess: false, platforms: [], price: { currency: locale === "zh" ? "cny" : "usd", amount: locale === "zh" ? 4200 : 799 } };
    const s = await boot({
      locale,
      platformChoice: {
        getView: () => view,
        checkoutInline: async () => { checkouts++; view.hasPurchase = true; view.purchaseStatus = "pending"; return { ok: true }; }
      }
    });
    try {
      const dialog = s.dialog();
      assert.equal(dialog.querySelectorAll(".onboarding-dot").length, 6);
      dialog.querySelectorAll(".onboarding-dot")[4].click();
      assert.equal(dialog.dataset.step, "pro");
      assert.equal(dialog.querySelector(".onboarding-pro").hidden, false);
      assert.equal(dialog.querySelector(".onboarding-figure").hidden, true);
      assert.equal(dialog.querySelectorAll(".onboarding-pro .billing-versus-card").length, 2);
      assert.match(dialog.querySelector(".onboarding-body").textContent, locale === "zh" ? /一次买断/ : /One-time purchase/);
      assert.match(dialog.querySelector(".onboarding-next").textContent, locale === "zh" ? /¥42/ : /\$7\.99/);
      dialog.querySelector(".onboarding-next").click();
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(checkouts, 1);
      assert.ok(s.dialog());
      assert.equal(dialog.dataset.step, "pro");
      assert.match(dialog.querySelector(".onboarding-next").textContent, locale === "zh" ? /继续完成付款/ : /Continue to checkout/);

      dialog.querySelector(".onboarding-skip").click();
      assert.equal(dialog.dataset.step, "choose");
    } finally { s.dom.window.close(); }
  }
});

test("引导最后选择两个平台，试用仍可用全部平台，保存成功才结束", async () => {
  for (const locale of ["zh", "en"]) {
    const saved = []; const view = { tier: "trial", fullAccess: true, platforms: [] };
    let finishSave;
    const s = await boot({ locale, platformChoice: { getView: () => view, getCurrentPlatform: () => "kimi", save: platforms => new Promise(resolve => { saved.push(platforms); finishSave = resolve; }) } });
    try {
      const dialog = s.dialog(); dialog.querySelectorAll(".onboarding-dot")[5].click();
      assert.equal(dialog.dataset.step, "choose");
      assert.equal(dialog.querySelector(".onboarding-figure").hidden, true);
      assert.equal(dialog.querySelectorAll('[aria-pressed="true"]').length, 1);
      assert.equal(dialog.querySelector('[data-platform="kimi"]').getAttribute("aria-pressed"), "true");
      const next = dialog.querySelector(".onboarding-next"); assert.equal(next.disabled, true);
      dialog.querySelector('[data-platform="chatgpt"]').click(); assert.equal(next.disabled, false);
      dialog.querySelector('[data-platform="gemini"]').click(); assert.equal(dialog.querySelectorAll('[aria-pressed="true"]').length, 2);
      dialog.querySelector(".onboarding-previous").click();
      assert.equal(dialog.dataset.step, "pro");
      dialog.querySelector(".onboarding-skip").click();
      assert.equal(dialog.dataset.step, "choose");
      assert.equal(dialog.querySelectorAll('[aria-pressed="true"]').length, 2);
      next.click(); assert.ok(s.dialog()); assert.equal(next.disabled, true); assert.equal(s.writes.length, 0);
      dialog.dispatchEvent(new s.dom.window.Event("cancel", { cancelable: true })); assert.ok(s.dialog());
      assert.deepEqual(saved, [["kimi", "chatgpt"]]); assert.equal(view.fullAccess, true);
      finishSave(); await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(s.dialog(), null); assert.equal(s.writes.length, 1);
    } finally { s.dom.window.close(); }
  }
});

test("保存失败保留选择并可重试，稍后选择不会保存平台", async () => {
  let attempts = 0;
  const s = await boot({ platformChoice: { getView: () => ({ tier: "free", platforms: ["chatgpt", "kimi"] }), save: async () => { attempts++; if (attempts === 1) throw new Error("offline"); } } });
  try {
    const dialog = s.dialog(); dialog.querySelectorAll(".onboarding-dot")[5].click();
    dialog.querySelector(".onboarding-next").click(); await new Promise(resolve => setTimeout(resolve, 0));
    assert.ok(s.dialog()); assert.equal(dialog.querySelectorAll('[aria-pressed="true"]').length, 2);
    assert.equal(dialog.querySelector('[role="alert"]').hidden, false); assert.equal(s.writes.length, 0);
    dialog.querySelector(".onboarding-next").click(); await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(s.dialog(), null); assert.equal(attempts, 2);
  } finally { s.dom.window.close(); }
  const skipped = await boot({ platformChoice: { getView: () => ({ tier: "trial", platforms: [] }), save: () => { throw new Error("Must not save"); } } });
  try { skipped.dialog().querySelectorAll(".onboarding-dot")[5].click(); skipped.dialog().querySelector(".onboarding-skip").click(); assert.equal(skipped.dialog(), null); }
  finally { skipped.dom.window.close(); }
});

test("Pro 跳过付费介绍与双平台步骤，已有用户不重播引导，升级前关闭引导", async () => {
  const pro = await boot({ platformChoice: { getView: () => ({ tier: "pro" }) } });
  try { assert.equal(pro.dialog().querySelectorAll(".onboarding-dot").length, 4); }
  finally { pro.dom.window.close(); }
  const existing = await boot({ stored: { [ONBOARDING_STORAGE_KEY]: ONBOARDING_VERSION }, platformChoice: { getView: () => ({ tier: "free" }) } });
  try { assert.equal(existing.shown, false); assert.equal(existing.dialog(), null); }
  finally { existing.dom.window.close(); }
  let upgraded = false;
  const trial = await boot({ platformChoice: { getView: () => ({ tier: "trial" }), onUpgrade: () => { assert.equal(trial.dialog(), null); upgraded = true; } } });
  try { trial.dialog().querySelectorAll(".onboarding-dot")[5].click(); trial.dialog().querySelector(".onboarding-platform-upgrade").click(); assert.equal(upgraded, true); }
  finally { trial.dom.window.close(); }
});
