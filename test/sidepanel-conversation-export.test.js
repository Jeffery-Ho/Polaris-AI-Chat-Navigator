import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createSidepanelConversationExport } from '../src/sidepanel-conversation-export.js';

const sample = { title: 'Long conversation', scope: 'complete', messages: [
  { role: 'user', markdown: 'Question', text: 'Question' },
  { role: 'assistant', markdown: '## Answer\n\nBody beyond the focused chapter', text: 'Answer\n\nBody beyond the focused chapter' }
] };
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
function setup({ onRead = async () => sample, copy, download, unlimited = false, locale = 'en', onQuota = async () => ({ locked: false }), onUpgrade, onCheckout, getPriceLabel } = {}) {
  const dom = new JSDOM('<body></body>', { pretendToBeVisual: true });
  const { window: win } = dom; const doc = win.document;
  const copied = [], downloads = [], blobs = [];
  win.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  win.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new win.Event('close')); };
  Object.defineProperty(win.navigator, 'clipboard', { value: { writeText: copy || (async text => copied.push(text)) } });
  win.URL.createObjectURL = blob => { blobs.push(blob); return 'blob:export'; };
  win.URL.revokeObjectURL = () => {};
  const control = createSidepanelConversationExport({ document: doc, locale, onRead, onQuota, onUpgrade, onCheckout, getPriceLabel, hasUnlimitedExports: () => unlimited, onDownload: download || (async ({filename}) => { downloads.push(filename); return {ok:true}; }) });
  doc.body.append(control.element); control.update({ key: 'chat-1', enabled: true, complete: true });
  return { dom, doc, win, control, copied, downloads, blobs };
}

test('opening export leaves the clipboard unchanged and offers both file formats', async () => {
  const s = setup();
  try {
    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    assert.equal(s.copied.length, 0);
    const dialog = s.doc.querySelector('dialog[open]'); assert.ok(dialog);
    assert.equal(dialog.querySelector('h2').textContent, 'Export');
    assert.equal(dialog.querySelector('.conversation-export-success'), null);
    assert.equal(dialog.querySelectorAll('.conversation-export-format').length, 2);
    assert.ok(!dialog.textContent.includes('PDF'));
    dialog.querySelector('.conversation-export-save').click(); await settle();
    assert.deepEqual(s.downloads, ['Long conversation.md']);
    assert.match(s.copied[0], /Question[\s\S]*Body beyond the focused chapter/);
    assert.equal(dialog.querySelector('.conversation-export-footer').querySelectorAll('button').length, 1);
    assert.equal(dialog.lastElementChild.className, 'conversation-export-footer');
    assert.ok(!dialog.textContent.includes('Download started'));
    assert.equal(dialog.querySelector('[role="alert"]').hidden, true);
    assert.equal(dialog.querySelector('.conversation-export-close').getAttribute('aria-label'), 'Close');
    assert.ok(dialog.querySelector('.conversation-export-header .conversation-export-close svg'));
    assert.equal(s.blobs[0].type, 'text/markdown;charset=utf-8');
    dialog.querySelector('[data-format="html"]').click();
    dialog.querySelector('.conversation-export-save').click(); await settle();
    assert.equal(s.downloads[1], 'Long conversation.html');
    assert.equal(s.blobs[1].type, 'text/html;charset=utf-8');
    dialog.querySelector('.conversation-export-close').click();
    assert.equal(s.doc.querySelector('dialog'), null);
    assert.equal(s.doc.activeElement, s.doc.querySelector('.conversation-copy-button'));
  } finally { s.dom.window.close(); }
});

test('clipboard denial still allows the conversation file to be downloaded', async () => {
  const s = setup({ copy: async () => { throw new Error('Denied'); } });
  try {
    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    s.doc.querySelector('dialog[open] .conversation-export-save').click();
    assert.deepEqual(s.downloads, ['Long conversation.md']);
  } finally { s.dom.window.close(); }
});

