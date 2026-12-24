import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import {
  isBranchControlGroup,
  parseBranchCounter,
  parseSemanticBranchLabel,
  readMessageBranches
} from "../src/dom-branch-indicator.js";
import { createDOMConversationSource } from "../src/dom-conversation-source.js";
import { createDOMIndexController } from "../src/dom-index-controller.js";
import { createConversationIndex } from "../src/conversation-index.js";
import { buildConversationExport, collectDOMConversation } from "../src/conversation-export.js";

test("parseBranchCounter and parseSemanticBranchLabel accept valid multi-branch ratios and reject non-branches", () => {
  assert.equal(parseBranchCounter("2 / 2"), "2/2");
  assert.equal(parseBranchCounter(" 1/3 "), "1/3");
  assert.equal(parseBranchCounter("1 / 1"), "");
  assert.equal(parseBranchCounter("3 / 2"), "");
  assert.equal(parseBranchCounter("0 / 2"), "");
  assert.equal(parseBranchCounter("1/2 cup"), "");

  assert.equal(parseSemanticBranchLabel("Branch 2 of 3"), "2/3");
  assert.equal(parseSemanticBranchLabel("Response 1/2"), "1/2");
  assert.equal(parseSemanticBranchLabel("第 2 个，共 2 个"), "2/2");
  assert.equal(parseSemanticBranchLabel("版本 2/4"), "2/4");
  assert.equal(parseSemanticBranchLabel("Version 1 of 1"), "");
});

test("readMessageBranches attributes prompt and reply branch pagers without misreading prose fractions", () => {
  const dom = new JSDOM(`
    <main>
      <div class="turn-1">
        <div class="user-wrap">
          <div data-message-author-role="user" data-message-id="u1"><p>Use 1/2 cup of flour and 2/3 cup of milk.</p></div>
        </div>
        <div class="assistant-wrap">
          <div data-message-author-role="assistant" data-message-id="a1">
            <div class="markdown"><h2>Recipe</h2><table><tr><td>Ratio</td><td>2/3</td></tr></table><pre><code>const x = 1/2;</code></pre></div>
          </div>
        </div>
      </div>
      <div class="turn-2">
        <div class="user-wrap">
          <div data-message-author-role="user" data-message-id="u2"><p>Make it gluten-free instead</p></div>
          <div class="branch-bar"><button type="button" aria-label="Previous edit">&lt;</button><span>2 / 2</span><button type="button" aria-label="Next edit">&gt;</button></div>
        </div>
        <div class="assistant-wrap">
          <div data-message-author-role="assistant" data-message-id="a2">
            <div class="markdown"><h2>Ingredients</h2><p>Almond flour version</p></div>
          </div>
          <div class="reply-actions"><button type="button">Copy</button><div class="pager"><button type="button">&lt;</button><span>1 / 3</span><button type="button">&gt;</button></div></div>
        </div>
      </div>
    </main>
  `, { url: "https://chatgpt.com/c/branch-test" });

  try {
    const doc = dom.window.document;
    const users = [...doc.querySelectorAll('[data-message-author-role="user"]')];
    const assistants = [...doc.querySelectorAll(".markdown")];
    const entries = [
      { element: users[0], role: "user" },
      { element: assistants[0], role: "assistant" },
      { element: users[1], role: "user" },
      { element: assistants[1], role: "assistant" }
    ];
    const branches = readMessageBranches(entries);
    assert.equal(branches.get(users[0]), undefined);
    assert.equal(branches.get(assistants[0]), undefined);
    assert.equal(branches.get(users[1]), "2/2");
    assert.equal(branches.get(assistants[1]), "1/3");
    assert.equal(isBranchControlGroup(doc.querySelector(".branch-bar")), true);
    assert.equal(isBranchControlGroup(doc.querySelector(".pager")), true);
  } finally {
    dom.window.close();
  }
});

