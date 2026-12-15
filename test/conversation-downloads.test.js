import test from "node:test";
import assert from "node:assert/strict";
import { createConversationDownloads } from "../src/conversation-downloads.js";
import { createBillingMessageHandler } from "../src/billing-messages.js";

function fixture() {
  const store = {}, items = new Map(), listeners = {};
  const env = {
    tier: "free", date: new Date(2026, 11, 1, 23, 59), rejectNext: false,
    chrome: {
      runtime: { id: "polaris", getURL: () => "chrome-extension://polaris/" },
      storage: { local: {
        async get(key) { return { [key]: structuredClone(store[key]) }; },
        async set(data) { Object.assign(store, structuredClone(data)); }
      } },
      downloads: {
        onChanged: { addListener(fn) { listeners.change = fn; } },
        onErased: { addListener(fn) { listeners.erased = fn; } },
        async search(query) { return [...items.values()].filter(item => item.id === query.id || item.url === query.url); },
        async download({ url }) {
          if (env.rejectNext) { env.rejectNext = false; throw Error("user canceled"); }
          const id = items.size + 1;
          items.set(id, { id, url, state: "in_progress" });
          return id;
        }
      }
    }
  };
  let sequence = 0;
  const notifications = [];
  let getQuota;
  function initialize() {
    const api = createConversationDownloads({ onQuotaChanged: () => notifications.push("changed"), chrome: env.chrome, getAccess: async () => ({ fullAccess: ["pro", "trial"].includes(env.tier) }), now: () => env.date });
    getQuota = api.getQuota;
    return () => api.exportFile({ filename: "history.md", url: "blob:chrome-extension://polaris/" + ++sequence });
  }
  function settle(id, state) {
    Object.assign(items.get(id), { state, endTime: env.date.toISOString() });
    listeners.change({ id, state: { current: state } });
  }
  return { env, initialize, settle, store, items, notifications, quota: () => getQuota() };
}

test("Free and unavailable profiles share three daily slots across parallel exports", async () => {
  const { env, initialize, settle, store } = fixture();
  const save = initialize();
  env.tier = "unavailable";
  const results = await Promise.all([save(), save(), save(), save()]);
  assert.deepEqual(results.map(r => r.ok), [true, true, true, false]);
  assert.equal(results[3].error, "export_pending");
  settle(1, "complete"); settle(2, "interrupted"); settle(3, "complete");
  env.rejectNext = true;
  assert.equal((await save()).error, "export_failed");
  assert.equal((await save()).ok, true);
  settle(4, "complete");
  assert.equal((await save()).error, "export_limit_reached");
  assert.deepEqual(store["polaris-conversation-downloads"].pending, []);
  env.date = new Date(2026, 11, 2, 0, 1);
  assert.equal((await save()).ok, true);
});

test("restarting reconciles completed downloads and assigns overnight completions to the new day", async () => {
  const { env, initialize, items, store } = fixture();
  let save = initialize();
  await save(); await save(); await save();
  // The worker stopped after starting download #1, before persisting its ID.
  store["polaris-conversation-downloads"].pending[0] = { url: items.get(1).url };
  items.get(1).state = "complete";
  items.get(1).endTime = env.date.toISOString();
  env.date = new Date(2026, 11, 2, 0, 1);
  items.get(2).state = "complete";
  items.get(2).endTime = env.date.toISOString();
  items.get(3).state = "interrupted";
  save = initialize();
  assert.deepEqual((await Promise.all([save(), save(), save()])).map(r => r.ok), [true, true, false]);
  assert.equal(store["polaris-conversation-downloads"].completed, 1);
});

test("Pro and active trial export without consuming daily slots", async () => {
  const { env, initialize, store } = fixture();
  const save = initialize();
  for (const tier of ["pro", "trial"]) {
    env.tier = tier;
    for (let n = 0; n < 4; n++) assert.equal((await save()).ok, true);
  }
  assert.equal(store["polaris-conversation-downloads"], undefined);
});

