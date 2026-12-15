import { appendSanitizedChapterContent } from "./chapter-markdown.js";
import { appendIndexedChapterBlock } from "./indexed-chapter-content.js";
import { createVirtualList } from "./virtual-list.js";
import {
  createChapterReaderState, updateChapterReader, enterChapter, searchChapterReader,
  chapterAncestors, chapterReaderVisibility, chapterTreeText
} from "./sidepanel-chapter-state.js";

export function createSidepanelChapterReader({ document: doc, locale, onLocate, onCopy, onQueryChange, onLoadChapter, isPinned = () => false, onTogglePin = () => {} }) {
  const win = doc.defaultView;
  const zh = locale === "zh";
  const label = (cn, en) => zh ? cn : en;
  const sessions = new Map();
  let currentKey = "";
  let state = createChapterReaderState();
  let signature = "";
  let active = false;
  let hoveredKey = "";
  let pendingRender = false;
  let scrollRestorePending = false;
  let virtualized = false;
  let virtualList = null;
  let virtualRowRenderer = null;
  let contentRevision = 0;
  let onlyPinned = false;
  let activeMatchKey = "";
  let lastObservedWidth = 0;
  const loadingChapters = new Set();
  const loadedChapters = new Map();
  const root = make("div", "chapter-tree-reader");
  const tip = make("div", "chapter-action-tip");
  tip.setAttribute("role", "status");
  tip.setAttribute("aria-live", "polite");
  let tipTimer;
  function hideTip() { win.clearTimeout(tipTimer); tip.remove(); }
  function showTip(text) {
    hideTip();
    doc.body.appendChild(tip);
    tip.textContent = text;
    positionMenu();
    tipTimer = win.setTimeout(hideTip, 2200);
  }
  const menu = make("div", "chapter-node-menu");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", label("章节操作", "Chapter actions"));

  function make(tag, className = "", text = "") {
    const node = doc.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }
  function appendImageLabel(parent, image) {
    const node = make(image.imageKey ? "button" : "span", "chapter-image-label", label("图片", "Image"));
    if (image.alt) node.title = image.alt;
    if (image.imageKey) { node.type = "button"; node.addEventListener("click", () => void onLocate(`index:${image.imageKey}`)); }
    parent.append(node);
  }
  function button(className, text, action) {
    const node = make("button", className, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }
  function bullet(key) {
    return [...root.querySelectorAll(".chapter-node-dot")].find((node) => node.dataset.key === key);
  }
  function headerBottomOffset() {
    return doc.querySelector(".window-search-bar")?.getBoundingClientRect?.()?.bottom || 0;
  }
  function captureAnchor() {
    if (!active || scrollRestorePending || !root.isConnected) return;
    const headerBottom = headerBottomOffset();
    const anchors = [...root.querySelectorAll("[data-anchor-key]")];
    for (const element of anchors) {
      const rect = element.getBoundingClientRect?.();
      if (!rect || rect.height <= 0 || rect.bottom <= headerBottom + 1) continue;
      state.anchor = {
        key: element.dataset.anchorKey,
        offset: rect.top - headerBottom,
        ratio: Math.max(0, Math.min(1, (headerBottom - rect.top) / rect.height))
      };
      return;
    }
    state.anchor = null;
  }
  function findAnchorElement(key) {
    if (!key) return null;
    for (const node of root.querySelectorAll("[data-anchor-key]")) {
      if (node.dataset.anchorKey === key) return node;
    }
    return null;
  }
  function restoreScroll({ useRatio = false } = {}) {
    const session = state;
    const y = session.scrollY;
    const anchor = session.anchor ? { ...session.anchor } : null;
    scrollRestorePending = true;
    win.requestAnimationFrame(() => {
      if (session === state && active) {
        const target = anchor ? findAnchorElement(anchor.key) : null;
        const rect = target?.getBoundingClientRect?.();
        if (target && rect && rect.height > 0) {
          const headerBottom = headerBottomOffset();
          const desiredTop = useRatio
            ? headerBottom - anchor.ratio * rect.height
            : headerBottom + anchor.offset;
          const delta = rect.top - desiredTop;
          if (Math.abs(delta) > 0.5) win.scrollTo(0, Math.max(0, win.scrollY + delta));
          session.scrollY = win.scrollY;
        } else {
          win.scrollTo(0, y);
        }
      }
      scrollRestorePending = false;
    });
  }
  function closeMenu(restoreFocus = true) {
    const key = state.menu;
    state.menu = "";
    menu.remove();
    hideTip();
    root.querySelectorAll(".is-menu-open").forEach((row) => row.classList.remove("is-menu-open"));
    const trigger = bullet(key);
    trigger?.setAttribute("aria-expanded", "false");
    if (restoreFocus) trigger?.focus({ preventScroll: true });
  }
  function positionMenu() {
    const trigger = bullet(state.menu);
    if (!trigger?.isConnected || !menu.isConnected) return;
    const rect = trigger.getBoundingClientRect();
    const size = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, win.innerWidth - size.width - 8));
    let top = rect.bottom + size.height + 8 <= win.innerHeight
      ? rect.bottom + 4 : Math.max(8, rect.top - size.height - 4);
    if (tip.isConnected) {
      const tipSize = tip.getBoundingClientRect();
      top = Math.min(Math.max(top, tipSize.height + 16), Math.max(8, win.innerHeight - size.height - 8));
      tip.style.left = `${Math.max(8, Math.min(left + (size.width - tipSize.width) / 2, win.innerWidth - tipSize.width - 8))}px`;
      tip.style.top = `${Math.max(8, top - tipSize.height - 8)}px`;
    }
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }
  function navigate(key) {
    closeMenu(false);
    enterChapter(state, key, win.scrollY);
    onQueryChange(state.query);
    paint();
    restoreScroll();
    win.requestAnimationFrame(() => root.querySelector(".chapter-node-title, .chapter-path button")?.focus({ preventScroll: true }));
  }
  function openMenu(node, focusFirst = true) {
    closeMenu(false);
    state.menu = node.markerKey;
    bullet(node.markerKey)?.setAttribute("aria-expanded", "true");
    bullet(node.markerKey)?.closest(".chapter-node-row")?.classList.add("is-menu-open");
    menu.replaceChildren();
    const action = (text, iconPath, handler, disabled = false) => {
      const item = button("chapter-menu-item", text, async () => {
        item.disabled = true;
        try {
          await handler();
        } catch {
          if (active) showTip(label("操作失败，请重试", "Action failed. Try again."));
        } finally { item.disabled = disabled; }
      });
      const icon = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      icon.setAttribute("focusable", "false");
      const path = doc.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", iconPath);
      icon.appendChild(path);
      item.prepend(icon);
      item.setAttribute("role", "menuitem");
      item.disabled = disabled;
      menu.appendChild(item);
    };
    if (state.focus !== node.markerKey) action(label("进入当前节点", "Focus this chapter"), "M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5M8 12h8m-4-4 4 4-4 4", () => navigate(node.markerKey));
    action(label("定位原文", "Locate in conversation"), "M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M12 10v4m-2-2h4", async () => {
      await onLocate(node.sourceKey);
      closeMenu();
    }, !node.sourceKey);
    const copy = async (key) => {
      await onCopy(virtualized && onLoadChapter ? (await onLoadChapter(key, "text")).text : chapterTreeText(state.nodes, key));
      if (active) showTip(label("已复制", "Copied"));
    };
    const pinned = Boolean(isPinned(node.markerKey));
    action(pinned ? label("取消星标", "Unpin chapter") : label("星标章节", "Pin chapter"), "M12 2.75l2.84 5.76 6.36.92-4.6 4.48 1.09 6.34L12 17.26 6.31 20.25 7.4 13.91 2.8 9.43l6.36-.92L12 2.75Z", () => {
      onTogglePin(node.markerKey);
      closeMenu();
    });
    action(label("复制本章", "Copy chapter"), "M9 9h12v12H9zM5 15H3V3h12v2", () => copy(node.markerKey));
    doc.body.appendChild(menu);
    positionMenu();
    if (focusFirst) menu.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  }
  function paint() {
    signature = "";
    const pinnedSet = onlyPinned ? new Set(state.nodes.map((n) => n.markerKey).filter((k) => isPinned(k))) : null;
    const visibility = chapterReaderVisibility(state, { onlyPinned, pinnedKeys: pinnedSet });
    const byKey = new Map(state.nodes.map((node) => [node.markerKey, node]));
    const children = [];
    if (state.focus) {
      const path = make("nav", "chapter-path");
      path.setAttribute("aria-label", label("章节路径", "Chapter path"));
      path.appendChild(button("", label("全部章节", "All chapters"), () => navigate("")));
      chapterAncestors(state.nodes, state.focus).forEach((key) => {
        path.appendChild(make("span", "chapter-path-separator", "/"));
        const item = key === state.focus ? make("span", "", byKey.get(key).title) : button("", byKey.get(key).title, () => navigate(key));
        if (key === state.focus) item.setAttribute("aria-current", "page");
        path.appendChild(item);
      });
      children.push(path);
    }
    const list = virtualized && virtualList ? root.querySelector(":scope > .chapter-tree-list") || make("ul", "chapter-tree-list") : make("ul", "chapter-tree-list");
    list.setAttribute("aria-label", label("章节", "Chapters"));
    function contentFor(part, node, partIndex, depth) {
      const content = make("div", "chapter-content chapter-tree-content");
      content.dataset.anchorKey = `${node.markerKey}:p:${partIndex}`;
      content.style.setProperty("--tree-depth", Math.min(depth, 3));
      if (part.lazy) {
        content.textContent = label("正在读取内容…", "Reading content…");
        content.setAttribute("aria-busy", "true");
        const key = `${currentKey}:${node.markerKey}`;
        if (!loadingChapters.has(key) && onLoadChapter) {
          loadingChapters.add(key);
          const session = state;
          void onLoadChapter(node.markerKey).then((result) => {
            if (state !== session || !active) return;
            const current = state.nodes.find((item) => item.markerKey === node.markerKey);
            if (!current) return;
            loadedChapters.set(node.markerKey, result.contents);
            current.contents = result.contents;
            signature = ""; paint();
          }).catch(() => {
            if (state !== session) return;
            content.removeAttribute("aria-busy");
            content.textContent = label("读取失败，重新展开以重试", "Could not load. Collapse and expand to retry.");
          }).finally(() => loadingChapters.delete(key));
        }
        return content;
      }
      if (part.ast) appendIndexedChapterBlock(content, part.ast, doc, appendImageLabel);
      else {
        const template = doc.createElement("template"); template.innerHTML = part.html || "";
        appendSanitizedChapterContent(content, template.content, doc, doc.baseURI, appendImageLabel);
        if (!part.html) content.textContent = part.text || "";
      }
      content.querySelectorAll("table, pre").forEach((element) => {
        const wrap = make("div", "chapter-table-wrap"); wrap.tabIndex = 0;
        wrap.setAttribute("role", "region"); wrap.setAttribute("aria-label", label("可横向滚动的内容", "Scrollable content"));
        element.replaceWith(wrap); wrap.appendChild(element);
      });
      return content;
    }
    function appendNode(node, parent, depth, shallow = false) {
      if (!node || !visibility.visible.has(node.markerKey)) return;
      const item = make("li", "chapter-tree-node");
      item.dataset.key = node.markerKey;
      item.dataset.anchorKey = node.markerKey;
      item.style.setProperty("--tree-depth", Math.min(depth, 3));
      const row = make("div", "chapter-node-row");
      if (isPinned(node.markerKey)) row.classList.add("is-pinned");
      if (activeMatchKey && activeMatchKey === node.markerKey) row.classList.add("is-search-current");
      if (hoveredKey === node.markerKey) row.classList.add("is-controls-visible");
      row.addEventListener("pointerleave", () => {
        if (hoveredKey === node.markerKey) hoveredKey = "";
        row.classList.remove("is-controls-visible");
      });
      const hasContents = node.contents.length > 0;
      const expanded = state.expanded.has(node.markerKey);
      const showChildren = expanded || (state.query && visibility.ancestors.has(node.markerKey) && !state.searchCollapsed.has(node.markerKey));
      const toggle = () => {
        state.scrollY = win.scrollY;
        closeMenu(false);
        if (showChildren) {
          state.expanded.delete(node.markerKey);
          if (state.query) state.searchCollapsed.add(node.markerKey);
        } else {
          state.expanded.add(node.markerKey);
          state.searchCollapsed.delete(node.markerKey);
        }
        paint();
        restoreScroll();
        [...root.querySelectorAll(".chapter-node-title")].find((el) => el.dataset.key === node.markerKey)?.focus({ preventScroll: true });
      };
      const disclosure = hasContents ? button("chapter-node-toggle", "", toggle) : make("span", "chapter-node-toggle");
      if (hasContents) {
        const actionLabel = showChildren ? label("折叠", "Collapse") : label("展开", "Expand");
        disclosure.title = actionLabel;
        disclosure.setAttribute("aria-label", `${actionLabel} ${node.title}`);
        disclosure.setAttribute("aria-expanded", String(Boolean(showChildren)));
        const icon = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 10 10");
        icon.setAttribute("aria-hidden", "true");
        icon.setAttribute("focusable", "false");
        const triangle = doc.createElementNS("http://www.w3.org/2000/svg", "path");
        triangle.setAttribute("d", "M0 0 10 5 0 10Z");
        icon.appendChild(triangle);
        disclosure.appendChild(icon);
      }
      const dot = button("chapter-node-dot", "", () => state.menu === node.markerKey ? closeMenu() : openMenu(node));
      dot.dataset.key = node.markerKey;
      dot.addEventListener("pointerenter", () => {
        hoveredKey = node.markerKey;
        row.classList.add("is-controls-visible");
      });
      dot.setAttribute("aria-label", `${label("章节操作", "Actions for")} ${node.title}`);
      dot.setAttribute("aria-haspopup", "menu");
      dot.setAttribute("aria-expanded", "false");
      const title = button("chapter-node-title", node.title, toggle);
      title.dataset.key = node.markerKey;
      if (hasContents) title.setAttribute("aria-expanded", String(Boolean(showChildren)));
      else title.disabled = true;
      row.append(disclosure, dot, title);
      if (isPinned(node.markerKey)) {
        const star = make("span", "chapter-pin-badge", "★");
        star.setAttribute("aria-label", label("已星标", "Pinned"));
        row.append(star);
      }
      item.appendChild(row);
      if (showChildren && !shallow) {
        for (const [partIndex, part] of node.contents.entries()) {
          if (part.type === "child") {
            const nested = make("ul", "chapter-tree-list chapter-tree-children");
            appendNode(byKey.get(part.key), nested, depth + 1);
            if (nested.childElementCount) item.appendChild(nested);
          } else if (expanded) {
            item.appendChild(contentFor(part, node, partIndex, depth));
          }
        }
      }
      parent.appendChild(item);
    }
    if (virtualized) {
      const rows = [];
      function flatten(node, depth) {
        if (!node || !visibility.visible.has(node.markerKey)) return;
        rows.push({ key: `title:${node.markerKey}`, node, depth, signature: JSON.stringify([node.title, depth, state.expanded.has(node.markerKey), state.query, [...state.searchCollapsed], Boolean(isPinned(node.markerKey)), activeMatchKey === node.markerKey]) });
        const expanded = state.expanded.has(node.markerKey);
        if (!expanded && !(state.query && visibility.ancestors.has(node.markerKey) && !state.searchCollapsed.has(node.markerKey))) return;
        node.contents.forEach((part, partIndex) => {
          if (part.type === "child") flatten(byKey.get(part.key), depth + 1);
          else if (expanded) rows.push({ key: `block:${node.markerKey}:${partIndex}`, node, part, partIndex, depth, signature: JSON.stringify(part) });
        });
      }
      visibility.roots.forEach((node) => flatten(node, 0));
      virtualRowRenderer = (item) => {
        if (item.part) { const li = make("li", "chapter-tree-node"); li.append(contentFor(item.part, item.node, item.partIndex, item.depth)); return li; }
        const temporary = make("ul"); appendNode(item.node, temporary, item.depth, true); return temporary.firstChild;
      };
      if (!virtualList) virtualList = createVirtualList({ element: list, gap: 0, estimateHeight: 48,
        getPinnedKeys: () => state.menu ? [`title:${state.menu}`] : [],
        createRow(item) { const row = virtualRowRenderer(item); row.chapterSignature = item.signature; return row; },
        updateRow(row, item) {
          if (row.chapterSignature === item.signature) return;
          const next = virtualRowRenderer(item); row.replaceChildren(...next.childNodes); row.chapterSignature = item.signature;
        }
      });
      virtualList.setItems(rows);
    } else visibility.roots.forEach((node) => appendNode(node, list, 0));
    if (!list.childElementCount) {
      const empty = make("div", "empty-search", state.query ? label("没有匹配的章节", "No matching chapters") : label("当前对话没有章节", "No chapters in this conversation"));
      if (state.query) empty.appendChild(button("secondary-button", label("清除搜索", "Clear search"), () => {
        searchChapterReader(state, "", win.scrollY);
        onQueryChange("");
        paint(); restoreScroll();
      }));
      children.push(empty);
    } else children.push(list);
    const focusedKey = doc.activeElement?.classList.contains("chapter-node-dot") ? doc.activeElement.dataset.key : "";
    root.replaceChildren(...children);
    if (focusedKey) bullet(focusedKey)?.focus({ preventScroll: true });
    if (state.menu && byKey.has(state.menu)) {
      bullet(state.menu)?.setAttribute("aria-expanded", "true");
      bullet(state.menu)?.closest(".chapter-node-row")?.classList.add("is-menu-open");
      positionMenu();
    } else menu.remove();
  }
  doc.addEventListener("pointerdown", (event) => {
    if (active && state.menu && !menu.contains(event.target) && !event.target.closest(".chapter-node-dot")) closeMenu(false);
  });
  doc.addEventListener("keydown", (event) => {
    if (!active || !state.menu) return;
    if (event.key === "Escape") { event.preventDefault(); closeMenu(); return; }
    if (!menu.contains(event.target)) return;
    const items = [...menu.querySelectorAll("button:not(:disabled)")];
    const index = items.indexOf(doc.activeElement);
    let next;
    if (event.key === "ArrowDown") next = items[(index + 1) % items.length];
    if (event.key === "ArrowUp") next = items[(index - 1 + items.length) % items.length];
    if (event.key === "Home") next = items[0];
    if (event.key === "End") next = items.at(-1);
    if (next) { event.preventDefault(); next.focus(); }
    if (event.key === "Tab") closeMenu();
  });
  win.addEventListener("scroll", () => { if (active && !scrollRestorePending) { state.scrollY = win.scrollY; captureAnchor(); } positionMenu(); }, { passive: true });
  win.addEventListener("resize", () => {
    positionMenu();
    if (active && state.anchor) restoreScroll({ useRatio: true });
  });
  if (typeof win.ResizeObserver === "function") {
    new win.ResizeObserver(() => {
      const nextWidth = root.getBoundingClientRect?.().width || 0;
      if (!active || !nextWidth || nextWidth === lastObservedWidth) {
        if (nextWidth) lastObservedWidth = nextWidth;
        return;
      }
      lastObservedWidth = nextWidth;
      if (state.anchor) restoreScroll({ useRatio: true });
    }).observe(root);
  }
  doc.addEventListener("selectionchange", () => {
    if (active && pendingRender && doc.getSelection()?.isCollapsed) {
      pendingRender = false;
      paint(); restoreScroll();
    }
  });
  return {
    element: root,
    scrollToChapter(key) {
      if (!active || !key) return;
      if (virtualized && virtualList) {
        virtualList.scrollToKey(`title:${key}`, { focus: true });
        return;
      }
      const row = [...root.querySelectorAll(".chapter-node-title")].find((el) => el.dataset.key === key);
      if (!row) return;
      const headerBottom = headerBottomOffset();
      const rect = row.getBoundingClientRect?.();
      if (rect) win.scrollTo(0, Math.max(0, win.scrollY + rect.top - headerBottom - 12));
      row.focus({ preventScroll: true });
    },
    update({ conversationKey, nodes, preferredKey, query, ready, virtualized: nextVirtualized = false, contentRevision: nextRevision = 0, onlyPinned: nextOnlyPinned = false, activeMatchKey: nextActiveMatchKey = "" }) {
      const resumed = !active || currentKey !== conversationKey;
      active = true;
      onlyPinned = Boolean(nextOnlyPinned);
      activeMatchKey = String(nextActiveMatchKey || "");
      if (virtualized !== nextVirtualized) { virtualList?.dispose(); virtualList = null; signature = ""; }
      virtualized = nextVirtualized;
      if (contentRevision !== nextRevision) { contentRevision = nextRevision; loadedChapters.clear(); signature = ""; }
      if (currentKey !== conversationKey) {
        if (virtualized) sessions.clear();
        closeMenu(false);
        hideTip();
        pendingRender = false;
        hoveredKey = "";
        currentKey = conversationKey;
        loadedChapters.clear(); loadingChapters.clear();
        virtualList?.dispose(); virtualList = null;
        state = sessions.get(currentKey) || createChapterReaderState();
        sessions.set(currentKey, state);
        signature = "";
        onQueryChange(state.query);
        query = state.query;
      }
      if (state.query !== query) searchChapterReader(state, query, win.scrollY);
      if (!ready) {
        if (!state.initialized) root.textContent = label("正在读取章节内容…", "Reading chapters…");
        else if (resumed) { paint(); restoreScroll(); }
        return root;
      }
      if (virtualized) nodes = nodes.map((node) => loadedChapters.has(node.markerKey) ? { ...node, contents: loadedChapters.get(node.markerKey) } : node);
      const pinnedKeySig = nodes.filter((node) => isPinned(node.markerKey)).map((node) => node.markerKey);
      const nextSignature = JSON.stringify([conversationKey, nodes, query, state.focus, [...state.expanded], onlyPinned, activeMatchKey, pinnedKeySig]);
      if (nextSignature !== signature) {
        updateChapterReader(state, nodes, preferredKey);
        const selection = doc.getSelection();
        if (!resumed && selection && !selection.isCollapsed && root.contains(selection.anchorNode)) pendingRender = true;
        else { paint(); restoreScroll(); }
        signature = nextSignature;
      }
      if (resumed) restoreScroll();
      return root;
    },
    suspend() {
      if (!active) return;
      state.scrollY = win.scrollY;
      closeMenu(false);
      active = false;
      hideTip();
      virtualList?.dispose(); virtualList = null;
    }
  };
}
