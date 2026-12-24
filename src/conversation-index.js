import { matchesSearch } from "./window-search.js";
import { visitConversationImages } from "./conversation-images.js";

function inlineText(nodes = [], imagePlaceholder = "[Image]", imageLabelsOnly = false) {
  return nodes.map((node) => {
    if (node.type === "image") return imagePlaceholder ? imageLabelsOnly ? imagePlaceholder : node.alt || imagePlaceholder : "";
    return node.value ?? inlineText(node.children, imagePlaceholder, imageLabelsOnly);
  }).join("");
}

function blockText(block, imagePlaceholder = "[Image]", imageLabelsOnly = false, includeAttachments = true) {
  if (block.type === "image") return imageLabelsOnly ? imagePlaceholder : block.alt || imagePlaceholder;
  if (block.type === "attachment") return includeAttachments ? block.name : "";
  if (block.value != null) return block.value;
  if (block.type === "table") return [block.headers, ...block.rows].map((row) => row.map((cell) => inlineText(cell, imagePlaceholder, imageLabelsOnly)).join(" | ")).join("\n");
  if (block.items) return block.items.map((item) => [inlineText(item.inline, imagePlaceholder, imageLabelsOnly), ...(item.children || []).map((child) => blockText(child, imagePlaceholder, imageLabelsOnly, includeAttachments))].join("\n")).join("\n");
  if (block.blocks) return block.blocks.map((child) => blockText(child, imagePlaceholder, imageLabelsOnly, includeAttachments)).join("\n");
  return inlineText(block.children, imagePlaceholder, imageLabelsOnly);
}

function blockAnchorText(block) {
  if (block.type === "image") return "";
  if (block.type === "attachment") return block.name;
  if (block.type === "table") return [block.headers, ...block.rows].map((row) => row.map((cell) => inlineText(cell, "")).join("")).join("");
  if (block.items) return block.items.map((item) => inlineText(item.inline, "") + (item.children || []).map(blockAnchorText).join("")).join("");
  if (block.blocks) return block.blocks.map(blockAnchorText).join("");
  return block.value ?? inlineText(block.children, "");
}

export function normalizeAnchorText(value) {
  // ChatGPT includes this memory-citation token in API text but does not paint it.
  return normalizeIndexedText(value).replace(/\uE200memcite\uE201/gu, "").replace(/\s/gu, "");
}

export function normalizeIndexedText(value) {
  return String(value).normalize("NFKC").toLocaleLowerCase().replace(/\s+/gu, " ").trim();
}

// Compute offsets only for returned hits, rather than retaining an offset per
// character for every message in a potentially very large conversation.
export function indexedSnippet(text, query, occurrenceIndex = 0) {
  const normalized = normalizeIndexedText(text);
  const needle = normalizeIndexedText(query);
  let hit = needle ? normalized.indexOf(needle) : -1;
  if (hit >= 0 && occurrenceIndex > 0) {
    let cursor = hit;
    for (let index = 0; index < occurrenceIndex; index++) {
      const next = normalized.indexOf(needle, cursor + needle.length);
      if (next < 0) break;
      hit = next;
      cursor = next;
    }
  }
  if (!needle || !matchesSearch(query, text)) return [{ text: text.slice(0, 160), match: false }];
  const offsets = [];
  let value = "";
  let whitespace = false;
  for (const { segment, index } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)) {
    for (const character of segment.normalize("NFKC").toLocaleLowerCase()) {
      if (/\s/u.test(character)) {
        if (!value || whitespace) continue;
        whitespace = true;
        value += " "; offsets.push([index, index + segment.length]);
      } else {
        whitespace = false;
        value += character;
        for (let unit = 0; unit < character.length; unit++) offsets.push([index, index + segment.length]);
      }
    }
  }
  if (hit < 0) {
    const ranges = [];
    let cursor = 0;
    for (const character of needle.replace(/\s/gu, "")) {
      const at = normalized.indexOf(character, cursor);
      if (at < 0) break;
      ranges.push([offsets[at][0], offsets[at + character.length - 1][1]]);
      cursor = at + character.length;
    }
    const start = ranges[0][0];
    const limit = Math.min(text.length, start + 160);
    const parts = [];
    let position = Math.max(0, start - 40);
    if (position) parts.push({ text: "…", match: false });
    for (const [from, to] of ranges) {
      if (from >= limit) break;
      if (from > position) parts.push({ text: text.slice(position, from), match: false });
      if (to > position) parts.push({ text: text.slice(Math.max(position, from), to), match: true });
      position = Math.max(position, to);
    }
    parts.push({ text: text.slice(position, limit) + (limit < text.length ? "…" : ""), match: false });
    return parts;
  }
  const start = offsets[hit]?.[0] ?? 0;
  const end = offsets[hit + needle.length - 1]?.[1] ?? start;
  return [
    { text: `${start > 60 ? "…" : ""}${text.slice(Math.max(0, start - 60), start)}`, match: false },
    { text: text.slice(start, end), match: true },
    { text: `${text.slice(end, end + 100)}${end + 100 < text.length ? "…" : ""}`, match: false }
  ];
}

