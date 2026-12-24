import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

import { hasRelevantMarkerMutation } from "../src/marker-mutation-relevance.js";

function node({ matches = [], descendants = [] } = {}) {
  return {
    parentElement: null,
    matches(selector) {
      return matches.includes(selector);
    },
    querySelector(selector) {
      return descendants.includes(selector) ? {} : null;
    }
  };
}

function mutation({ type = "childList", target, addedNodes = [], removedNodes = [], attributeName = null }) {
  return { type, target, addedNodes, removedNodes, attributeName };
}

test("无关宿主 DOM 变化不会触发 Maker 扫描", () => {
  const knownAssistant = node();
  const unrelated = node();
  knownAssistant.contains = () => false;

  assert.equal(hasRelevantMarkerMutation({
    mutations: [mutation({ target: unrelated })],
    knownContainers: [knownAssistant],
    sourceSelectors: [".assistant"]
  }), false);
});

test("已知会话容器内变化会触发 Maker 扫描", () => {
  const knownAssistant = node();
  const changedTextParent = node();
  knownAssistant.contains = (candidate) => candidate === changedTextParent;

  assert.equal(hasRelevantMarkerMutation({
    mutations: [mutation({ target: changedTextParent })],
    knownContainers: [knownAssistant],
    sourceSelectors: [".assistant"]
  }), true);
});

test("已知会话容器内图片地址变化会触发 Maker 扫描", () => {
  const knownUser = node();
  const changedImage = node();
  knownUser.contains = (candidate) => candidate === changedImage;

  assert.equal(hasRelevantMarkerMutation({
    mutations: [mutation({ type: "attributes", target: changedImage, attributeName: "src" })],
    knownContainers: [knownUser],
    sourceSelectors: ["user-query"]
  }), true);
});

test("新增或移除会话容器会触发 Maker 扫描", () => {
  const unrelated = node();
  const addedAssistant = node({ matches: [".assistant"] });
  const removedAssistant = node({ matches: [".assistant"] });
  const options = {
    knownContainers: [],
    sourceSelectors: [".assistant"]
  };

  assert.equal(hasRelevantMarkerMutation({
    ...options,
    mutations: [mutation({ target: unrelated, addedNodes: [addedAssistant] })]
  }), true);
  assert.equal(hasRelevantMarkerMutation({
    ...options,
    mutations: [mutation({ target: unrelated, removedNodes: [removedAssistant] })]
  }), true);
});

test("分支切换控件的直接文本节点、多层嵌套文本及外部 toolbar 插入均会触发 Maker 扫描", () => {
  const dom = new JSDOM(`
    <main>
      <div class="direct-pager"><button type="button">&lt;</button>2 / 2<button type="button">&gt;</button></div>
      <div class="nested-pager"><button type="button">&lt;</button><span><span>1 / 3</span></span><button type="button">&gt;</button></div>
      <div class="external-toolbar"><div class="actions"><button type="button">Copy</button><div class="pager"><button type="button">&lt;</button><span>2 / 2</span><button type="button">&gt;</button></div></div></div>
    </main>
  `);
  try {
    const doc = dom.window.document;
    const directText = [...doc.querySelector(".direct-pager").childNodes].find((child) => child.nodeType === 3);
    const nestedText = doc.querySelector(".nested-pager span span").firstChild;
    const toolbar = doc.querySelector(".external-toolbar");

    assert.equal(hasRelevantMarkerMutation({
      mutations: [mutation({ type: "characterData", target: directText })],
      knownContainers: [],
      sourceSelectors: []
    }), true);

    assert.equal(hasRelevantMarkerMutation({
      mutations: [mutation({ type: "characterData", target: nestedText })],
      knownContainers: [],
      sourceSelectors: []
    }), true);

    assert.equal(hasRelevantMarkerMutation({
      mutations: [mutation({ type: "childList", target: doc.querySelector("main"), addedNodes: [toolbar] })],
      knownContainers: [],
      sourceSelectors: []
    }), true);

    // Outer container attribute/child mutations unrelated to branch controls must not falsely trigger via descendant scan.
    const unrelatedBanner = doc.createElement("div");
    assert.equal(hasRelevantMarkerMutation({
      mutations: [
        mutation({ type: "attributes", target: doc.querySelector("main"), attributeName: "data-theme" }),
        mutation({ type: "childList", target: doc.querySelector("main"), addedNodes: [unrelatedBanner] })
      ],
      knownContainers: [],
      sourceSelectors: []
    }), false);
  } finally {
    dom.window.close();
  }
});