test("inline branch pager inside a message container is excluded from parsed message text and DOM export", () => {
  const dom = new JSDOM(`
    <main>
      <div class="segment-user" data-message-id="u1">
        <p>解释一下架构设计</p>
        <div class="inline-pager"><button type="button">&lt;</button><span>2 / 2</span><button type="button">&gt;</button></div>
      </div>
      <div class="segment-assistant" data-message-id="a1">
        <div class="markdown"><h2>核心模块</h2><p>当前分支正文</p></div>
      </div>
    </main>
  `, { url: "https://chatgpt.com/c/inline-pager" });

  try {
    const doc = dom.window.document;
    const read = createDOMConversationSource({
      window: dom.window,
      platform: "chatgpt",
      readContainers: () => ({
        userContainers: [...doc.querySelectorAll(".segment-user")],
        assistantContainers: [...doc.querySelectorAll(".markdown")]
      })
    });
    const result = read();
    assert.equal(result.messages[0].branch, "2/2");
    assert.equal(result.messages[0].blocks.length, 1);
    assert.equal(result.messages[0].blocks[0].children[0].value, "解释一下架构设计");

    const exported = collectDOMConversation({
      document: doc,
      containers: [...doc.querySelectorAll(".markdown")],
      users: [{ element: doc.querySelector(".segment-user") }],
      title: "Inline Pager Chat",
      url: "https://chatgpt.com/c/inline-pager"
    });
    assert.equal(exported.messages[0].branch, "2/2");
    assert.equal(exported.messages[0].text, "解释一下架构设计");
  } finally {
    dom.window.close();
  }
});