function visitAttachments(nodes, visit) {
  for (const node of nodes || []) {
    if (node.type === "attachment") visit(node);
    if (node.blocks) visitAttachments(node.blocks, visit);
    for (const item of node.items || []) visitAttachments(item.children, visit);
  }
}

function userMessageTitle(record, imagePlaceholder) {
  const text = record.blocks.map((block) => blockText(block, "", true, false).replace(/[ \t]+/g, " ").trim()).filter(Boolean).join("\n\n");
  if (text) return text.slice(0, 160);
  const names = []; visitAttachments(record.blocks, (attachment) => names.push(attachment.name));
  if (names.length) return names.join("\n\n").slice(0, 160);
  let hasImages = false; visitConversationImages(record.blocks, () => { hasImages = true; });
  return hasImages ? imagePlaceholder : "";
}

// Public AST projection: keep only whitelisted block fields and validate the
// structure the DOM reader produced, without any cache or private API payload.
function normalizeImageNode(node) {
  if (typeof node.src !== "string" || typeof node.alt !== "string" || typeof node.imageKey !== "string") throw new Error("invalid-ast");
  return { type: "image", src: node.src, alt: node.alt, imageKey: node.imageKey,
    ...Object.fromEntries(["width", "height"].filter((key) => Number.isFinite(node[key]) && node[key] > 0).map((key) => [key, node[key]])),
    ...(typeof node.mimeType === "string" ? { mimeType: node.mimeType } : {}) };
}

function normalizeInlineNodes(nodes, depth) {
  if (!Array.isArray(nodes) || depth > 128) throw new Error("invalid-ast");
  return nodes.map((node) => {
    if (node?.type === "image") return normalizeImageNode(node);
    if (["text", "code"].includes(node?.type) && typeof node.value === "string") return { type: node.type, value: node.value };
    if (node?.type === "break") return { type: "break" };
    if (["strong", "em", "del", "link"].includes(node?.type)) {
      const result = { type: node.type, children: normalizeInlineNodes(node.children, depth + 1) };
      if (node.type === "link") { if (typeof node.href !== "string") throw new Error("invalid-ast"); result.href = node.href; }
      return result;
    }
    throw new Error("invalid-ast");
  });
}

function normalizeBlocks(nodes, depth = 0) {
  if (!Array.isArray(nodes) || depth > 128) throw new Error("invalid-ast");
  return nodes.map((node) => {
    if (node?.type === "image") return normalizeImageNode(node);
    if (node?.type === "attachment" && typeof node.name === "string" && node.name.trim()) return {
      type: "attachment", name: node.name,
      ...Object.fromEntries(["mimeType", "url", "attachmentKey"].filter((key) => typeof node[key] === "string").map((key) => [key, node[key]]))
    };
    if (node?.type === "paragraph" || node?.type === "heading" && Number.isInteger(node.level) && node.level >= 1 && node.level <= 6)
      return { type: node.type, ...(node.type === "heading" ? { level: node.level } : {}), children: normalizeInlineNodes(node.children, depth + 1) };
    if (node?.type === "rule") return { type: "rule" };
    if (node?.type === "codeBlock" && typeof node.value === "string") return { type: node.type, value: node.value,
      ...(/^[a-zA-Z0-9_+-]+$/.test(node.language || "") ? { language: node.language } : {}) };
    if (node?.type === "quote") return { type: node.type, blocks: normalizeBlocks(node.blocks, depth + 1) };
    if (node?.type === "table" && Array.isArray(node.headers) && Array.isArray(node.rows))
      return { type: node.type, headers: node.headers.map((cell) => normalizeInlineNodes(cell, depth + 1)), rows: node.rows.map((row) => {
        if (!Array.isArray(row)) throw new Error("invalid-ast"); return row.map((cell) => normalizeInlineNodes(cell, depth + 1));
      }) };
    if (node?.type === "list" && typeof node.ordered === "boolean" && Array.isArray(node.items)) return {
      type: node.type, ordered: node.ordered, items: node.items.map((item) => ({ inline: normalizeInlineNodes(item.inline, depth + 1),
        children: normalizeBlocks(item.children, depth + 1), ...(typeof item.checked === "boolean" ? { checked: item.checked } : {}) }))
    };
    throw new Error("invalid-ast");
  });
}