test("only extension pages can start an export with a local blob and supported filename", async () => {
  const { env, items } = fixture();
  const conversationDownloads = createConversationDownloads({ chrome: env.chrome, getAccess: async () => ({ fullAccess: true }) });
  const handle = createBillingMessageHandler({ chrome: env.chrome, service: {}, conversationDownloads });
  const message = { action: "export-file", filename: "test.html", url: "blob:chrome-extension://polaris/123" };
  const page = { id: "polaris", url: "chrome-extension://polaris/sidepanel.html" };
  assert.equal((await handle(message, { ...page, url: "https://example.org" })).ok, false);
  for (const changes of [{ url: "https://example.org" }, { url: "blob:chrome-extension://other/123" }, { filename: "../escaped.md" }, { filename: "app.exe" }]) {
    assert.equal((await handle({ ...message, ...changes }, page)).error, "export_failed");
  }
  assert.equal(items.size, 0);
  assert.equal((await handle(message, page)).ok, true);
});


test("quota distinguishes pending from completed, notifies panels and resets at local midnight", async () => {
  const { initialize, settle, quota, notifications, env } = fixture();
  const save = initialize();
  const resetAt = new Date(2026, 11, 2).getTime();
  await Promise.all([save(), save(), save()]);
  assert.deepEqual(await quota(), { unlimited: false, completed: 0, pending: 3, remaining: 0, limit: 3, resetAt });
  assert.equal(notifications.length, 3);
  for (let i = 1; i <= 3; i++) settle(i, "complete");
  assert.deepEqual(await quota(), { unlimited: false, completed: 3, pending: 0, remaining: 0, limit: 3, resetAt });
  assert.equal(notifications.length, 6);
  assert.equal((await save()).error, "export_limit_reached");
  env.tier = "trial";
  assert.equal((await quota()).remaining, null);
  env.tier = "free";
  env.date = new Date(resetAt);
  assert.equal((await quota()).remaining, 3);
  assert.equal(notifications.length, 6);
});


test("quota stays responsive while a browser Save As dialog is open", async () => {
  const { initialize, quota, env } = fixture();
  let cancel, opened;
  const prompt = new Promise(resolve => { opened = resolve; });
  env.chrome.downloads.download = () => new Promise((_resolve, reject) => { cancel = reject; opened(); });
  const save = initialize();
  const request = save();
  await prompt;
  assert.equal((await quota()).pending, 1);
  cancel(Error("user canceled"));
  assert.equal((await request).error, "export_failed");
  assert.equal((await quota()).remaining, 3);
});

test("Free pro-action quota allows 1 daily handoff/pdf action, blocks repeat until midnight, and integrates billing handler", async () => {
  const { env } = fixture();
  const api = createConversationDownloads({ chrome: env.chrome, getAccess: async () => ({ fullAccess: ["pro", "trial"].includes(env.tier) }), now: () => env.date });
  const handle = createBillingMessageHandler({ chrome: env.chrome, service: { getView: async () => ({}) }, conversationDownloads: api });
  const trusted = { id: "polaris", url: "chrome-extension://polaris/sidepanel.html" };

  assert.deepEqual(await handle({ action: "pro-action-consume", kind: "handoff" }, { id: "polaris", url: "https://chatgpt.com/c/1" }), { ok: false });

  const first = await handle({ action: "pro-action-consume", kind: "handoff" }, trusted);
  assert.equal(first.ok, true);
  assert.equal(first.quota.remaining, 0);

  const second = await handle({ action: "pro-action-consume", kind: "pdf" }, trusted);
  assert.equal(second.ok, false);
  assert.equal(second.error, "export_limit_reached");

  env.date = new Date(2026, 11, 2, 0, 1);
  const nextDay = await handle({ action: "pro-action-consume", kind: "pdf" }, trusted);
  assert.equal(nextDay.ok, true);

  env.tier = "pro";
  const proRes = await handle({ action: "pro-action-consume", kind: "handoff" }, trusted);
  assert.equal(proRes.ok, true);
  assert.equal(proRes.quota.unlimited, true);
});