test('conversation read errors show export feedback and allow retry', async () => {
  const s = setup({ onRead: async () => { throw new Error('Source unavailable'); } });
  try {
    const trigger = s.doc.querySelector('.conversation-copy-button');
    trigger.click(); await settle();
    assert.equal(s.doc.querySelector('dialog'), null);
    assert.match(s.doc.querySelector('[role="status"]').textContent, /Export failed/);
    assert.equal(trigger.disabled, false);
  } finally { s.dom.window.close(); }
});

test('handoff prompt copies only its displayed text and preserves the selected export format', async () => {
  for (const locale of ['zh', 'en']) {
    const s = setup({ locale });
    try {
      s.doc.querySelector('.conversation-copy-button').click(); await settle();
      const dialog = s.doc.querySelector('dialog[open]');
      const descriptions = [...dialog.querySelectorAll(':scope > .conversation-export-description')].map(node => node.textContent);
      assert.deepEqual(descriptions, [locale === 'zh' ? '包含整个会话的用户消息与 AI 回复。' : 'Includes every user message and AI reply in this conversation.']);
      const card = dialog.querySelector('.conversation-export-handoff');
      assert.equal(card.previousElementSibling.className, 'conversation-export-formats');
      assert.equal(card.nextElementSibling.className, 'conversation-export-footer');
      const prompt = card.querySelector('.conversation-export-prompt').textContent;
      assert.match(prompt, locale === 'zh' ? /完整对话记录/ : /complete conversation/);
      assert.match(prompt, locale === 'zh' ? /User（用户）.*Assistant（AI 回复）/ : /User questions and Assistant replies/);
      assert.match(prompt, locale === 'zh' ? /最后三轮问答.*最后一条消息继续.*不足三轮/ : /last three exchanges.*final message.*fewer than three/);
      dialog.querySelector('[data-format="html"]').click();
      card.querySelector('button').click(); await settle();
      assert.deepEqual(s.copied, [prompt]);
      assert.equal(card.querySelector('button').getAttribute('aria-label'), locale === 'zh' ? '已复制 Prompt' : 'Prompt copied');
      assert.equal(card.querySelector('button').textContent, '');
      assert.equal(card.querySelector('[role="status"]').hidden, true);
      assert.equal(s.doc.querySelector('dialog[open]'), dialog);
      dialog.querySelector('.conversation-export-save').click(); await settle();
      assert.deepEqual(s.downloads, ['Long conversation.html']);
    } finally { s.dom.window.close(); }
  }
});

test('partial conversation handoff does not claim that the export contains the complete history', async () => {
  for (const locale of ['zh', 'en']) {
    const s = setup({ locale, onRead: async () => ({ ...sample, scope: 'page' }) });
    try {
      s.doc.querySelector('.conversation-copy-button').click(); await settle();
      assert.equal(s.doc.querySelector('.conversation-export-dialog > .conversation-export-description'), null);
      const prompt = s.doc.querySelector('.conversation-export-prompt').textContent;
      assert.doesNotMatch(prompt, /完整对话记录|complete conversation/);
      assert.match(prompt, locale === 'zh' ? /可能不包含更早的消息/ : /earlier messages may be missing/);
    } finally { s.dom.window.close(); }
  }
});

test('prompt clipboard failures stay retryable and pending clicks cannot duplicate writes', async () => {
  let attempt = 0, rejectCopy, resolveCopy;
  const s = setup({ copy: () => {
    attempt++;
    return new Promise((resolve, reject) => { resolveCopy = resolve; rejectCopy = reject; });
  } });
  try {
    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    const card = s.doc.querySelector('.conversation-export-handoff');
    const button = card.querySelector('button');
    button.click(); button.click();
    assert.equal(attempt, 1);
    assert.equal(button.disabled, true);
    rejectCopy(new Error('Denied')); await settle();
    assert.equal(button.disabled, false);
    assert.equal(button.getAttribute('aria-label'), 'Copy prompt');
    assert.equal(card.querySelector('[role="status"]').hidden, false);
    assert.match(card.querySelector('[role="status"]').textContent, /Copy failed.*manually/);
    button.click(); resolveCopy(); await settle();
    assert.equal(button.getAttribute('aria-label'), 'Prompt copied');
    assert.equal(card.querySelector('[role="status"]').hidden, true);
  } finally { s.dom.window.close(); }
});

