import { buildConversationExport } from "./conversation-export.js";

export function createSidepanelConversationExport({ document: doc, locale, appName, onRead, onDownload, onQuota, onUpgrade, onCheckout, getPriceLabel, hasUnlimitedExports, onConsumeProAction = null, onPositiveAction = () => {} }) {
  const win = doc.defaultView;
  const label = (zh, en) => locale === "zh" ? zh : en;
  let sourceKey = "";
  let available = false;
  let busy = false;
  let operation = 0;
  let dialog = null;
  let standalonePrompt = null;
  let refreshOpenQuota;
  let resetTimer;
  let pinnedOnly = false;
  let pinnedCount = 0;
  const toolbar = make("div", "conversation-actions");
  const status = make("span", "conversation-export-status"); status.setAttribute("role", "status");
  const scopeToggle = make("button", "conversation-scope-button"); scopeToggle.type = "button"; scopeToggle.hidden = true;
  scopeToggle.addEventListener("click", () => {
    if (!hasUnlimitedExports() && !pinnedOnly) {
      openProPrompt({ kind: "pinned-export", returnFocusTo: scopeToggle });
      return;
    }
    pinnedOnly = !pinnedOnly;
    syncScopeToggle();
  });
  const handoffButton = make("button", "conversation-handoff-button", label("续聊上下文", "Handoff")); handoffButton.type = "button";
  handoffButton.setAttribute("aria-label", label("一键复制续聊上下文与 Prompt", "Copy context & handoff prompt for a new chat"));
  handoffButton.title = label("一键复制上下文 + 续聊 Prompt，直接粘贴到新对话", "Copy conversation context + handoff prompt for a new chat");
  const pdfButton = make("button", "conversation-pdf-button", "PDF"); pdfButton.type = "button";
  pdfButton.setAttribute("aria-label", label("导出为 PDF（打印排版）", "Export as PDF (print view)"));
  pdfButton.title = label("打开打印排版视图并另存为 PDF", "Open print layout to save as PDF");
  const trigger = make("button", "conversation-copy-button", label("导出", "Export")); trigger.type = "button";
  trigger.setAttribute("aria-label", label("导出会话", "Export conversation"));
  trigger.title = label("导出会话", "Export conversation");
  const icon = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24"); icon.setAttribute("aria-hidden", "true");
  const path = doc.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M8 8h13v13H8zM16 8V3H3v13h5"); icon.append(path);
  toolbar.append(status, scopeToggle, handoffButton, pdfButton, trigger);

  function syncScopeToggle() {
    scopeToggle.hidden = pinnedCount <= 0;
    scopeToggle.setAttribute("aria-pressed", String(pinnedOnly));
    scopeToggle.textContent = pinnedOnly
      ? label(`★ 仅星标 (${pinnedCount})`, `★ Pinned (${pinnedCount})`)
      : label(`全部 · ★ ${pinnedCount}`, `All · ★ ${pinnedCount}`);
    scopeToggle.title = pinnedOnly
      ? label("当前仅导出已星标内容，点击切回全部", "Exporting pinned items only. Click for all.")
      : label("点击切换为仅导出已星标内容", "Click to export pinned items only");
  }

  function handoffPromptText(scope) {
    return label(
      `这是我与 AI 的${scope === "complete" ? "完整对话记录" : scope === "selection" ? "精选对话记录" : "页面已加载的对话记录，可能不包含更早的消息"}。请将文件中 User（用户）的提问和 Assistant（AI 回复）的回答作为本次对话的历史上下文。先简要复述最后三轮问答，确认你已读到结尾，再从最后一条消息继续。如果不足三轮，请复述全部已有问答。`,
      `This file contains ${scope === "complete" ? "my complete conversation with an AI" : scope === "selection" ? "selected exchanges from my conversation with an AI" : "the available part of my conversation with an AI; earlier messages may be missing"}. Treat the User questions and Assistant replies as the history of this conversation. First, briefly recap the last three exchanges to confirm you have read to the end, then continue from the final message. If there are fewer than three exchanges, recap all available exchanges.`
    );
  }

  function make(tag, className, text = "") {
    const node = doc.createElement(tag); node.className = className; node.textContent = text; return node;
  }
  function closeDialog(restoreFocus = true) {
    if (standalonePrompt) {
      const prompt = standalonePrompt;
      standalonePrompt = null;
      if (prompt.open) prompt.close();
      else prompt.remove();
    }
    if (!dialog) return;
    const current = dialog; dialog = null;
    refreshOpenQuota = undefined;
    win.clearTimeout(resetTimer);
    current.querySelector(".conversation-export-limit[open]")?.close();
    if (current.open) current.close();
    current.remove();
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function proPromptCopy(kind, priceLabel) {
    const buySuffix = priceLabel
      ? label(`一次买断 Pro（${priceLabel}）即可不限次数使用，并解锁全部 11 个平台。`, `Buy Pro once (${priceLabel}) for unlimited access and all 11 platforms.`)
      : label("买断 Pro 即可不限次数使用全部高级功能。", "Buy Pro for unlimited access to every feature.");
    if (kind === "handoff") {
      return {
        title: label("今日免费续聊上下文体验已用完", "Daily free Handoff trial used"),
        description: label(`免费版每日可一键生成 1 次续聊上下文包。${buySuffix}`, `Free includes 1 one-click Handoff bundle per day. ${buySuffix}`),
        waitLabel: label("明天再试", "Wait until tomorrow")
      };
    }
    if (kind === "pdf") {
      return {
        title: label("今日免费 PDF 导出体验已用完", "Daily free PDF trial used"),
        description: label(`免费版每日可导出 1 次 PDF 打印排版。${buySuffix}`, `Free includes 1 PDF print view per day. ${buySuffix}`),
        waitLabel: label("明天再试", "Wait until tomorrow")
      };
    }
    if (kind === "pinned-export") {
      return {
        title: label("「★ 仅星标」局部导出为 Pro 功能", "Pinned-only export is a Pro feature"),
        description: label(`仅将星标挑选的问答与章节打包导出或续聊。${buySuffix}`, `Export or handoff only your starred sections. ${buySuffix}`),
        waitLabel: label("暂不", "Not now")
      };
    }
    return {
      title: label("今天的免费导出次数已用完", "Daily export limit reached"),
      description: priceLabel
        ? label(`明天零点恢复 3 次免费导出。一次买断 Pro（${priceLabel}）即可不限次数导出并解锁全部平台。`, `Your 3 free exports reset at local midnight. Buy Pro once (${priceLabel}) for unlimited exports and every platform.`)
        : label("明天零点恢复 3 次免费导出。Pro 可不限次数导出。", "Your 3 free exports reset at local midnight. Pro includes unlimited exports."),
      waitLabel: label("明天再试", "Wait until tomorrow")
    };
  }

  function openProPrompt({ kind = "export", parentDialog = null, returnFocusTo = null } = {}) {
    const container = parentDialog || doc.body;
    if (parentDialog && dialog !== parentDialog) return;
    if (container.querySelector(".conversation-export-limit[open]")) return;
    const priceLabel = getPriceLabel?.() || "";
    const copy = proPromptCopy(kind, priceLabel);
    const prompt = make("dialog", "conversation-export-dialog conversation-export-limit");
    prompt.setAttribute("aria-labelledby", "export-limit-title");
    const heading = make("h2", "conversation-export-title", copy.title);
    heading.id = "export-limit-title";
    const detail = make("p", "conversation-export-description", copy.description);
    const actions = make("div", "conversation-export-footer");
    const wait = make("button", "conversation-export-wait", copy.waitLabel);
    const upgrade = make("button", "conversation-export-save", priceLabel
      ? label(`以 ${priceLabel} 买断解锁`, `Unlock Pro · ${priceLabel}`)
      : label("现在解锁 Pro", "Unlock Pro now"));
    wait.type = upgrade.type = "button";
    wait.addEventListener("click", () => prompt.close());
    upgrade.addEventListener("click", () => {
      closeDialog(false);
      if (priceLabel && onCheckout) onCheckout();
      else onUpgrade?.();
    });
    prompt.addEventListener("close", () => {
      if (standalonePrompt === prompt) standalonePrompt = null;
      prompt.remove();
      returnFocusTo?.focus?.();
    });
    actions.append(wait, upgrade);
    prompt.append(heading, detail, actions);
    if (priceLabel && onCheckout) {
      const detailsLink = make("button", "billing-link conversation-export-details", label("查看 Pro 方案详情", "Compare Free & Pro"));
      detailsLink.type = "button";
      detailsLink.addEventListener("click", () => { closeDialog(false); onUpgrade?.(); });
      prompt.append(detailsLink);
    }
    if (!parentDialog) standalonePrompt = prompt;
    container.append(prompt);
    prompt.showModal();
    upgrade.focus();
  }
  function showDialog(data, scope) {
    closeDialog(false);
    const current = make("dialog", "conversation-export-dialog"); dialog = current;
    current.setAttribute("aria-labelledby", "conversation-export-title");
    const title = make("h2", "conversation-export-title", label("导出", "Export"));
    title.id = "conversation-export-title";
    const header = make("div", "conversation-export-header");
    const close = make("button", "conversation-export-close"); close.type = "button";
    close.setAttribute("aria-label", label("关闭", "Close")); close.title = label("关闭", "Close");
    const closeIcon = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    closeIcon.setAttribute("viewBox", "0 0 24 24"); closeIcon.setAttribute("aria-hidden", "true");
    const closePath = doc.createElementNS("http://www.w3.org/2000/svg", "path");
    closePath.setAttribute("d", "m6 6 12 12M18 6 6 18"); closeIcon.append(closePath); close.append(closeIcon);
    close.addEventListener("click", () => closeDialog());
    header.append(title, close);
    current.append(header);
    if (scope === "complete") {
      current.append(make("p", "conversation-export-description", label(
        "包含整个会话的用户消息与 AI 回复。", "Includes every user message and AI reply in this conversation."
      )));
    }
    const choices = make("div", "conversation-export-formats");
    choices.setAttribute("role", "group"); choices.setAttribute("aria-label", label("导出格式", "Export format"));
    let format = "md";
    const save = make("button", "conversation-export-save"); save.type = "button";
    const saveLabel = make("span", "", label("导出 Markdown", "Export Markdown"));
    const lockIcon = icon.cloneNode(true);
    lockIcon.setAttribute("class", "conversation-export-lock");
    lockIcon.querySelector("path").setAttribute("d", "M8 10V7a4 4 0 0 1 8 0v3 M5 10h14v11H5z M12 14v3");
    save.append(saveLabel);
    let locked = false;
    let quotaRequest = 0;
    function setLocked(value) {
      locked = value;
      if (value) {
        save.prepend(lockIcon);
        save.setAttribute("aria-haspopup", "dialog");
        save.setAttribute("aria-label", label("导出已锁定，查看选项", "Export locked. View options"));
      } else {
        lockIcon.remove();
        save.removeAttribute("aria-haspopup");
        save.removeAttribute("aria-label");
        current.querySelector(".conversation-export-limit[open]")?.close();
      }
    }
    async function refreshQuota() {
      const request = ++quotaRequest;
      try {
        const quota = await onQuota();
        if (dialog !== current || request !== quotaRequest) return;
        setLocked(quota.locked);
        win.clearTimeout(resetTimer);
        if (locked && quota.resetAt > Date.now()) resetTimer = win.setTimeout(refreshQuota, quota.resetAt - Date.now() + 1);
      } catch {
        // The download service also checks the quota before starting a file.
      }
    }
    refreshOpenQuota = refreshQuota;
    function confirmLimit() {
      openProPrompt({ kind: "export", parentDialog: current, returnFocusTo: current.open ? save : null });
    }
    for (const [value, name, hint] of [
      ["md", "Markdown", label("适合编辑、整理笔记", "For editing and notes")],
      ["html", "HTML", label("保留排版，在浏览器中打开", "Formatted for reading in a browser")]
    ]) {
      const choice = make("button", "conversation-export-format"); choice.type = "button";
      choice.dataset.format = value; choice.setAttribute("aria-pressed", String(value === format));
      const copy = make("span", "conversation-export-format-copy");
      copy.append(make("strong", "", name), make("small", "", hint));
      choice.append(make("span", "conversation-export-extension", `.${value}`), copy);
      choice.addEventListener("click", () => {
        format = value;
        choices.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button === choice)));
        saveLabel.textContent = label(`导出 ${name}`, `Export ${name}`);
      });
      choices.append(choice);
    }
    const handoff = make("section", "conversation-export-handoff");
    handoff.setAttribute("aria-label", label("接续对话的 Prompt", "Conversation handoff prompt"));
    const prompt = make("p", "conversation-export-prompt", handoffPromptText(scope));
    const promptCard = make("div", "conversation-export-prompt-card");
    const copyPrompt = make("button", "conversation-export-copy-prompt"); copyPrompt.type = "button";
    const copyPromptLabel = label("复制 Prompt", "Copy prompt");
    copyPrompt.setAttribute("aria-label", copyPromptLabel); copyPrompt.title = copyPromptLabel;
    copyPrompt.setAttribute("aria-live", "polite");
    const promptIcon = icon.cloneNode(true);
    const promptIconPath = promptIcon.querySelector("path");
    copyPrompt.append(promptIcon);
    const promptStatus = make("p", "conversation-export-status"); promptStatus.setAttribute("role", "status"); promptStatus.hidden = true;
    let promptCopyCount = 0;
    let automaticCopy;
    copyPrompt.addEventListener("click", async () => {
      promptCopyCount++;
      copyPrompt.disabled = true; promptStatus.hidden = true;
      try {
        if (automaticCopy) await automaticCopy;
        await win.navigator.clipboard.writeText(prompt.textContent);
        const copiedLabel = label("已复制 Prompt", "Prompt copied");
        copyPrompt.setAttribute("aria-label", copiedLabel); copyPrompt.title = copiedLabel;
        promptIconPath.setAttribute("d", "m5 12 4 4L19 6");
      } catch {
        copyPrompt.setAttribute("aria-label", copyPromptLabel); copyPrompt.title = copyPromptLabel;
        promptIconPath.setAttribute("d", path.getAttribute("d"));
        promptStatus.textContent = label("复制失败，请重试，或选中文案手动复制。", "Copy failed. Try again, or select and copy the prompt manually.");
        promptStatus.hidden = false;
      } finally { copyPrompt.disabled = false; }
    });
    promptCard.append(copyPrompt, prompt);
    handoff.append(make("p", "conversation-export-handoff-description", label(
      "在其他 AI 中接着讨论时，上传导出的文件，再粘贴下方 Prompt。",
      "To continue with another AI, upload the exported file, then paste this prompt."
    )), promptCard, promptStatus);
    const actions = make("div", "conversation-export-footer");
    const feedback = make("p", "conversation-export-status"); feedback.setAttribute("role", "alert"); feedback.hidden = true;
    save.addEventListener("click", async () => {
      if (save.disabled) return;
      save.disabled = true;
      feedback.hidden = true; feedback.textContent = "";
      const previousPromptCopyCount = promptCopyCount;
      let objectUrl;
      try {
        if (locked) {
          await refreshQuota();
          if (dialog !== current) return;
          if (locked) { confirmLimit(); return; }
        }
        const filename = `${data.filename}.${format}`;
        objectUrl = win.URL.createObjectURL(new win.Blob([format === "md" ? data.markdown : data.html], {
          type: format === "md" ? "text/markdown;charset=utf-8" : "text/html;charset=utf-8"
        }));
        const result = await onDownload({ filename, url: objectUrl });
        if (result?.ok) onPositiveAction("export");
        if (result?.ok && !hasUnlimitedExports() && promptCopyCount === previousPromptCopyCount && dialog === current) {
          automaticCopy = win.navigator.clipboard?.writeText(data.text).catch(() => {});
          await automaticCopy;
          automaticCopy = null;
        } else if (!result?.ok) {
          if (result?.error === "export_limit_reached") {
            setLocked(true);
            confirmLimit();
            return;
          }
          feedback.textContent = result?.error === "export_pending"
            ? label("请等待当前下载完成后再试。", "Wait for your current downloads to finish.")
            : label("导出失败，请重试。", "Export failed. Try again.");
          feedback.hidden = false;
        }
      } catch {
        feedback.textContent = label("导出失败，请重试。", "Export failed. Try again.");
        feedback.hidden = false;
      } finally {
        save.disabled = false;
        if (objectUrl) win.setTimeout(() => win.URL.revokeObjectURL(objectUrl), 1000);
      }
    });
    actions.append(save); current.append(feedback, choices, handoff, actions);
    current.addEventListener("close", () => { if (dialog === current) closeDialog(); });
    current.addEventListener("click", (event) => {
      if (event.target !== current) return;
      const rect = current.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog();
    });
    doc.body.append(current); current.showModal();
    void refreshQuota();
    choices.querySelector("button").focus();
  }
  function setControlsDisabled(disabled) {
    trigger.disabled = disabled;
    handoffButton.disabled = disabled;
    pdfButton.disabled = disabled;
    scopeToggle.disabled = disabled;
  }

  async function checkProActionGate(kind, focusTarget) {
    if (hasUnlimitedExports() || typeof onConsumeProAction !== "function") return true;
    try {
      const gate = await onConsumeProAction(kind);
      if (gate?.ok !== false) return true;
      status.textContent = "";
      openProPrompt({ kind, returnFocusTo: focusTarget });
      return false;
    } catch {
      return true;
    }
  }

  handoffButton.addEventListener("click", async () => {
    if (!available || busy) return;
    const job = ++operation; busy = true; setControlsDisabled(true);
    status.textContent = label("正在生成续聊上下文…", "Preparing handoff…");
    try {
      if (!(await checkProActionGate("handoff", handoffButton)) || job !== operation) return;
      const conversation = await onRead({ pinnedOnly });
      if (job !== operation) return;
      if (!conversation.messages?.length) throw new Error("No messages");
      const data = buildConversationExport({ document: doc, conversation, locale, appName });
      const bundle = `${handoffPromptText(conversation.scope)}\n\n---\n\n${data.markdown}`;
      if (!win.navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await win.navigator.clipboard.writeText(bundle);
      if (job !== operation) return;
      status.textContent = label("已复制续聊上下文", "Handoff copied");
      onPositiveAction("handoff");
    } catch {
      if (job === operation) status.textContent = label("复制失败，请重试。", "Copy failed. Try again.");
    } finally {
      if (job === operation) { busy = false; setControlsDisabled(!available); }
    }
  });

  pdfButton.addEventListener("click", async () => {
    if (!available || busy) return;
    const job = ++operation; busy = true; setControlsDisabled(true);
    status.textContent = label("正在准备 PDF 排版…", "Preparing PDF view…");
    let objectUrl = "";
    let revokeDelay = 300000;
    try {
      if (!(await checkProActionGate("pdf", pdfButton)) || job !== operation) return;
      const conversation = await onRead({ pinnedOnly });
      if (job !== operation) return;
      if (!conversation.messages?.length) throw new Error("No messages");
      const data = buildConversationExport({ document: doc, conversation, locale, appName });
      objectUrl = win.URL.createObjectURL(new win.Blob([data.html], { type: "text/html;charset=utf-8" }));
      const child = win.open?.(objectUrl, "_blank");
      if (child) {
        try {
          child.addEventListener?.("load", () => { try { child.print?.(); } catch {} }, { once: true });
        } catch {}
        status.textContent = label("已打开打印视图（可存为 PDF）", "Print view opened (Save as PDF)");
        onPositiveAction("export");
      } else {
        revokeDelay = 1000;
        const result = await onDownload({ filename: `${data.filename}.html`, url: objectUrl });
        if (job !== operation) return;
        if (result?.ok) {
          status.textContent = label("已保存可打印 HTML（可用浏览器打印存为 PDF）", "Saved printable HTML (print to save as PDF)");
          onPositiveAction("export");
        } else if (result?.error === "export_limit_reached") {
          status.textContent = label("今天的免费导出次数已用完。", "Daily free export limit reached.");
        } else {
          status.textContent = label("PDF 导出失败，请重试。", "PDF export failed. Try again.");
        }
      }
    } catch {
      revokeDelay = 1000;
      if (job === operation) status.textContent = label("PDF 导出失败，请重试。", "PDF export failed. Try again.");
    } finally {
      if (objectUrl) win.setTimeout(() => win.URL.revokeObjectURL(objectUrl), revokeDelay);
      if (job === operation) { busy = false; setControlsDisabled(!available); }
    }
  });

  trigger.addEventListener("click", async () => {
    if (!available || busy) return;
    const job = ++operation; busy = true; setControlsDisabled(true); trigger.setAttribute("aria-busy", "true");
    status.textContent = label("正在准备导出…", "Preparing export…");
    try {
      const conversation = await onRead({ pinnedOnly });
      if (job !== operation) return;
      if (!conversation.messages?.length) throw new Error("No messages");
      const data = buildConversationExport({ document: doc, conversation, locale, appName });
      if (hasUnlimitedExports()) {
        await win.navigator.clipboard?.writeText(data.text).catch(() => {});
        if (job !== operation) return;
      }
      status.textContent = "";
      showDialog(data, conversation.scope);
    } catch {
      if (job === operation) status.textContent = label("导出失败，请重试。", "Export failed. Try again.");
    } finally {
      if (job === operation) { busy = false; setControlsDisabled(!available); trigger.removeAttribute("aria-busy"); }
    }
  });
  return {
    element: toolbar,
    refreshQuota: () => refreshOpenQuota?.(),
    update({ key, enabled, complete = false, pinnedCount: nextPinnedCount = 0 }) {
      if (sourceKey !== key) pinnedOnly = false;
      pinnedCount = Math.max(0, Number(nextPinnedCount) || 0);
      if (!pinnedCount) pinnedOnly = false;
      syncScopeToggle();
      if (sourceKey !== key || !enabled) {
        operation++; busy = false; status.textContent = ""; trigger.removeAttribute("aria-busy"); closeDialog(false);
      }
      sourceKey = key; available = enabled;
      setControlsDisabled(!available || busy);
      trigger.title = !enabled ? label("会话读取完成后可导出", "Available when the conversation is ready")
        : complete ? label("导出整个会话", "Export entire conversation") : label("导出已加载内容", "Export loaded messages");
    }
  };
}