function structuredRecordFor(source, previous, imagePlaceholder) {
  if (typeof source?.id !== "string" || !source.id || !["user", "assistant"].includes(source.role) || !Array.isArray(source.blocks)
    || source.replyTo !== undefined && typeof source.replyTo !== "string"
    || source.branch !== undefined && typeof source.branch !== "string") throw new Error("unsupported-format");
  const blocks = structuredClone(source.blocks);
  let imageOrdinal = 0; let attachmentOrdinal = 0;
  visitConversationImages(blocks, (image) => { image.imageKey = `${source.id}:image:${imageOrdinal++}`; });
  visitAttachments(blocks, (attachment) => { attachment.attachmentKey = `${source.id}:attachment:${attachmentOrdinal++}`; });
  let normalizedBlocks;
  try { normalizedBlocks = normalizeBlocks(blocks); } catch { throw new Error("unsupported-format"); }
  const markdown = typeof source.markdown === "string" ? source.markdown : "";
  const replyTo = typeof source.replyTo === "string" ? source.replyTo : undefined;
  const branch = typeof source.branch === "string" && source.branch ? source.branch : undefined;
  const signature = JSON.stringify([source.role, markdown, normalizedBlocks, replyTo, branch]);
  let hash = 2166136261;
  for (let i = 0; i < signature.length; i++) hash = Math.imul(hash ^ signature.charCodeAt(i), 16777619);
  const projected = { id: source.id, role: source.role, time: typeof source.time === "number" ? source.time : null,
    blocks: normalizedBlocks, markdown, text: "", anchorText: "", searchText: "", fingerprint: `structured:${signature.length}:${hash >>> 0}`,
    ...(branch !== undefined ? { branch } : {}),
    ...(replyTo !== undefined ? { replyTo } : {}) };
  if (previous?.fingerprint === projected.fingerprint && previous.markdown === projected.markdown && previous.role === projected.role
    && previous.replyTo === projected.replyTo && previous.branch === projected.branch && JSON.stringify(previous.blocks) === JSON.stringify(projected.blocks))
    return previous.time === projected.time ? previous : { ...previous, time: projected.time };
  projected.text = projected.blocks.map((block) => blockText(block, imagePlaceholder)).join("\n\n");
  projected.anchorText = normalizeAnchorText(projected.blocks.map(blockAnchorText).join(""));
  projected.searchText = normalizeIndexedText(projected.text);
  return projected;
}

// A mounted window may be anywhere in the history. Existing IDs keep their
// positions; only new runs are inserted beside their known neighboring IDs.
function mergeMountedOrder(order, incoming, older) {
  const positions = new Map(order.map((id, index) => [id, index]));
  if (!incoming.some((id) => positions.has(id))) return older ? [...incoming, ...order] : [...order, ...incoming];
  const before = new Map(); const after = new Map();
  let previous = null; let pending = [];
  const place = (next) => {
    if (!pending.length) return;
    const useNext = next !== null && (previous === null || positions.get(next) > positions.get(previous));
    const map = useNext ? before : after; const anchor = useNext ? next : previous;
    map.set(anchor, [...(map.get(anchor) || []), ...pending]); pending = [];
  };
  for (const id of incoming) {
    if (positions.has(id)) { place(id); previous = id; }
    else pending.push(id);
  }
  place(null);
  return order.flatMap((id) => [...(before.get(id) || []), id, ...(after.get(id) || [])]);
}