test('changing conversation cancels pending reads and closes export of the prior conversation', async () => {
  let resolve;
  const s = setup({ onRead: () => new Promise(done => { resolve = done; }) });
  try {
    s.doc.querySelector('.conversation-copy-button').click();
    s.control.update({ key: 'chat-2', enabled: true });
    resolve(sample); await settle();
    assert.equal(s.copied.length, 0);
    assert.equal(s.doc.querySelector('dialog'), null);
    s.doc.querySelector('.conversation-copy-button').click(); resolve(sample); await settle();
    assert.ok(s.doc.querySelector('dialog'));
    s.control.update({ key: 'chat-3', enabled: false });
    assert.equal(s.doc.querySelector('dialog'), null);
    assert.equal(s.doc.querySelector('.conversation-copy-button').disabled, true);
  } finally { s.dom.window.close(); }
});

test('a rejected download opens the limit dialog and waiting keeps the prompt available', async () => {
  const s = setup({ download: async () => ({ ok: false, error: 'export_limit_reached' }) });
  try {
    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    const dialog = s.doc.querySelector('dialog[open]');
    dialog.querySelector('.conversation-export-save').click(); await settle();
    const confirmation = dialog.querySelector('dialog.conversation-export-limit[open]');
    assert.ok(confirmation);
    confirmation.querySelector('button').click();
    assert.ok(dialog.open);
    dialog.querySelector('.conversation-export-copy-prompt').click(); await settle();
    assert.deepEqual(s.copied, [dialog.querySelector('.conversation-export-prompt').textContent]);
  } finally { s.dom.window.close(); }
});

for (const [locale, wait, upgrade] of [
  ['en', 'Wait until tomorrow', 'Unlock Pro now'],
  ['zh', '明天再试', '现在解锁 Pro']
]) {
  test(`an open export dialog follows quota changes and opens the upgrade page (${locale})`, async () => {
    let locked = false;
    let upgrades = 0;
    const s = setup({ locale, onQuota: async () => ({ locked, resetAt: Date.now() + 86400000 }), onUpgrade: () => { upgrades++; } });
    try {
      s.doc.querySelector('.conversation-copy-button').click(); await settle();
      const dialog = s.doc.querySelector('dialog[open]');
      const save = dialog.querySelector('.conversation-export-save');
      assert.equal(save.querySelector('.conversation-export-lock'), null);
      locked = true;
      await s.control.refreshQuota();
      assert.ok(save.querySelector('.conversation-export-lock'));
      dialog.querySelector('[data-format="html"]').click();
      save.click(); await settle();
      const confirm = () => dialog.querySelector('dialog.conversation-export-limit[open]');
      assert.deepEqual([...confirm().querySelectorAll('button')].map(button => button.textContent), [wait, upgrade]);
      confirm().querySelector('button').click();
      assert.equal(confirm(), null);
      assert.ok(dialog.open);
      assert.equal(dialog.querySelector('[data-format="html"]').getAttribute('aria-pressed'), 'true');
      assert.equal(upgrades, 0);
      locked = false;
      await s.control.refreshQuota();
      assert.equal(save.querySelector('.conversation-export-lock'), null);
      locked = true;
      await s.control.refreshQuota();
      save.click(); await settle();
      [...confirm().querySelectorAll('button')].find(button => button.textContent === upgrade).click();
      assert.equal(s.doc.querySelector('dialog[open]'), null);
      assert.equal(upgrades, 1);
      assert.deepEqual(s.downloads, []);
      assert.deepEqual(s.copied, []);
    } finally { s.dom.window.close(); }
  });
}

