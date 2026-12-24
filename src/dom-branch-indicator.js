const COUNTER_PATTERN = /^\s*(\d{1,3})\s*[/／]\s*(\d{1,3})\s*$/;
const EN_SEMANTIC_BRANCH_PATTERN = /\b(?:branch|version|response|variant|edit|message|reply)\s*#?\s*(\d{1,3})\s*(?:of|\/)\s*(\d{1,3})\b/i;
const ZH_SEMANTIC_BRANCH_PATTERN = /(?:第\s*(\d{1,3})\s*(?:个|条|版|分支)?\s*[,，/／\s]*(?:共\s*)?(\d{1,3})\s*(?:个|条|版|分支)|(?:分支|版本|回复)\s*(\d{1,3})\s*[/／]\s*(\d{1,3}))/;
const PROSE_BLOCK_SELECTOR = "p, pre, code, table, tr, td, th, ul, ol, li, blockquote, h1, h2, h3, h4, h5, h6";
const NON_CONTROL_CONTENT_SELECTOR = `${PROSE_BLOCK_SELECTOR}, img, video, audio, canvas, iframe, a[href], textarea, input, select`;
const HIDDEN_OR_OWNED_SELECTOR = '#gpt-paragraph-nav, [data-polaris-backfill], [hidden], [aria-hidden="true"], script, style, template';
const BUTTON_SELECTOR = 'button, [role="button"]';

function formatValidBranch(currentRaw, totalRaw) {
  const current = Number(currentRaw);
  const total = Number(totalRaw);
  if (!Number.isInteger(current) || !Number.isInteger(total) || current < 1 || total < 2 || current > total) {
    return "";
  }
  return `${current}/${total}`;
}

export function parseBranchCounter(text) {
  const match = String(text || "").match(COUNTER_PATTERN);
  return match ? formatValidBranch(match[1], match[2]) : "";
}

export function parseSemanticBranchLabel(text) {
  const value = String(text || "");
  const en = value.match(EN_SEMANTIC_BRANCH_PATTERN);
  if (en) return formatValidBranch(en[1], en[2]);
  const zh = value.match(ZH_SEMANTIC_BRANCH_PATTERN);
  if (zh) return formatValidBranch(zh[1] || zh[3], zh[2] || zh[4]);
  return "";
}

function nonButtonCounterText(node) {
  if (node.nodeType === 3) return node.textContent || "";
  if (node.nodeType !== 1) return "";
  if (node.matches(`${HIDDEN_OR_OWNED_SELECTOR}, ${BUTTON_SELECTOR}, svg, .sr-only, .visually-hidden`)) return "";
  return Array.from(node.childNodes).map(nonButtonCounterText).join("");
}

function shallowBranchControlMatch(node) {
  if (!node || node.nodeType !== 1) return "";
  if (node.matches(`main, article, section, body, html, ${NON_CONTROL_CONTENT_SELECTOR}, ${HIDDEN_OR_OWNED_SELECTOR}`)) return "";
  if (node.closest(HIDDEN_OR_OWNED_SELECTOR)) return "";
  if (node.querySelector(NON_CONTROL_CONTENT_SELECTOR)) return "";
  const buttons = node.querySelectorAll(BUTTON_SELECTOR);
  if (buttons.length < 1 || buttons.length > 6) return "";
  return parseBranchCounter(nonButtonCounterText(node));
}

// Identifies the minimal toolbar/pager wrapper holding branch prev/next buttons
// and a "current / total" counter (e.g. `<button><</button><span>2 / 2</span><button>></button>`).
export function isBranchControlGroup(node) {
  const branch = shallowBranchControlMatch(node);
  if (!branch) return false;
  return !Array.from(node.children).some((child) => Boolean(shallowBranchControlMatch(child)));
}

export function branchFromControlGroup(node) {
  return isBranchControlGroup(node) ? shallowBranchControlMatch(node) : "";
}

const SEMANTIC_ATTR_SELECTOR = '[aria-label], [title], [data-testid*="branch" i], [data-testid*="version" i], [data-testid*="variant" i]';

function collectControlGroupCandidates(scope) {
  const candidates = new Set();
  const buttons = scope.querySelectorAll(BUTTON_SELECTOR);
  if (buttons.length) candidates.add(scope);
  for (const button of buttons) {
    let current = button.parentElement;
    for (let depth = 0; current && depth < 4; current = current.parentElement, depth++) {
      if (!scope.contains(current)) break;
      candidates.add(current);
      if (current === scope) break;
    }
  }
  return candidates;
}

function collectSemanticCandidates(scope) {
  const descendants = [...scope.querySelectorAll(SEMANTIC_ATTR_SELECTOR)];
  return scope.matches?.(SEMANTIC_ATTR_SELECTOR) ? [scope, ...descendants] : descendants;
}

function semanticBranchFromNode(node) {
  if (!node || node.nodeType !== 1) return "";
  if (node.closest(`${HIDDEN_OR_OWNED_SELECTOR}, ${PROSE_BLOCK_SELECTOR}`)) return "";
  const semantic = parseSemanticBranchLabel(node.getAttribute("aria-label") || "")
    || parseSemanticBranchLabel(node.getAttribute("title") || "");
  if (semantic) return semantic;
  const testId = node.getAttribute("data-testid") || "";
  if (/(?:branch|version|variant)/i.test(testId)) {
    return parseBranchCounter(node.textContent || "");
  }
  return "";
}