test("editing an earlier prompt in long-conversation mode prunes the replaced branch and jumps to the active branch's duplicate heading", async () => {
  const dom = new JSDOM(`<title>Branch Navigation - ChatGPT</title><main><div id="transcript" style="overflow-y:auto"></div></main>`, {
    url: "https://chatgpt.com/c/edit-branch",
    pretendToBeVisual: true
  });
  const doc = dom.window.document;
  const transcript = doc.querySelector("#transcript");
  const renderTranscript = (variant) => {
    if (variant === 1) {
      transcript.innerHTML = `
        <section class="turn" data-testid="conversation-turn-1">
          <div data-message-author-role="user" data-message-id="u1"><p>介绍状态机</p></div>
        </section>
        <section class="turn" data-testid="conversation-turn-2">
          <div data-message-author-role="assistant" data-message-id="a1"><div class="markdown"><h2>基础概念</h2><p>第一轮回答</p></div></div>
        </section>
        <section class="turn" data-testid="conversation-turn-3">
          <div data-message-author-role="user" data-message-id="u2-v1"><p>给出 Python 实现</p></div>
        </section>
        <section class="turn" data-testid="conversation-turn-4">
          <div data-message-author-role="assistant" data-message-id="a2-v1"><div class="markdown"><h2>实现方案</h2><p>旧分支 Python 代码</p></div></div>
        </section>
      `;
    } else {
      transcript.innerHTML = `
        <section class="turn" data-testid="conversation-turn-1">
          <div data-message-author-role="user" data-message-id="u1"><p>介绍状态机</p></div>
        </section>
        <section class="turn" data-testid="conversation-turn-2">
          <div data-message-author-role="assistant" data-message-id="a1"><div class="markdown"><h2>基础概念</h2><p>第一轮回答</p></div></div>
        </section>
        <section class="turn" data-testid="conversation-turn-3">
          <div data-message-author-role="user" data-message-id="u2-v2"><p>给出 Rust 实现</p></div>
          <div class="pager"><button type="button">&lt;</button><span>2 / 2</span><button type="button">&gt;</button></div>
        </section>
        <section class="turn" data-testid="conversation-turn-4">
          <div data-message-author-role="assistant" data-message-id="a2-v2"><div class="markdown"><h2 id="active-branch-heading">实现方案</h2><p>当前分支 Rust 代码</p></div></div>
        </section>
      `;
    }
  };

  const read = createDOMConversationSource({
    window: dom.window,
    platform: "chatgpt",
    readContainers: () => ({
      userContainers: [...doc.querySelectorAll('[data-message-author-role="user"]')],
      assistantContainers: [...doc.querySelectorAll(".markdown")]
    })
  });
  const controller = createDOMIndexController({ window: dom.window, platform: "chatgpt", readMessages: read });

  try {
    renderTranscript(1);
    controller.configure(true, { retainLoaded: true });
    await controller.syncMounted();
    assert.equal(controller.snapshot().count, 4);

    // User edits the earlier prompt (turn 2), producing branch 2/2 with the same "实现方案" heading.
    renderTranscript(2);
    await controller.syncMounted();

    const outline = controller.outline({});
    const summaryHeadings = outline.items.filter((item) => item.type === "ai" && item.title === "实现方案");
    assert.equal(summaryHeadings.length, 1, "only the active branch heading remains in the sidebar outline");
    const activeHeadingNode = doc.getElementById("active-branch-heading");
    assert.equal(controller.resolveTarget(summaryHeadings[0].markerKey, {}), activeHeadingNode);

    const branchedUser = outline.items.find((item) => item.type === "user" && item.title.includes("Rust"));
    assert.equal(branchedUser?.branch, "2/2");
    assert.equal((await controller.search("Python")).total, 0, "pruned branch text does not leak into search");
    assert.equal((await controller.search("Rust")).total, 2);

    const exported = buildConversationExport({
      document: doc,
      conversation: controller.exportConversation(),
      locale: "en"
    });
    assert.match(exported.markdown, /> Saved branch: Turn 2 \(2\/2\)/);
    assert.match(exported.markdown, /## User · Branch 2\/2\n\n给出 Rust 实现/);
    assert.doesNotMatch(exported.markdown, /Python/);
  } finally {
    controller.dispose();
    dom.window.close();
  }
});

test("editing the very first prompt replaces the root branch in retained mode without dropping normal virtual windows", async () => {
  const dom = new JSDOM(`<main><div id="transcript" style="overflow-y:auto"></div></main>`, {
    url: "https://chatgpt.com/c/root-branch",
    pretendToBeVisual: true
  });
  const doc = dom.window.document;
  const transcript = doc.querySelector("#transcript");
  const read = createDOMConversationSource({
    window: dom.window,
    platform: "chatgpt",
    readContainers: () => ({
      userContainers: [...doc.querySelectorAll('[data-message-author-role="user"]')],
      assistantContainers: [...doc.querySelectorAll(".markdown")]
    })
  });
  const controller = createDOMIndexController({ window: dom.window, platform: "chatgpt", readMessages: read });

  try {
    transcript.innerHTML = `
      <section data-testid="conversation-turn-1"><div data-message-author-role="user" data-message-id="u1-v1"><p>原始首轮提问</p></div></section>
      <section data-testid="conversation-turn-2"><div data-message-author-role="assistant" data-message-id="a1-v1"><div class="markdown"><h2>概述</h2><p>旧根分支回答</p></div></div></section>
    `;
    controller.configure(true, { retainLoaded: true });
    await controller.syncMounted();
    assert.equal(controller.snapshot().count, 2);

    transcript.innerHTML = `
      <section data-testid="conversation-turn-1">
        <div data-message-author-role="user" data-message-id="u1-v2"><p>编辑后的首轮提问</p></div>
        <div><button type="button">&lt;</button><span>2 / 2</span><button type="button">&gt;</button></div>
      </section>
      <section data-testid="conversation-turn-2">
        <div data-message-author-role="assistant" data-message-id="a1-v2"><div class="markdown"><h2 id="v2-overview">概述</h2><p>新根分支回答</p></div></div>
      </section>
    `;
    await controller.syncMounted();

    assert.equal(controller.snapshot().count, 2);
    const items = controller.outline({}).items;
    assert.equal(items[0].branch, "2/2");
    assert.equal(items.filter((item) => item.title === "概述").length, 1);
    assert.equal(controller.resolveTarget(items[1].markerKey, {}), doc.getElementById("v2-overview"));
    assert.equal((await controller.search("旧根分支回答")).total, 0);
  } finally {
    controller.dispose();
    dom.window.close();
  }
});

test("older backfill and late-rendered branch or image updates do not prune newer retained history", async () => {
  const index = createConversationIndex({ platform: "chatgpt" });
  const textBlock = (value) => ({ type: "paragraph", children: [{ type: "text", value }] });
  try {
    await index.upsertMessages([
      { id: "u2", role: "user", blocks: [textBlock("Second question"), { type: "image", src: "https://cdn.example/placeholder.png", alt: "shot" }] },
      { id: "a2", role: "assistant", blocks: [textBlock("Second answer")] },
      { id: "u3", role: "user", blocks: [textBlock("Third question")] },
      { id: "a3", role: "assistant", blocks: [textBlock("Third answer")] }
    ]);

    // Backfilling older messages where the overlapping boundary message newly acquires a branch badge
    // or finishes lazy-loading an image must keep newer messages intact.
    await index.upsertMessages([
      { id: "u1", role: "user", blocks: [textBlock("First question")] },
      { id: "a1", role: "assistant", blocks: [textBlock("First answer")] },
      { id: "u2", role: "user", branch: "2/2", blocks: [textBlock("Second question"), { type: "image", src: "https://cdn.example/full.png", alt: "shot" }] }
    ], { older: true });

    assert.deepEqual(index.messageIds(), ["u1", "a1", "u2", "a2", "u3", "a3"]);

    // Non-backfill partial viewport update where a message's branch badge mounts late or image alt/src finishes loading
    // without changing anchorText must not prune trailing retained messages (even when the message already has a branch).
    await index.upsertMessages([
      { id: "u1", role: "user", branch: "1/2", blocks: [textBlock("First question")] }
    ]);
    await index.upsertMessages([
      { id: "u2", role: "user", branch: "2/2", blocks: [textBlock("Second question"), { type: "image", src: "https://cdn.example/full-hd.png", alt: "updated screenshot" }] }
    ]);

    assert.deepEqual(index.messageIds(), ["u1", "a1", "u2", "a2", "u3", "a3"]);

    // Same-ID assistant reuse where branch badge mounts before body content swaps must prune once content updates.
    await index.upsertMessages([
      { id: "a2", role: "assistant", branch: "2/2", blocks: [textBlock("Second answer")] }
    ]);
    assert.deepEqual(index.messageIds(), ["u1", "a1", "u2", "a2", "u3", "a3"]);

    await index.upsertMessages([
      { id: "a2", role: "assistant", branch: "2/2", blocks: [textBlock("Regenerated second answer")] }
    ]);
    assert.deepEqual(index.messageIds(), ["u1", "a1", "u2", "a2"]);
  } finally {
    index.dispose();
  }
});

test("nav-wrapped and semantic branch indicators are detected and stripped from parsed blocks and DOM exports", () => {
  const dom = new JSDOM(`
    <main>
      <div class="segment-user" data-message-id="u1">
        <p>说明缓存策略</p>
        <nav class="branch-nav"><button type="button">&lt;</button><span>2 / 2</span><button type="button">&gt;</button></nav>
      </div>
      <div class="segment-assistant" data-message-id="a1">
        <div class="markdown">
          <h2>缓存分层</h2>
          <p>内存与持久化</p>
          <span data-testid="branch-counter">2/3</span>
          <span aria-label="Version 2 of 3">Version 2 of 3</span>
        </div>
      </div>
    </main>
  `, { url: "https://chatgpt.com/c/nav-branch" });

  try {
    const doc = dom.window.document;
    const read = createDOMConversationSource({
      window: dom.window,
      platform: "chatgpt",
      readContainers: () => ({
        userContainers: [...doc.querySelectorAll(".segment-user")],
        assistantContainers: [...doc.querySelectorAll(".markdown")]
      })
    });
    const result = read();
    assert.equal(result.messages[0].branch, "2/2");
    assert.equal(result.messages[0].blocks.length, 1);
    assert.equal(result.messages[0].blocks[0].children[0].value, "说明缓存策略");
    assert.equal(result.messages[1].branch, "2/3");
    assert.equal(result.messages[1].blocks.some((b) => JSON.stringify(b).includes("2/3")), false);

    const exported = collectDOMConversation({
      document: doc,
      containers: [...doc.querySelectorAll(".markdown")],
      users: [{ element: doc.querySelector(".segment-user") }],
      title: "Nav Branch Chat",
      url: "https://chatgpt.com/c/nav-branch"
    });
    assert.equal(exported.messages[0].branch, "2/2");
    assert.equal(exported.messages[0].text, "说明缓存策略");
    assert.equal(exported.messages[1].branch, "2/3");
    assert.doesNotMatch(exported.messages[1].text, /2\/3/);
    assert.doesNotMatch(exported.messages[1].text, /Version 2 of 3/);
  } finally {
    dom.window.close();
  }
});