const DEFAULT_MAX_RICH_RECORDS = 400;
const COMPACT_TEXT_LIMIT = 400;

function compactBlocks(blocks = []) {
  const result = [];
  for (const block of blocks) {
    if (!block) continue;
    if (block.type === "heading" || block.type === "image" || block.type === "attachment" || block.type === "rule") {
      result.push(block);
      continue;
    }
    if (block.type === "table") {
      result.push({ type: "table", headers: block.headers, rows: block.rows.slice(0, 8) });
      continue;
    }
    if (block.type === "list") {
      result.push({
        type: "list",
        ordered: block.ordered,
        items: (block.items || []).map((item) => ({
          inline: item.inline,
          children: [],
          ...(typeof item.checked === "boolean" ? { checked: item.checked } : {})
        }))
      });
      continue;
    }
    if (block.type === "paragraph" && block.children?.[0]?.type === "strong") {
      result.push(block);
      continue;
    }
    const text = blockText(block, "").trim();
    if (!text) continue;
    const truncated = text.length > COMPACT_TEXT_LIMIT ? `${text.slice(0, COMPACT_TEXT_LIMIT)}…` : text;
    result.push({ type: "paragraph", children: [{ type: "text", value: truncated }] });
  }
  return result;
}

function compactRecord(record) {
  if (!record || record.compacted) return record;
  return {
    ...record,
    markdown: "",
    blocks: compactBlocks(record.blocks),
    compacted: true
  };
}