test('unlimited access retains automatic copy when opening the export dialog', async () => {
  const s = setup({unlimited:true});
  try {
    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    assert.match(s.copied[0], /Question[\s\S]*Body beyond the focused chapter/);
    assert.doesNotMatch(s.doc.querySelector('dialog').textContent, /3 file exports/);
  } finally { s.dom.window.close(); }
});

test('copying the prompt during a Free download keeps the prompt on the clipboard', async () => {
  let started;
  const s = setup({download: () => new Promise(resolve => { started = resolve; })});
  try {
    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    const dialog = s.doc.querySelector('dialog[open]');
    dialog.querySelector('.conversation-export-save').click();
    dialog.querySelector('.conversation-export-copy-prompt').click();
    started({ok:true}); await settle();
    assert.deepEqual(s.copied, [dialog.querySelector('.conversation-export-prompt').textContent]);
  } finally { s.dom.window.close(); }
});

test('export limit dialog shows lifetime price, supports direct checkout and details link', async () => {
  let checkouts = 0, upgrades = 0;
  const s = setup({
    locale: 'zh',
    onQuota: async () => ({ locked: true, resetAt: Date.now() + 86400000 }),
    getPriceLabel: () => '¥42',
    onCheckout: () => { checkouts++; },
    onUpgrade: () => { upgrades++; }
  });
  try {
    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    const dialog = s.doc.querySelector('dialog[open]');
    dialog.querySelector('.conversation-export-save').click(); await settle();
    const confirm = dialog.querySelector('dialog.conversation-export-limit[open]');
    assert.match(confirm.textContent, /¥42/);
    assert.equal(confirm.querySelector('.conversation-export-save').textContent, '以 ¥42 买断解锁');
    confirm.querySelector('.conversation-export-save').click();
    assert.equal(checkouts, 1);
    assert.equal(upgrades, 0);

    s.doc.querySelector('.conversation-copy-button').click(); await settle();
    s.doc.querySelector('dialog[open] .conversation-export-save').click(); await settle();
    const secondConfirm = s.doc.querySelector('dialog.conversation-export-limit[open]');
    secondConfirm.querySelector('.conversation-export-details').click();
    assert.equal(upgrades, 1);
  } finally { s.dom.window.close(); }
});

test('toolbar exposes one-click Handoff, PDF print view, and pinned-only scope toggle', async () => {
  const s = setup();
  const openedDocs = [];
  const blobs = [];
  let positiveActions = 0;
  let lastReadOptions = null;
  const dom2 = new JSDOM('<body></body>', { pretendToBeVisual: true });
  const { window: win } = dom2;
  const doc = win.document;
  const copied = [];
  win.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  win.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new win.Event('close')); };
  Object.defineProperty(win.navigator, 'clipboard', { value: { writeText: async (text) => copied.push(text) } });
  win.Blob = class MockBlob { constructor(parts) { this.content = parts.join(''); } };
  win.URL.createObjectURL = (blob) => { blobs.push(blob); return 'blob:pdf-print'; };
  win.URL.revokeObjectURL = () => {};
  win.open = (url) => {
    openedDocs.push(url);
    return {
      addEventListener(event, fn) { if (event === 'load') fn(); },
      print() { openedDocs.push('printed'); }
    };
  };
  const control = createSidepanelConversationExport({
    document: doc,
    locale: 'zh',
    appName: 'Polaris',
    hasUnlimitedExports: () => true,
    onPositiveAction: () => { positiveActions += 1; },
    onQuota: async () => ({ locked: false }),
    onDownload: async () => ({ ok: true }),
    onRead: async (opts) => { lastReadOptions = opts; return { ...sample, scope: opts?.pinnedOnly ? 'selection' : 'complete' }; }
  });
  doc.body.append(control.element);
  control.update({ key: 'chat-pinned', enabled: true, complete: true, pinnedCount: 2 });
  try {
    const scopeBtn = doc.querySelector('.conversation-scope-button');
    assert.equal(scopeBtn.hidden, false);
    assert.match(scopeBtn.textContent, /2/);
    scopeBtn.click();
    assert.equal(scopeBtn.getAttribute('aria-pressed'), 'true');

    doc.querySelector('.conversation-handoff-button').click(); await settle();
    assert.equal(lastReadOptions.pinnedOnly, true);
    assert.match(copied[0], /精选对话记录/);
    assert.equal(positiveActions, 1);

    doc.querySelector('.conversation-pdf-button').click(); await settle();
    assert.equal(openedDocs[0], 'blob:pdf-print');
    assert.equal(openedDocs[1], 'printed');
    assert.match(blobs[0].content, /@media print/);
    assert.equal(positiveActions, 2);

    // Failed fallback download does not count as positive export or claim print success
    win.open = () => null;
    const failControl = createSidepanelConversationExport({
      document: doc,
      locale: 'zh',
      appName: 'Polaris',
      hasUnlimitedExports: () => true,
      onPositiveAction: () => { positiveActions += 1; },
      onQuota: async () => ({ locked: false }),
      onDownload: async () => ({ ok: false, error: 'export_limit_reached' }),
      onRead: async () => sample
    });
    doc.body.append(failControl.element);
    failControl.update({ key: 'chat-pdf-fail', enabled: true, complete: true });
    failControl.element.querySelector('.conversation-pdf-button').click(); await settle();
    assert.match(failControl.element.querySelector('.conversation-export-status').textContent, /次数已用完/);
    assert.equal(positiveActions, 2);
  } finally {
    s.dom.window.close();
    dom2.window.close();
  }
});

