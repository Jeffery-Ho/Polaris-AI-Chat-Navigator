import { isBranchControlGroup, parseBranchCounter } from "./dom-branch-indicator.js";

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

function isBranchMutationNode(node) {
  if (!node) return false;
  if (node.nodeType === 3) {
    return Boolean(parseBranchCounter(node.textContent || ""))
      && Boolean(node.parentElement && isBranchControlGroup(node.parentElement.parentElement || node.parentElement));
  }
  const element = elementForNode(node);
  if (!element) return false;
  if (isBranchControlGroup(element) || (element.parentElement && isBranchControlGroup(element.parentElement))) {
    return true;
  }
  return Boolean(parseBranchCounter(element.textContent || ""))
    && Boolean(element.parentElement && isBranchControlGroup(element.parentElement));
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
        || isBranchMutationNode(node)
        || (typeof node?.contains === "function" && knownContainers.some((container) => node.contains(container)))
        || matchesMarkerSource(node, sourceSelectors)
    ));
  });
}