export function createConversationIndex({ platform = "chatgpt", yieldTask = () => new Promise((resolve) => setTimeout(resolve, 0)), imagePlaceholder = "[Image]", maxRichRecords = DEFAULT_MAX_RICH_RECORDS } = {}) {
  let records = new Map();
  let order = [];
  const observedNext = new Map();
  let title = "";
  let revision = 0;
  let phase = "loading";
  let coverage = "loaded";
  let error = "";
  const outlineFragmentCache = new WeakMap();
  const listeners = new Set();
  const notify = () => { revision++; listeners.forEach((listener) => listener(status())); };
  const status = () => ({ phase, coverage, title, count: records.size, total: phase === "complete" && coverage === "complete" ? records.size : null, revision, error });

  function pruneDivergedHistory(ids, normalized, { older = false, atConversationStart = false } = {}) {
    if (!order.length || !ids.length || older) return { baseOrder: order, pruned: false };
    const orderIndex = new Map(order.map((id, index) => [id, index]));
    const incomingSet = new Set(ids);
    if (!ids.some((id) => orderIndex.has(id))) {
      if (atConversationStart && Boolean(normalized.get(ids[0])?.branch || records.get(order[0])?.branch)) {
        records.clear();
        observedNext.clear();
        return { baseOrder: [], pruned: true };
      }
      return { baseOrder: order, pruned: false };
    }

    let cutoff = Infinity;
    const hasKnownTrailingAnchor = (fromWindowIndex, anchorOrderPos) =>
      ids.slice(fromWindowIndex).some((laterId) => (orderIndex.get(laterId) ?? -1) > anchorOrderPos);

    for (let index = 0; index < ids.length; index++) {
      const id = ids[index];
      const anchorPos = orderIndex.get(id);
      if (anchorPos === undefined) continue;
      const previous = records.get(id);
      const next = normalized.get(id);
      const contentChanged = Boolean(previous && next && previous.anchorText !== next.anchorText);
      const branchSwitchedOnSameId = Boolean(previous && next && (
        (previous.branch && next.branch && previous.branch !== next.branch)
        || (Boolean(next.branch) && contentChanged)
        || (previous.role === "user" && contentChanged)
      ));
      if (branchSwitchedOnSameId && !hasKnownTrailingAnchor(index + 1, anchorPos)) {
        cutoff = Math.min(cutoff, anchorPos + 1);
      }
      if (index + 1 >= ids.length) continue;
      const nextInWindow = ids[index + 1];
      const priorNext = observedNext.get(id);
      const replacedContiguousSuccessor = Boolean(priorNext && priorNext !== nextInWindow && !incomingSet.has(priorNext));
      const branchedIntoNewSuccessor = !orderIndex.has(nextInWindow) && Boolean(normalized.get(nextInWindow)?.branch);
      if ((replacedContiguousSuccessor || branchedIntoNewSuccessor) && !hasKnownTrailingAnchor(index + 1, anchorPos)) {
        cutoff = Math.min(cutoff, anchorPos + 1);
      }
    }

    if (cutoff >= order.length) return { baseOrder: order, pruned: false };
    const removed = new Set();
    const baseOrder = order.filter((id, pos) => {
      if (pos < cutoff || incomingSet.has(id)) return true;
      removed.add(id);
      return false;
    });
    if (!removed.size) return { baseOrder: order, pruned: false };
    for (const id of removed) {
      records.delete(id);
      observedNext.delete(id);
    }
    for (const [key, value] of observedNext) {
      if (removed.has(value)) observedNext.delete(key);
    }
    return { baseOrder, pruned: true };
  }

  async function upsertMessages(messages, { complete = true, replace = false, older = false, atConversationStart = false, coverage: nextCoverage = "loaded", signal, onProgress, progressive = false, unchangedIds = new Set() } = {}) {
    if (!Array.isArray(messages)) throw new Error("unsupported-format");
    const publishInitial = progressive && !records.size;
    if (publishInitial) { phase = "loading"; coverage = "loaded"; error = ""; }
    const normalized = new Map(); let budgetStart = performance.now();
    let processed = 0;
    onProgress?.({ count: processed, total: messages.length });
    for (const message of messages) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const previous = normalized.get(message?.id) || records.get(message?.id);
      const reuse = unchangedIds.has(message?.id) && previous && previous.role === message.role
        && previous.replyTo === message.replyTo && previous.branch === message.branch && previous.markdown === (message.markdown || "")
        && previous.time === (typeof message.time === "number" ? message.time : null);
      const record = reuse ? previous : structuredRecordFor(message, previous, imagePlaceholder);
      normalized.set(record.id, record);
      if (publishInitial) {
        if (!records.has(record.id)) order.push(record.id);
        records.set(record.id, record);
      }
      processed++;
      if (performance.now() - budgetStart > 8) {
        onProgress?.({ count: processed, total: messages.length });
        if (publishInitial) notify();
        await yieldTask(); budgetStart = performance.now();
      }
    }
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    onProgress?.({ count: processed, total: messages.length });
    const ids = [...normalized.keys()];
    const { baseOrder, pruned } = replace
      ? { baseOrder: [], pruned: false }
      : pruneDivergedHistory(ids, normalized, { older, atConversationStart });
    const nextOrder = replace ? ids : mergeMountedOrder(baseOrder, ids, older);
    const nextPhase = complete ? "complete" : "loading";
    nextCoverage = nextCoverage === "complete" ? "complete" : "loaded";
    const changed = pruned || publishInitial && normalized.size > 0 || nextPhase !== phase || nextCoverage !== coverage || Boolean(error) || nextOrder.length !== order.length
      || nextOrder.some((id, index) => id !== order[index]) || [...normalized].some(([id, record]) => records.get(id) !== record);
    if (replace) { records = new Map(); observedNext.clear(); }
    for (const [id, record] of normalized) records.set(id, record);
    for (let index = 0; index < ids.length - 1; index++) observedNext.set(ids[index], ids[index + 1]);
    if (Number.isSafeInteger(maxRichRecords) && maxRichRecords > 0 && nextOrder.length > maxRichRecords) {
      const cutoff = nextOrder.length - maxRichRecords;
      for (let i = 0; i < cutoff; i++) {
        const id = nextOrder[i];
        const existing = records.get(id);
        if (existing && !existing.compacted) records.set(id, compactRecord(existing));
      }
    }
    order = nextOrder; phase = nextPhase; coverage = nextCoverage; error = "";
    if (changed) notify();
    return status();
  }

  function outlineFragmentFor(record, { configKey, levels, strong, listTitles, ordered }) {
    let byConfig = outlineFragmentCache.get(record);
    if (!byConfig) {
      byConfig = new Map();
      outlineFragmentCache.set(record, byConfig);
    }
    const cached = byConfig.get(configKey);
    if (cached) return cached;
    const rootKey = `index:${record.id}`;
    if (record.role === "user") {
      const title = userMessageTitle(record, imagePlaceholder);
      const images = []; visitConversationImages(record.blocks, (image) => images.push(image));
      const attachments = []; visitAttachments(record.blocks, (attachment) => attachments.push(attachment));
      const contents = [];
      const extraTargets = [];
      if (images.length || attachments.length) {
        for (const block of record.blocks) contents.push({ type: "block", text: blockText(block, imagePlaceholder), ast: block });
        for (const image of images) extraTargets.push([`index:${image.imageKey}`, { messageId: record.id, role: record.role,
          text: record.text, anchorText: record.anchorText, title: image.alt || imagePlaceholder, blockType: "image", imageKey: image.imageKey,
          imageOrdinal: Number(image.imageKey.split(":").at(-1)) }]);
        for (const attachment of attachments) extraTargets.push([`index:${attachment.attachmentKey}`, { messageId: record.id, role: record.role,
          text: record.text, anchorText: record.anchorText, title: attachment.name, blockType: "attachment", attachmentKey: attachment.attachmentKey,
          attachmentOrdinal: Number(attachment.attachmentKey.split(":").at(-1)) }]);
      } else contents.push({ type: "block", text: record.text, ast: { type: "paragraph", children: [{ type: "text", value: record.text }] } });
      const imageUrls = [...new Set(images.map((image) => image.src).filter((src) => /^(?:https:\/\/|blob:https:\/\/|data:image\/(?:png|apng|jpe?g|gif|webp|avif|bmp|x-icon)(?:;|,))/i.test(src)))];
      const item = { key: rootKey, markerKey: rootKey, groupKey: rootKey, type: "user", title: title || "[Attachment]", preview: title, isExpanded: true,
        imageUrls, thumbnailSrc: imageUrls[0] || "", imageCount: images.length, attachments,
        ...(record.branch ? { branch: record.branch } : {}),
        isImageOnly: images.length > 0 && !attachments.length && !record.blocks.map((block) => blockText(block, "", true)).join("").trim() };
      const fragment = { role: "user", title, contents, extraTargets, item };
      byConfig.set(configKey, fragment);
      return fragment;
    }
    const anchorOrdinals = new Map();
    const blockEntries = [];
    record.blocks.forEach((block, ordinal) => {
      const text = blockText(block, imagePlaceholder);
      const candidates = [];
      if (block.type === "heading" && levels.includes(block.level)) candidates.push({ title: text, level: block.level });
      if (strong && block.type === "paragraph" && block.children?.[0]?.type === "strong") candidates.push({ title: inlineText(block.children[0].children), level: 2 });
      if (block.type === "table") candidates.push({ title: block.headers.map((cell) => inlineText(cell, imagePlaceholder)).join(" | ").slice(0, 160), level: 3 });
      visitAttachments([block], (attachment) => candidates.push({ title: attachment.name, level: 3, attachment }));
      if (block.type === "list") for (const item of block.items || []) {
        if ((item.children || []).some((child) => ["list", "table", "codeBlock", "quote"].includes(child.type))) continue;
        const bold = item.inline?.[0];
        if (bold?.type === "strong") {
          const title = inlineText(bold.children).replace(/\s+/g, " ").trim();
          if (strong && title && title.length <= 80) candidates.push({ title, level: 2 });
          continue;
        }
        if (!(block.ordered ? ordered : listTitles)) continue;
        const value = inlineText(item.inline).replace(/\s+/g, " ").trim();
        if (!value || value.length > 180) continue;
        const separated = value.match(/^([^:：]{2,80})[:：]\s*\S/);
        const title = separated ? separated[1].trim() : value.length <= 48 && !/[。！？.!?；;，,]\s*\S/.test(value) ? value : "";
        if (title) candidates.push({ title, level: 3 });
      }
      visitConversationImages([block], (image) => candidates.push({ title: image.alt || imagePlaceholder, level: 3, image }));
      const resolvedCandidates = candidates.map((candidate, index) => {
        const key = candidate.image ? `index:${candidate.image.imageKey}` : candidate.attachment ? `index:${candidate.attachment.attachmentKey}` : `${rootKey}:${ordinal}:${index}`;
        const blockType = candidate.image ? "image" : candidate.attachment ? "attachment" : block.type;
        const occurrence = JSON.stringify([blockType, normalizeAnchorText(candidate.title)]);
        const anchorOrdinal = anchorOrdinals.get(occurrence) || 0;
        anchorOrdinals.set(occurrence, anchorOrdinal + 1);
        const target = { messageId: record.id, role: record.role, text: record.text, anchorText: record.anchorText, title: candidate.title,
          blockType, blockOrdinal: ordinal, ordinal: anchorOrdinal, imageKey: candidate.image?.imageKey,
          ...(candidate.image ? { imageOrdinal: Number(candidate.image.imageKey.split(":").at(-1)) } : {}),
          attachmentKey: candidate.attachment?.attachmentKey,
          ...(candidate.attachment ? { attachmentOrdinal: Number(candidate.attachment.attachmentKey.split(":").at(-1)) } : {}),
          tableCells: block.type === "table" ? block.headers.map((cell) => inlineText(cell, "")) : undefined };
        return { key, candidate, target, isHeading: !candidate.image && !candidate.attachment && block.type === "heading" };
      });
      blockEntries.push({ block, text, candidates: resolvedCandidates });
    });
    const fragment = { role: "assistant", hasContent: Boolean(record.text.trim() || record.blocks.length), blockEntries };
    byConfig.set(configKey, fragment);
    return fragment;
  }

  function getOutline(config = {}) {
    const items = [];
    const chapters = [];
    const targets = new Map();
    const chapterByKey = new Map();
    const replyGroups = new Set();
    let userKey = "";
    const levels = config.enabledLevelsByPlatform?.[platform] || [1, 2, 3];
    const strong = config.enabledStrongByPlatform?.[platform] !== false;
    const listTitles = config.enabledUnorderedListByPlatform?.[platform] !== false;
    const ordered = Boolean(config.enabledOrderedListByPlatform?.[platform]);
    const options = { configKey: JSON.stringify([levels, strong, listTitles, ordered]), levels, strong, listTitles, ordered };
    // Explicit source relationships may refer to a user outside the incoming
    // mounted window, so roots are addressable before processing answer blocks.
    for (const id of order) {
      const record = records.get(id);
      if (record.role !== "user") continue;
      const rootKey = `index:${id}`;
      const fragment = outlineFragmentFor(record, options);
      chapterByKey.set(rootKey, { markerKey: rootKey, sourceKey: rootKey, parentKey: "",
        title: fragment.title, synthetic: true, contents: [] });
    }
    const userItemByKey = new Map();
    for (const id of order) {
      const record = records.get(id);
      const rootKey = `index:${id}`;
      const fragment = outlineFragmentFor(record, options);
      const rootTitle = record.role === "user" ? fragment.title : "";
      const ownerKey = typeof record.replyTo === "string" ? record.replyTo ? `index:${record.replyTo}` : "" : userKey;
      const parent = chapterByKey.get(ownerKey);
      const groupKey = parent ? ownerKey : "";
      const root = record.role === "user" ? chapterByKey.get(rootKey)
        : { markerKey: rootKey, sourceKey: rootKey, parentKey: groupKey, title: rootTitle, synthetic: true, contents: [] };
      targets.set(rootKey, { messageId: id, role: record.role, text: record.text, anchorText: record.anchorText, title: rootTitle });
      if (record.role === "user") {
        userKey = rootKey; root.parentKey = "";
        root.synthetic = true;
        for (const [targetKey, targetValue] of fragment.extraTargets) targets.set(targetKey, targetValue);
        root.contents.unshift(...fragment.contents);
        const userItem = { ...fragment.item };
        items.push(userItem);
        userItemByKey.set(rootKey, userItem);
        chapters.push(root);
        continue;
      }
      if (fragment.hasContent) replyGroups.add(groupKey);
      const ownerUserItem = groupKey ? userItemByKey.get(groupKey) : null;
      let pendingAssistantBranch = record.branch || "";
      if (pendingAssistantBranch && ownerUserItem && !ownerUserItem.branch) {
        ownerUserItem.branch = pendingAssistantBranch;
        ownerUserItem.branchTargetKey = rootKey;
        pendingAssistantBranch = "";
      }
      // Like DOM chapters, an answer belongs to its user's chapter, so preamble
      // and code-only answers need no untitled "Full text" wrapper. Only an
      // answer without a user message keeps its own synthetic root.
      if (!parent) chapters.push(root);
      const base = parent || root;
      let current = base;
      const stack = [];
      for (const entry of fragment.blockEntries) {
        let representedByTitle = false;
        for (const { key, candidate, target, isHeading } of entry.candidates) {
          targets.set(key, target);
          const aiItem = { key, markerKey: key, groupKey, type: "ai", ...candidate, preview: candidate.title,
            ...(pendingAssistantBranch ? { branch: pendingAssistantBranch, branchTargetKey: rootKey } : {}) };
          pendingAssistantBranch = "";
          items.push(aiItem);
          if (!isHeading) continue;
          while (stack.length && stack.at(-1).level >= candidate.level) stack.pop();
          const parentNode = stack.at(-1)?.node || base;
          const node = { markerKey: key, sourceKey: key, parentKey: parentNode.markerKey, title: candidate.title, contents: [] };
          parentNode.contents.push({ type: "child", key });
          chapters.push(node); stack.push({ level: candidate.level, node }); current = node;
          representedByTitle = true;
        }
        if (!representedByTitle) current.contents.push({ type: "block", text: entry.text, ast: entry.block });
      }
    }
    const recognizedGroups = new Set(items.filter((item) => item.type === "ai").map((item) => item.groupKey));
    const recognitionHintGroups = [...replyGroups].filter((key) => !recognizedGroups.has(key));
    return { items, chapters, targets, recognitionHintGroups };
  }

  async function search(query, { signal, offset = 0, limit = 100, role = "all", maxSnippetsPerMessage = 8 } = {}) {
    const needle = normalizeIndexedText(query);
    const items = [];
    let total = 0;
    let totalOccurrences = 0;
    let budgetStart = performance.now();
    for (const id of order) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const record = records.get(id);
      if ((role === "user" || role === "assistant") && record.role !== role) continue;
      if (needle && matchesSearch(needle, record.searchText)) {
        let count = 0; let cursor = 0;
        while ((cursor = record.searchText.indexOf(needle, cursor)) >= 0) { count++; cursor += needle.length; }
        const occurrences = Math.max(1, count);
        totalOccurrences += occurrences;
        if (total >= offset && items.length < limit) {
          const snippetCount = Math.min(occurrences, maxSnippetsPerMessage);
          const snippets = Array.from({ length: snippetCount }, (_, occIndex) => indexedSnippet(record.text, needle, occIndex));
          items.push({ key: `index:${id}`, markerKey: `index:${id}`, type: "result", role: record.role,
            title: record.text.slice(0, 80), parts: snippets[0], snippets, count: occurrences });
        }
        total++;
      }
      if (performance.now() - budgetStart > 8) { await yieldTask(); budgetStart = performance.now(); }
    }
    return { items, total, totalOccurrences, hasMore: offset + items.length < total, revision };
  }

  return {
    upsertMessages, getOutline, search, status,
    messageIds: () => [...order],
    messageChapter(id, title = "") {
      const record = records.get(id);
      return record ? { markerKey: `index:${id}`, sourceKey: `index:${id}`, parentKey: "", title: title || record.text.slice(0, 80),
        contents: record.blocks.map((block) => ({ type: "block", text: blockText(block, imagePlaceholder), ast: block })) } : null;
    },
    exportConversation(scope, { messageIds } = {}) {
      if (phase !== "complete" || order.some((id) => !records.get(id)?.fingerprint)) return null;
      const allowed = messageIds ? new Set(messageIds) : null;
      const ids = allowed ? order.filter((id) => allowed.has(id)) : order;
      return { title, scope: allowed ? "selection" : (scope === "loaded" || coverage !== "complete" ? "loaded" : "complete"), messages: ids.map((id) => {
        const { role, branch, markdown, text, blocks } = records.get(id);
        return { role, markdown, text, blocks, ...(branch ? { branch } : {}) };
      }) };
    },
    image(imageKey) {
      const messageId = typeof imageKey === "string" ? imageKey.slice(0, imageKey.lastIndexOf(":image:")) : "";
      let found = null;
      const record = records.get(messageId);
      if (record) visitConversationImages(record.blocks, (image) => { if (image.imageKey === imageKey) found = image; });
      return found;
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    fail(reason) { error = reason; phase = records.size ? "partial" : "error"; notify(); },
    setTitle(value) { if (value && title !== value) { title = value; notify(); } },
    dispose() { records.clear(); order = []; observedNext.clear(); listeners.clear(); }
  };
}