export function isSemanticBranchIndicatorNode(node) {
  if (!node || node.nodeType !== 1) return false;
  if (!node.hasAttribute("aria-label") && !node.hasAttribute("title") && !node.hasAttribute("data-testid")) return false;
  if (node.matches(`main, article, section, body, html, ${NON_CONTROL_CONTENT_SELECTOR}, ${HIDDEN_OR_OWNED_SELECTOR}`)) return false;
  if (node.querySelector(NON_CONTROL_CONTENT_SELECTOR)) return false;
  const branch = semanticBranchFromNode(node);
  if (!branch) return false;
  const rawText = nonButtonCounterText(node).trim();
  return Boolean(parseBranchCounter(rawText) || (rawText.length <= 32 && parseSemanticBranchLabel(rawText)));
}

export function findBranchControlGroups(scope) {
  if (!scope || scope.nodeType !== 1) return [];
  const groups = [];
  for (const node of collectControlGroupCandidates(scope)) {
    if (isBranchControlGroup(node)) groups.push(node);
  }
  return groups;
}

export function findInlineBranchIndicatorNodes(scope) {
  if (!scope || scope.nodeType !== 1) return [];
  const hits = new Set(findBranchControlGroups(scope));
  for (const node of collectSemanticCandidates(scope)) {
    if (node !== scope && isSemanticBranchIndicatorNode(node)) hits.add(node);
  }
  return [...hits].filter((node) => node !== scope);
}

export function stripBranchIndicators(root) {
  if (!root || root.nodeType !== 1) return false;
  const nodes = findInlineBranchIndicatorNodes(root);
  for (const node of nodes) node.remove();
  return nodes.length > 0;
}

export function findBranchIndicator(scope, { claimedNodes = null } = {}) {
  if (!scope || scope.nodeType !== 1) return null;
  for (const node of collectControlGroupCandidates(scope)) {
    if (claimedNodes?.has(node)) continue;
    const branch = branchFromControlGroup(node);
    if (branch) return { branch, node };
  }
  for (const node of collectSemanticCandidates(scope)) {
    if (claimedNodes?.has(node)) continue;
    const branch = semanticBranchFromNode(node);
    if (branch) return { branch, node };
  }
  return null;
}

function areSeparateMessages(first, second) {
  return first !== second && !first.contains(second) && !second.contains(first);
}

function exclusiveScopeFor(element, allElements) {
  let scope = element;
  for (let current = element.parentElement, depth = 0; current && depth < 6; current = current.parentElement, depth++) {
    if (/^(?:BODY|HTML|MAIN)$/i.test(current.tagName)) break;
    if (allElements.some((other) => areSeparateMessages(element, other) && current.contains(other))) break;
    scope = current;
  }
  return scope;
}

function sharedPairScope(userElement, assistantElement, allElements) {
  for (let current = userElement.parentElement, depth = 0; current && depth < 6; current = current.parentElement, depth++) {
    if (/^(?:BODY|HTML|MAIN)$/i.test(current.tagName)) break;
    if (!current.contains(assistantElement)) continue;
    const hasOther = allElements.some((other) => (
      areSeparateMessages(userElement, other)
      && areSeparateMessages(assistantElement, other)
      && current.contains(other)
    ));
    return hasOther ? null : current;
  }
  return null;
}

function pairIndicatorOwner(indicatorNode, userElement, assistantElement) {
  const controlsText = [
    indicatorNode.getAttribute("aria-label") || "",
    ...[...indicatorNode.querySelectorAll(BUTTON_SELECTOR)].map((btn) => `${btn.getAttribute("aria-label") || ""} ${btn.getAttribute("title") || ""}`)
  ].join(" ");
  if (/(?:response|reply|answer|regenerate|回复|回答|重新生成)/i.test(controlsText)) return assistantElement;
  if (/(?:prompt|question|edit|user|提问|编辑)/i.test(controlsText)) return userElement;
  return (indicatorNode.compareDocumentPosition(assistantElement) & 4) ? userElement : assistantElement;
}

export function readMessageBranches(entries = []) {
  const connected = entries.filter((entry) => entry?.element?.isConnected);
  const allElements = connected.map((entry) => entry.element);
  const branches = new Map();
  const claimedNodes = new Set();

  for (const { element } of connected) {
    const scope = exclusiveScopeFor(element, allElements);
    const hit = findBranchIndicator(scope, { claimedNodes });
    if (hit) {
      branches.set(element, hit.branch);
      claimedNodes.add(hit.node);
    }
  }

  for (let index = 0; index < connected.length - 1; index++) {
    const first = connected[index];
    const second = connected[index + 1];
    if (first.role !== "user" || second.role !== "assistant") continue;
    if (branches.has(first.element) && branches.has(second.element)) continue;
    const pairScope = sharedPairScope(first.element, second.element, allElements);
    if (!pairScope) continue;
    const hit = findBranchIndicator(pairScope, { claimedNodes });
    if (!hit) continue;
    const owner = pairIndicatorOwner(hit.node, first.element, second.element);
    if (!branches.has(owner)) {
      branches.set(owner, hit.branch);
      claimedNodes.add(hit.node);
    }
  }

  return branches;
}