test('Free users get 1 daily Handoff/PDF trial before Pro upgrade prompt and pinned-only export gates to Pro', async () => {
  const dom = new JSDOM('<body></body>', { pretendToBeVisual: true });
  const { window: win } = dom;
  const doc = win.document;
  const copied = [];
  let checkouts = 0;
  let used = 0;
  win.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  win.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new win.Event('close')); };
  Object.defineProperty(win.navigator, 'clipboard', { value: { writeText: async (text) => copied.push(text) } });
  const control = createSidepanelConversationExport({
    document: doc,
    locale: 'zh',
    appName: 'Polaris',
    hasUnlimitedExports: () => false,
    getPriceLabel: () => '¥42',
    onCheckout: () => { checkouts += 1; },
    onUpgrade: () => {},
    onConsumeProAction: async () => {
      if (used >= 1) return { ok: false, error: 'export_limit_reached' };
      used += 1;
      return { ok: true };
    },
    onQuota: async () => ({ locked: false }),
    onDownload: async () => ({ ok: true }),
    onRead: async () => sample
  });
  doc.body.append(control.element);
  control.update({ key: 'chat-free', enabled: true, complete: true, pinnedCount: 2 });
  try {
    // 1. Clicking pinned-only toggle as Free opens Pro paywall directly with checkout CTA
    doc.querySelector('.conversation-scope-button').click();
    let prompt = doc.querySelector('.conversation-export-limit[open]');
    assert.ok(prompt);
    assert.match(prompt.textContent, /仅星标/);
    prompt.querySelector('.conversation-export-save').click();
    assert.equal(checkouts, 1);

    // 2. First Handoff succeeds
    doc.querySelector('.conversation-handoff-button').click(); await settle();
    assert.equal(copied.length, 1);

    // 3. Second Handoff/PDF is blocked with tailored Pro prompt and checkout CTA
    doc.querySelector('.conversation-handoff-button').click(); await settle();
    prompt = doc.querySelector('.conversation-export-limit[open]');
    assert.ok(prompt);
    assert.match(prompt.textContent, /今日免费续聊上下文体验已用完/);
    assert.match(prompt.textContent, /¥42/);
    prompt.querySelector('.conversation-export-save').click();
    assert.equal(checkouts, 2);
  } finally { dom.window.close(); }
});
