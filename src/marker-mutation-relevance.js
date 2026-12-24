import { findBranchControlGroups, isBranchControlGroup, parseBranchCounter } from "./dom-branch-indicator.js";

function elementForNode(node) {
  if (node && typeof node.matches === "function") {
    return node;
  }
  return node?.parentElement || null;
}

function isInsideKnownContainer(node, knownContainers) {
  const element = elementForNode(node);
  if (!element) {
    return false;
  }
  return knownContainers.some((container) => (
    container === element
      || (typeof container.contains === "function" && container.contains(element))
  ));
}

function matchesMarkerSource(node, sourceSelectors) {
  if (!node || typeof node.matches !== "function") {
    return false;
  }

  return sourceSelectors.some((selector) => {
    try {
      return node.matches(selector)
        || (typeof node.querySelector === "function" && Boolean(node.querySelector(selector)));
    } catch {
      return false;
    }
  });
}

function hasBranchControlAncestor(node, maxDepth = 3) {
  let current = node?.nodeType === 3 ? node.parentElement : elementForNode(node);
  for (let depth = 0; current && depth <= maxDepth; current = current.parentElement, depth++) {
    if (isBranchControlGroup(current)) return true;
  }
  return false;
}

function isBranchMutationNode(node, { scanDescendants = false } = {}) {
  if (!node) return false;
  if (node.nodeType === 3) {
    return Boolean(parseBranchCounter(node.textContent || "")) && hasBranchControlAncestor(node, 3);
  }
  const element = elementForNode(node);
  if (!element) return false;
  if (hasBranchControlAncestor(element, 3)) {
    return true;
  }
  return scanDescendants && findBranchControlGroups(element).length > 0;
}

export function hasRelevantMarkerMutation({ mutations, knownContainers, sourceSelectors }) {
  return mutations.some((mutation) => {
    if (isInsideKnownContainer(mutation.target, knownContainers) || isBranchMutationNode(mutation.target)) {
      return true;
    }
    if (mutation.type !== "childList") {
      return false;
    }

    return [...mutation.addedNodes, ...mutation.removedNodes].some((node) => (
      isInsideKnownContainer(node, knownContainers)
        || isBranchMutationNode(node, { scanDescendants: true })
        || (typeof node?.contains === "function" && knownContainers.some((container) => node.contains(container)))
        || matchesMarkerSource(node, sourceSelectors)
    ));
  });
}
