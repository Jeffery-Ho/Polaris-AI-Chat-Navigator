import { createPageNavigation } from "./sidepanel-navigation.js";
import { SUPPORTED_PLATFORMS } from "./supported-platforms.js";
import { createPlatformPicker } from "./sidepanel-platform-picker.js";

export function createSidepanelBilling({ document, chrome, locale, onChange = () => {}, onOpenPage = page => document.body.append(page), onClosePage = () => {}, onPlatformEnabled = () => {} }) {
  const win = document.defaultView;
  const text = (zh, en) => locale === "zh" ? zh : en;
  let view = null;
  let dialog = null;
  let settingsPanel = null;
  let settingsEntry = null;
  let screen = "upgrade";
  let busy = false;
  let error = "";
  let licenseValue = "";
  let emailValue = "";
  let selection = [];
  let pollTimer = null;
  let pollCount = 0;
  let generation = 0;
  let returnFocus = null;
  let confirmation = null;
  let renderedScreen = "";
  let selectedPlan = "pro";
  let targetPlatform = null;
  let replacedPlatform = "";
  let fullList = null;

  function el(tag, className = "", content = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = content;
    return node;
  }
  function iconSvg(pathData, className = "") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    if (className) svg.setAttribute("class", className);
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", pathData);
    svg.append(path);
    return svg;
  }
  function button(label, action, secondary = false) {
    const node = el("button", secondary ? "secondary-button billing-action" : "settings-diagnostic-primary billing-action", label);
    node.type = "button";
    node.disabled = busy;
    node.addEventListener("click", action);
    return node;
  }
  function link(label, action) {
    const node = button(label, action, true);
    node.className = "billing-link";
    return node;
  }
  function copyInput() {
    const license = dialog?.querySelector("[name=license]");
    const email = dialog?.querySelector("[name=email]");
    if (license) licenseValue = license.value;
    if (email) emailValue = email.value;
  }
  function stopPolling() {
    generation++;
    win.clearTimeout(pollTimer);
    pollTimer = null;
  }
  function close() {
    copyInput(); licenseValue = ""; stopPolling();
    const previous = dialog;
    dialog = null;
    confirmation?.close(); confirmation?.remove(); confirmation = null;
    previous?.remove();
    if (previous) onClosePage();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
  function note(content, isError = false) {
    const node = el("p", `billing-note${isError ? " is-error" : ""}`, content);
    node.setAttribute("role", isError ? "alert" : "status");
    return node;
  }
  function tierLabel() {
    return view?.tier === "pro" ? "Polaris Pro" : view?.tier === "free" ? "Polaris Free" : text("许可状态暂不可用", "License status unavailable");
  }
  function setView(next) {
    if (!next) return;
    const changed = JSON.stringify(view) !== JSON.stringify(next);
    view = next;
    if (settingsPanel?.isConnected) mountSettings(settingsPanel);
    if (settingsEntry?.isConnected) mountSettingsEntry(settingsEntry);
    if (changed && dialog) renderDialog();
    if (changed) onChange(view);
  }
  async function request(action, fields = {}) {
    const result = await chrome.runtime.sendMessage({ type: "POLARIS_BILLING", action, ...fields });
    if (!result?.ok) {
      const failure = new Error(["price_changed", "activation_limit_reached", "invalid_license", "rate_limited"].includes(result?.error) ? result.error : "billing_unavailable");
      failure.activations = Array.isArray(result?.activations) ? result.activations : [];
      throw failure;
    }
    setView(result.view);
    return result;
  }
  async function perform(task, after) {
    if (busy) return;
    copyInput(); busy = true; error = ""; fullList = null; renderDialog();
    try {
      await task();
      if (after) after();
    } catch (failure) {
      if (failure?.message === "activation_limit_reached") fullList = failure.activations;
      else error = failureText(failure);
    } finally {
      busy = false;
      if (settingsPanel?.isConnected) mountSettings(settingsPanel);
      renderDialog();
    }
  }
  function failureText(failure) {
    return failure?.message === "price_changed" ? text("价格已更新，请确认当前金额后重新选择购买。", "The price has changed. Review the current amount before purchasing.")
      : failure?.message === "invalid_license" ? text("许可证无效，请检查后重试。", "This license is invalid. Check it and retry.")
      : failure?.message === "rate_limited" ? text("请求过于频繁，请稍后重试。", "Too many requests. Please retry later.")
      : text("暂时无法连接许可服务。请检查网络后重试。", "Could not reach the license service. Check your connection and retry.");
  }
  function browserName(item) {
    return `${item.browser || "Chromium"} · ${item.os || text("未知系统", "Unknown OS")}`;
  }
  function since(value) {
    const minutes = Math.round((Date.now() + (view?.clockOffset || 0) - value) / 60000);
    const format = new Intl.RelativeTimeFormat(locale === "zh" ? "zh-CN" : "en-US", { numeric: "auto" });
    if (minutes < 60) return format.format(-Math.max(minutes, 0), "minute");
    if (minutes < 1440) return format.format(-Math.round(minutes / 60), "hour");
    return format.format(-Math.round(minutes / 1440), "day");
  }
  // The browsers holding this license's slots. Profile names are not readable by
  // extensions, so the activation date tells two profiles of one browser apart.
  function deviceList(items, context) {
    const list = el("ul", "billing-devices");
    for (const item of items) {
      const row = el("li", "billing-device");
      const copy = el("div", "billing-device-copy");
      const name = el("strong", "billing-device-name", browserName(item));
      if (item.current) name.append(el("span", "billing-device-tag", text("本浏览器", "This browser")));
      const date = item.activatedAt ? new Date(item.activatedAt).toLocaleDateString(locale === "zh" ? "zh-CN" : "en-US", { month: "short", day: "numeric" }) : "";
      const used = item.current ? text("正在使用", "In use now") : item.lastSeenAt ? text(`${since(item.lastSeenAt)}使用`, `Used ${since(item.lastSeenAt)}`) : "";
      copy.append(name, el("span", "billing-device-meta", [date && text(`激活于 ${date}`, `Activated ${date}`), used].filter(Boolean).join(" · ")));
      const action = button(text("停用", "Deactivate"), () => confirmDeactivation(item, context), true);
      action.className = "billing-device-action";
      action.setAttribute("aria-label", text(`停用 ${browserName(item)}`, `Deactivate ${browserName(item)}`));
      row.append(copy, action); list.append(row);
    }
    return list;
  }
  function fullPicker(context) {
    const wrap = el("div", "billing-full");
    wrap.append(note(text("3 个浏览器名额已用完。选择一个停用，即可激活本浏览器。", "All 3 browsers are in use. Deactivate one to activate this browser."), true), deviceList(fullList, context));
    return wrap;
  }
  function change(next) {
    if (next !== "processing") stopPolling();
    copyInput(); screen = next; error = ""; fullList = null;
    if (next === "platforms") selection = targetPlatform
      ? [targetPlatform.key, ...(view?.platforms || view?.suggestedPlatforms || []).filter(key => key !== targetPlatform.key)].slice(0, 2)
      : [...(view?.platforms?.length ? view.platforms : view?.suggestedPlatforms || [])];
    if (next === "replace-platform") replacedPlatform = "";
    renderDialog(true);
  }
  async function poll() {
    if (!dialog || document.hidden || pollCount >= 8 || busy) return;
    const expected = generation;
    pollCount++;
    busy = true;
    try {
      await request("purchase-status");
      if (expected !== generation || !dialog) return;
      if (view?.tier === "pro") { screen = "success"; stopPolling(); }
      else if (["failed", "canceled"].includes(view?.purchaseStatus)) { screen = "upgrade"; stopPolling(); }
      else if (pollCount < 8) pollTimer = win.setTimeout(() => { void poll(); }, 2000 + pollCount * 500);
    } catch (failure) {
      if (failure?.message === "activation_limit_reached") { fullList = failure.activations; stopPolling(); }
      else error = text("暂未收到确认。请稍后重试，无需再次购买。", "Confirmation is not available yet. Retry later; no need to purchase again.");
    }
    finally {
      busy = false;
      if (settingsPanel?.isConnected) mountSettings(settingsPanel);
      renderDialog();
    }
  }
  function startPolling() {
    stopPolling(); pollCount = 0;
    change("processing"); void poll();
  }

  function formatPrice(price = view?.price) {
    return price ? `${price.currency === "cny" ? "¥" : "$"}${(price.amount / 100).toFixed(price.currency === "cny" ? 0 : 2)}` : "";
  }

  function buy() {
    if (view?.tier === "pro") { close(); return; }
    if (view?.hasPurchase && view.purchaseStatus === "paid") { startPolling(); return; }
    if (!view?.price && !view?.hasPurchase) { void perform(() => request("refresh")); return; }
    void perform(() => request("checkout", { quote: view?.price }));
  }

  function startCheckout() {
    if (view?.tier === "pro") { open("upgrade"); return; }
    open("upgrade");
    if (view?.hasPurchase && view.purchaseStatus === "paid") { startPolling(); return; }
    if (!view?.price && !view?.hasPurchase) return;
    void perform(() => request("checkout", { quote: view?.price }));
  }

  async function checkoutInline() {
    if (view?.tier === "pro") return { ok: true, pro: true };
    if (view?.hasPurchase && view.purchaseStatus === "paid") {
      open("processing");
      startPolling();
      return { ok: true, polling: true };
    }
    if (!view?.price && !view?.hasPurchase) {
      open("upgrade");
      return { ok: false, openedUpgrade: true };
    }
    await request("checkout", { quote: view?.price });
    return { ok: true };
  }

  function goBack() {
    if (busy) return;
    if (["upgrade", "success", "platforms", "platform-access"].includes(screen)) close();
    else change(screen === "replace-platform" ? "platform-access" : "upgrade");
  }

  function renderDialog(focus = false) {
    if (!dialog) return;
    copyInput();
    const focused = document.activeElement;
    const focusKey = dialog.contains(focused) ? focused.dataset.billingFocus : null;
    const inputSelection = focused?.tagName === "INPUT" && focused.type === "text" ? [focused.selectionStart, focused.selectionEnd] : null;
    const priorScroll = win.scrollY;
    const header = el("header", "window-header billing-header");
    const nav = createPageNavigation(document, {
      title: ["platforms", "platform-access", "replace-platform"].includes(screen) ? text("平台", "Platforms") : "Polaris Pro", backLabel: text("返回上一页", "Back to previous page"),
      wordmark: !["platforms", "platform-access", "replace-platform"].includes(screen),
      onBack: goBack
    });
    const dismiss = nav.querySelector("button");
    dismiss.disabled = busy;
    header.append(nav);
    const body = el("div", "billing-body");
    const heading = el("h1", "billing-title"); heading.id = "billing-title";
    const lead = el("p", "billing-copy");
    body.append(heading, lead);
    const back = () => change("upgrade");

    const pending = view?.hasPurchase && !["failed", "canceled"].includes(view.purchaseStatus);
    const formattedPrice = formatPrice(view?.price);
    if (screen === "upgrade") {
      if (view?.tier === "pro") {
        heading.textContent = text("你的 Polaris Pro", "Your Polaris Pro");
        heading.classList.add("billing-visually-hidden");
        lead.remove();
      } else {
        heading.textContent = text("免费开始，一次解锁 Pro。", "Start free. Unlock Pro once.");
        lead.textContent = text("Free 免费开始，Pro 一次买断永久使用，无自动续费。", "Start with Free, or buy Pro once for lifetime access with no renewals.");
        body.append(el("h2", "billing-plans-title", text("选择适合你的方案", "Choose your plan")));
        const plans = el("div", "billing-plans");
        const free = el("section", "billing-plan billing-plan-free");
        free.append(
          el("h2", "billing-plan-name", "Free"),
          el("p", "billing-plan-description", text("日常使用，覆盖你最常用的平台。", "Everyday reading on your go-to platforms.")),
          el("strong", "billing-price", view?.price?.currency === "cny" || (!view?.price && locale === "zh") ? "¥0" : "$0"),
          el("p", "billing-plan-term", text("免费使用", "Free to use"))
        );
        const freeFeatures = el("ul", "billing-features");
        for (const line of [
          text("可同时在 2 个平台使用", "Use 2 platforms at a time"),
          text("目录与大纲：快速跳转已加载消息，每对话最多星标 3 处", "TOC & Outline: jump within loaded messages, up to 3 pins per chat"),
          text("每日体验：1 次长对话模式、3 次 Markdown / HTML 导出、1 次续聊或 PDF", "Daily trials: 1 long-chat session, 3 Markdown/HTML exports, 1 Handoff or PDF"),
          text("任意浏览器可用，无需许可证", "Works in any browser, no license needed"),
          text("对话只留在本机，不会上传", "Conversations stay on your device, never uploaded")
        ]) freeFeatures.append(el("li", "", line));
        free.append(el("p", "billing-plan-assurance", text("无需绑卡，到期不会自动扣款。", "No card needed. No automatic charge.")), button(text("继续免费使用", "Continue for free"), () => view?.needsPlatformChoice ? change("platforms") : close(), true));
        const pro = el("section", "billing-plan billing-plan-pro");
        pro.append(el("div", "billing-plan-banner", text("解锁完整体验", "Unlock the full experience")));
        pro.append(el("h2", "billing-plan-name", "Pro"), el("p", "billing-plan-description", text("为长对话设计，覆盖全部平台。", "For very long chats, on every platform.")));
        if (!pending) {
          if (view?.price) {
            const price = el("div", "billing-price-row");
            price.append(el("strong", "billing-price", formattedPrice));
            pro.append(price, el("p", "billing-plan-term", text("一次买断 · 永久使用", "One-time payment · Lifetime access")));
          } else pro.append(el("p", "billing-price-unavailable", text("一次买断：中国大陆 ¥42，其他地区 US$7.99。请重试以获取当前网络地区的报价。", "Lifetime access: ¥42 in mainland China, US$7.99 elsewhere. Retry to get the price for your network region.")));
        }
        const features = el("ul", "billing-features");
        for (const line of [
          text("全部已支持平台", "Every supported platform"),
          text("无限长对话模式与全文检索：目录保留更早消息，适合超长聊天", "Unlimited long-chat mode & full-history search: keep earlier messages in the TOC"),
          text("无限重点星标，支持「★ 仅星标」局部导出与续聊", "Unlimited pins, plus Pinned-only export and handoff"),
          text("不限次数导出 Markdown / HTML、PDF 与一键续聊上下文", "Unlimited Markdown / HTML, PDF, and one-click Handoff exports"),
          text("对话只留在本机，不会上传", "Conversations stay on your device, never uploaded"),
          text("最多 3 个浏览器", "Up to 3 browsers")
        ]) features.append(el("li", "", line));
        features.lastChild.append(el("span", "billing-feature-note", text("同一浏览器的每个 Profile 单独计算", "Each browser profile counts separately")));
        pro.append(el("p", "billing-plan-assurance", text("通过 Stripe 安全支付 · 一次买断，无自动续费。", "Secure checkout by Stripe · One-time purchase, no renewals.")));
        if (pending) {
          pro.append(note(view.purchaseStatus === "paid" ? text("付款已确认，等待激活。无需再次购买。", "Payment confirmed. Activation pending; no need to purchase again.") : text("可以继续打开原付款页；若已付款，请查看进度。", "Reopen your existing checkout, or check progress if you’ve already paid.")));
          pro.append(button(view.purchaseStatus === "paid" ? text("重试激活", "Retry activation") : text("继续付款", "Continue to checkout"), buy));
          if (view.purchaseStatus !== "paid") pro.append(link(text("我已付款，查看进度", "I’ve paid — check progress"), startPolling));
        } else if (view?.price) pro.append(button(text(`以 ${formattedPrice} 买断`, `Get lifetime access · ${formattedPrice}`), buy));
        else pro.append(button(text("重试连接", "Retry connection"), () => perform(() => request("refresh"))));
        free.append(el("p", "billing-includes", text("Free 包含", "Included with Free")), freeFeatures);
        pro.append(el("p", "billing-includes", text("Pro 解锁", "Unlocked with Pro")), features);
        const proContent = el("div", "billing-plan-content");
        proContent.append(...[...pro.children].filter(node => !node.classList.contains("billing-plan-banner")));
        pro.append(proContent);
        const selector = el("fieldset", "billing-plan-selector");
        const legend = el("legend", "billing-selector-legend", text("选择套餐", "Select a plan"));
        selector.append(legend);
        const syncPlan = () => {
          selector.dataset.selectedPlan = selectedPlan;
          free.hidden = selectedPlan !== "free";
          pro.hidden = selectedPlan !== "pro";
        };
        for (const [value, label] of [["free", "Free"], ["pro", "Pro"]]) {
          const option = el("label", "billing-plan-option");
          const input = el("input");
          input.type = "radio"; input.name = "billing-plan"; input.value = value;
          input.checked = selectedPlan === value;
          input.addEventListener("change", () => {
            if (input.checked) { selectedPlan = value; syncPlan(); }
          });
          option.append(input, el("span", "", label)); selector.append(option);
        }
        body.append(selector);
        syncPlan();
        plans.append(pro, free); body.append(plans);
        const versus = el("section", "billing-versus");
        versus.append(el("h2", "billing-section-title", text("为什么选择 Polaris？", "Why Polaris?")));
        const versusCards = el("div", "billing-versus-cards");
        const makeVersusCard = (kind, titleText, items, pathData) => {
          const card = el("article", `billing-versus-card is-${kind}`);
          card.append(el("h3", "billing-versus-title", titleText));
          const list = el("ul", "billing-versus-list");
          for (const itemText of items) {
            const row = el("li", "billing-versus-item");
            row.append(iconSvg(pathData, "billing-versus-mark"), el("span", "", itemText));
            list.append(row);
          }
          card.append(list);
          return card;
        };
        const otherCard = makeVersusCard("other", text("其他 GPT 插件", "Other GPT plugins"), [
          text("按月订阅，长期成本高", "Monthly fees add up"),
          text("仅限单个 AI 平台", "Single-platform only"),
          text("仅能跳标题，长对话易卡顿", "Basic jumps, fragile on long chats"),
          text("侵入页面排版，遮挡内容", "Cluttered overlays on the chat")
        ], "M6 6l12 12M18 6 6 18");
        const polarisCard = makeVersusCard("polaris", "Polaris Pro", [
          text("一次买断永久用，无续费", "One-time buy, zero renewals"),
          text("原生支持 11 个主流 AI 平台", "Works across 11 AI platforms"),
          text("长对话模式 + 大纲 + 无限导出", "Long-chat mode, outline & exports"),
          text("原生侧栏，对话纯本地不上传", "Native sidepanel, 100% local data")
        ], "M5 12.5 9.5 17 19 7.5");
        versusCards.append(otherCard, polarisCard);
        versus.append(versusCards);
        body.append(versus);
        const comparison = el("table", "billing-comparison");
        comparison.append(el("caption", "billing-section-title", text("功能对比", "Compare features")));
        const rows = [
          [text("功能", "Feature"), "Free", "Pro"],
          [text("同时启用的平台", "Active platforms"), text("任意 2 个", "Any 2"), text("全部", "All")],
          [text("目录跳转", "Table of contents"), text("仅已加载", "Loaded only"), text("含更早消息", "Earlier too")],
          [text("长对话模式与全文检索", "Long conversation mode & full search"), text("每天 1 次体验", "1 trial per day"), text("不限次数", "Unlimited")],
          [text("重点星标", "Pinned highlights"), text("每对话 3 个", "3 per chat"), text("不限数量", "Unlimited")],
          [text("大纲导出 Markdown / HTML", "Outline export to Markdown / HTML"), text("每天 3 次", "3 per day"), text("不限次数", "Unlimited")],
          [text("续聊上下文与 PDF 导出", "Handoff & PDF export"), text("共用每天 1 次", "1 shared per day"), text("不限次数", "Unlimited")],
          [text("仅导出星标内容", "Pinned-only export"), text("不包含", "Not included"), text("包含", "Included")],
          [text("对话只留在本机，不会上传", "Conversations stay on your device"), text("包含", "Included"), text("包含", "Included")],
          [text("激活的浏览器", "Activated browsers"), text("无需激活", "No activation"), text("最多 3 个", "Up to 3")]
        ];
        const tableHead = el("thead"); const tableBody = el("tbody");
        rows.forEach((row, rowIndex) => {
          const tr = el("tr");
          row.forEach((value, column) => { const cell = el(rowIndex === 0 || column === 0 ? "th" : "td", "", value); if (cell.tagName === "TH") cell.scope = rowIndex === 0 ? "col" : "row"; tr.append(cell); });
          (rowIndex === 0 ? tableHead : tableBody).append(tr);
        });
        comparison.append(tableHead, tableBody); body.append(comparison);
        if (view?.tier === "free") body.append(link(text("更换免费平台", "Change free platforms"), () => change("platforms")));
      }
      const links = el("div", "billing-license-links");
      const isPro = view?.tier === "pro";
      if (!isPro) links.append(link(text("已有许可证？", "Already have a license?"), () => change("redeem")));
      links.append(link(text("找回许可证", "Recover your license"), () => change("recover")));
      body.append(links);
      const faq = el("section", "billing-faq"); faq.append(el("h2", "billing-section-title", text("常见问题", "Common questions")));
      for (const [question, answer] of [
        [text("买断是否需要续费？", "Does lifetime access renew?"), text("一次购买，永久有效，无需续费。价格按当前网络地区自动确定。", "One purchase, lifetime access, no renewals. Pricing follows your current network region.")],
        [text("许可证可以在几个浏览器使用？", "How many browsers can I activate?"), text("最多同时激活 3 个，可与朋友分享。同一浏览器的每个 Profile 单独计算，例如 Dia 的 Work 和 Default 算 2 个。名额用完后，可以选择停用其中一个，再激活新的浏览器。", "Up to 3 at a time, and you can share with friends. Each browser profile counts separately, so Dia’s Work and Default count as 2. When all 3 are in use, deactivate one to activate a new browser.")],
        [text("长对话模式能做什么？", "What does long conversation mode do?"), text("聊了上百条，也能通过目录和大纲浏览已加载的内容。它只处理 Polaris 可访问的对话内容，不会增加 ChatGPT 的上下文窗口。", "Browse loaded content in chats with hundreds of messages through the table of contents and outline. It works with content available to Polaris and does not extend ChatGPT’s context window.")],
        [text("Polaris 会上传我的对话内容吗？", "Does Polaris upload my chat content?"), text("不会。Polaris 只读取你当前打开页面上的回答，并在浏览器本地生成导航；对话内容不会发送给开发者或任何第三方服务器。Pro 许可证校验只使用随机的安装标识，不涉及对话内容。", "No. Polaris reads the answers on the page you have open and builds its navigation locally in your browser. Conversation content is not sent to the developer or to third-party servers. Pro license checks use a random installation identifier, not your chats.")]
      ]) { const item = el("details"); item.append(el("summary", "", question), el("p", "billing-copy", answer)); faq.append(item); }
      body.append(faq);
      const closing = el("section", "billing-closing");
      const star = el("img", "billing-closing-star");
      star.src = chrome.runtime.getURL("icons/pro-entry-star.svg"); star.alt = ""; star.width = 96; star.height = 86;
      closing.append(star, el("h2", "billing-closing-title", view?.tier === "pro" ? text("继续探索，尽在 Polaris。", "Keep exploring with Polaris.") : text("让长对话，更好读。", "Make more of every conversation.")),
        el("p", "billing-closing-copy", text("解锁全部支持的平台与长对话模式，一次购买，长期使用。", "Unlock every supported platform and long conversation mode. Buy once, use it for good.")));
      const label = view?.tier === "pro" ? text("返回 Polaris", "Return to Polaris")
        : pending ? view.purchaseStatus === "paid" ? text("重试激活", "Retry activation") : text("继续付款", "Continue to checkout")
        : view?.price ? text(`立即购买 · ${formattedPrice}`, `Buy now · ${formattedPrice}`) : text("重试连接", "Retry connection");
      const purchase = button(label, buy); purchase.classList.add("billing-closing-buy");
      closing.append(purchase, el("p", "billing-closing-fine", view?.tier === "pro" ? text("已激活 · 最多 3 个浏览器", "Active · Up to 3 browsers") : pending ? text("已有订单，无需重复购买。", "Your purchase is in progress. No need to buy again.") : text("一次买断 · 无自动续费", "Lifetime access · No recurring charges")));
      if (view?.tier === "pro") {
        closing.append(link(text("停用本浏览器", "Deactivate this browser"), () => confirmDeactivation()));
        heading.after(closing);
      } else {
        closing.append(link(text("也可以继续免费使用", "Or continue for free"), () => view?.needsPlatformChoice ? change("platforms") : close()));
        body.append(closing);
      }
    } else if (screen === "checkout" || screen === "processing") {
      const activating = view?.purchaseStatus === "paid";
      heading.textContent = screen === "checkout" ? text("在 Stripe 完成付款", "Complete payment with Stripe") : activating ? text("正在激活 Polaris Pro", "Activating Polaris Pro") : text("正在确认付款", "Confirming your payment");
      lead.textContent = text("付款页已在新标签页打开。确认付款与启用本浏览器可能需要一点时间。", "Checkout opens in a new tab. Payment confirmation and browser activation may take a moment.");
      if (fullList) {
        heading.textContent = text("付款已确认，浏览器名额已满", "Payment confirmed. All 3 browsers are in use");
        lead.textContent = text("无需再次购买。", "No need to purchase again.");
        body.append(fullPicker("claim"), button(text("先返回 Polaris", "Return to Polaris"), close, true));
      } else {
      body.append(note(text("关闭付款页不会被视为付款失败。你可以先继续使用 Polaris，之后在设置中查看进度。", "Closing checkout does not mean payment failed. Keep using Polaris and check progress in Settings later.")));
      if (pollCount >= 8) body.append(note(text("确认时间比预期长。稍后重试即可，无需再次购买。", "Confirmation is taking longer than expected. Retry later; do not purchase again.")));
      body.append(button(busy ? text("正在检查…", "Checking…") : activating ? text("重试激活", "Retry activation") : text("我已返回，查看进度", "I’m back — check progress"), startPolling));
      body.append(button(text("先返回 Polaris", "Return to Polaris"), close, true));
      body.append(link(text("通过购买邮箱找回", "Recover by checkout email"), () => { stopPolling(); change("recover"); }));
      }
    } else if (screen === "success") {
      const star = el("img", "billing-success-star");
      star.src = chrome.runtime.getURL("icons/pro-entry-star.svg"); star.alt = ""; star.width = 72; star.height = 64;
      body.prepend(star);
      heading.textContent = text("Polaris Pro 已激活", "Welcome to Polaris Pro");
      lead.textContent = text("全部平台与长对话模式已解锁。", "Every platform and long conversation mode, unlocked.");
      body.append(button(text("开始使用", "Start exploring"), close));
      body.append(el("p", "billing-closing-fine", text("一次买断 · 最多 3 个浏览器", "Lifetime access · Up to 3 browsers")));
    } else if (screen === "redeem" || screen === "recover") {
      const redeeming = screen === "redeem";
      heading.textContent = redeeming ? text("兑换许可证", "Redeem your license") : text("找回许可证", "Recover your license");
      lead.textContent = redeeming ? text("输入购买邮件中的许可证，即可激活本浏览器。", "Enter the license from your purchase email to activate this browser.") : text("输入付款时使用的邮箱，无需创建 Polaris 账户。", "Enter the email used at checkout. No Polaris account needed.");
      const form = el("form", "billing-form");
      const label = el("label", "billing-form-label", redeeming ? text("许可证", "License key") : text("购买邮箱", "Checkout email"));
      const input = el("input", "billing-input"); input.type = redeeming ? "text" : "email"; input.name = redeeming ? "license" : "email"; input.id = `billing-${input.name}`;
      input.required = true; input.maxLength = redeeming ? 256 : 320; input.autocomplete = redeeming ? "off" : "email"; input.spellcheck = false;
      if (error) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", "billing-error"); }
      input.value = redeeming ? licenseValue : emailValue; input.placeholder = redeeming ? "POL-…" : "you@example.com"; input.disabled = busy;
      label.htmlFor = input.id;
      const submit = button(busy ? text("正在处理…", "Working…") : redeeming ? text("激活本浏览器", "Activate this browser") : text("发送找回邮件", "Send recovery email"), () => {}); submit.type = "submit";
      form.append(label, input);
      // A full license continues from the browser list below, not by resubmitting.
      if (!(redeeming && fullList)) form.append(submit);
      form.addEventListener("submit", event => {
        event.preventDefault();
        void perform(() => request(redeeming ? "redeem" : "recover", redeeming ? { licenseKey: input.value } : { email: input.value }), () => {
          if (redeeming) { licenseValue = ""; const input = dialog?.querySelector("[name=license]"); if (input) input.value = ""; screen = "success"; }
          else screen = "recovery-sent";
        });
      });
      body.append(form);
      if (redeeming && fullList) body.append(fullPicker("redeem"));
      if (redeeming) body.append(link(text("找不到许可证？", "Lost your license?"), () => change("recover")));
      body.append(link(text("返回", "Back"), back));
    } else if (screen === "recovery-sent") {
      heading.textContent = text("请查看你的邮箱", "Check your inbox");
      lead.textContent = text("如果此邮箱有符合条件的购买记录，你将收到找回说明。请同时检查垃圾邮件。", "If an eligible purchase exists for this email, recovery instructions will be sent. Please also check spam.");
      body.append(button(text("返回兑换", "Back to redemption"), () => change("redeem")));
    } else if (screen === "platform-access" && targetPlatform) {
      const icon = el("img", "billing-platform-target"); icon.src = chrome.runtime.getURL(targetPlatform.favicon); icon.alt = "";
      heading.before(icon);
      heading.textContent = text(`${targetPlatform.label} 未在你的免费平台中`, `${targetPlatform.label} isn't one of your free platforms`);
      lead.textContent = text("Free 可同时使用两个平台。一次买断 Pro 即可解锁全部平台与长对话模式，也可免费替换当前平台。", "Free includes two platforms at a time. Buy Pro once to unlock every platform and long conversation mode, or replace a free platform.");
      const names = (view?.platforms || []).map(key => SUPPORTED_PLATFORMS.find(platform => platform.key === key)?.label).filter(Boolean).join(", ");
      if (names) body.append(el("p", "billing-copy", text(`当前免费平台：${names}`, `Current free platforms: ${names}`)));
      const directBuyLabel = pending
        ? (view.purchaseStatus === "paid" ? text("重试激活 Pro", "Retry Pro activation") : text("继续付款 · 解锁全部平台", "Continue checkout · Unlock all"))
        : formattedPrice
          ? text(`以 ${formattedPrice} 买断 · 解锁全部平台`, `Buy Pro (${formattedPrice}) · All platforms`)
          : text("Get Pro · 使用全部平台", "Get Pro · Use every platform");
      body.append(
        button(directBuyLabel, () => (pending || formattedPrice ? startCheckout() : back())),
        button(text(`更换免费平台，启用 ${targetPlatform.label}`, `Change free platforms to enable ${targetPlatform.label}`), () => change(view?.platforms?.length === 2 ? "replace-platform" : "platforms"), true),
        link(text("查看 Pro 方案详情", "Compare Free & Pro"), back)
      );
      body.append(el("p", "billing-copy", text("一次买断，无自动续费；更换免费平台也不会删除已保存的本地数据。", "One-time purchase with no renewals. Switching free platforms keeps your saved local data.")));
    } else if (screen === "replace-platform" && targetPlatform) {
      heading.textContent = text(`用 ${targetPlatform.label} 替换哪个平台？`, `Which platform should ${targetPlatform.label} replace?`);
      lead.textContent = text("被替换的平台将停止使用 Polaris，已有本地数据会保留。", "Polaris will stop working on the replaced platform. Your saved local data stays.");
      const list = el("div", "billing-platform-replacements");
      const save = button(text(`替换并启用 ${targetPlatform.label}`, `Replace and enable ${targetPlatform.label}`), () => {
        const platforms = view.platforms.map(key => key === replacedPlatform ? targetPlatform.key : key);
        void perform(() => request("platforms", { platforms }), () => { const platform = targetPlatform; close(); onPlatformEnabled(platform); });
      });
      save.disabled = busy || !replacedPlatform;
      for (const key of view?.platforms || []) {
        const platform = SUPPORTED_PLATFORMS.find(item => item.key === key);
        if (!platform) continue;
        const label = el("label", "billing-platform-replacement");
        const radio = el("input"); radio.type = "radio"; radio.name = "replace-platform"; radio.value = key; radio.checked = replacedPlatform === key; radio.disabled = busy;
        radio.addEventListener("change", () => { replacedPlatform = key; save.disabled = busy; });
        const icon = el("img"); icon.src = chrome.runtime.getURL(platform.favicon); icon.alt = "";
        label.append(radio, icon, el("span", "", platform.label)); list.append(label);
      }
      body.append(list, save, link(text("取消", "Cancel"), close));
    } else if (screen === "platforms") {
      heading.textContent = text("挑选常用的两个平台", "Choose your two go-to platforms");
      lead.textContent = text("Free 可同时使用两个平台，之后可从顶部平台图标随时更换。已有本地数据会保留。", "Free includes two platforms at a time. Change them anytime from the top platform icon. Your saved local data stays.");
      const picker = createPlatformPicker({ document, chrome, locale, selection, onChange(next) { selection = next; save.disabled = busy || next.length !== 2; } });
      picker.setBusy(busy);
      const choiceHeading = el("div", "platform-choice-heading");
      heading.before(choiceHeading);
      choiceHeading.append(heading, picker.count);
      body.append(picker.element);
      const save = button(text("使用这两个平台", "Use these two platforms"), () => perform(() => request("platforms", { platforms: selection }), () => { const platform = targetPlatform; close(); if (platform && selection.includes(platform.key)) onPlatformEnabled(platform); }));
      save.disabled = busy || selection.length !== 2;
      body.append(save, link(text("取消", "Cancel"), close), link(text("Get Pro · 使用全部平台", "Get Pro · Use every platform"), back));
    }
    if (error) { const message = note(error, true); message.id = "billing-error"; const form = body.querySelector("form"); if (form) form.querySelector("input").after(message); else body.append(message); }
    const screenChanged = renderedScreen !== screen;
    renderedScreen = screen;
    dialog.dataset.screen = screen;
    [...body.querySelectorAll("button, input, summary"), dismiss].forEach((node, index) => { node.dataset.billingFocus = String(index); });
    const openQuestions = [...dialog.querySelectorAll("details")].map(node => node.open);
    dialog.replaceChildren(header, body);
    if (screen === "success" && screenChanged) celebrate(body.querySelector(".billing-success-star"));
    if (!screenChanged) dialog.querySelectorAll("details").forEach((node, index) => { node.open = !!openQuestions[index]; });
    if (focus || screenChanged) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); win.scrollTo?.({ top: 0, behavior: "auto" }); }
    else if (focusKey) {
      const target = dialog.querySelector(`[data-billing-focus="${focusKey}"]`);
      target?.focus({ preventScroll: true });
      if (inputSelection && target?.type === "text") target.setSelectionRange(...inputSelection);
      win.scrollTo?.({ top: priorScroll, behavior: "auto" });
    }
  }

  function celebrate(origin) {
    document.querySelector(".billing-confetti")?.remove();
    if (win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const rect = origin?.getBoundingClientRect?.();
    const x = rect?.width ? rect.left + rect.width / 2 : win.innerWidth / 2;
    const y = rect?.height ? rect.top + rect.height / 2 : win.innerHeight * .25;
    const layer = el("div", "billing-confetti");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = `--ox:${x}px;--oy:${y}px`;
    const colors = ["#c4623f", "#e8a33d", "#4f8f6f", "#4a78c2", "#b5579a", "#f2d16b"];
    const shapes = ["is-ribbon", "is-ball", "is-strip", "is-star", "is-ball", "is-ribbon", "is-strip"];
    for (let index = 0; index < 70; index++) {
      const angle = (-200 + Math.random() * 220) * Math.PI / 180;
      const distance = 90 + Math.random() * 190;
      const piece = el("i", shapes[index % shapes.length]);
      piece.style.cssText = `--bx:${Math.cos(angle) * distance}px;--by:${Math.sin(angle) * distance}px;--fall:${140 + Math.random() * 220}px;--r:${(Math.random() - .5) * 1080}deg;--d:${Math.random() * 120}ms;--t:${1800 + Math.random() * 1200}ms;--w:${3 + Math.random() * 3}px;--c:${colors[index % colors.length]}`;
      layer.append(piece);
    }
    document.body.append(layer);
    win.setTimeout(() => layer.remove(), 3400);
  }

  // Without a target, this browser deactivates itself. With one, another browser of the
  // license is removed: from settings, or to free a slot while activating ("redeem"/"claim").
  function confirmDeactivation(target = null, context = "settings") {
    if (confirmation) return;
    const self = !target || target.current;
    const source = document.activeElement;
    confirmation = el("dialog", "billing-dialog");
    const modal = confirmation;
    modal.setAttribute("aria-labelledby", "billing-deactivate-title");
    const body = el("div", "billing-body");
    const title = el("h2", "billing-title", self ? text("停用本浏览器？", "Deactivate this browser?") : text(`停用 ${browserName(target)}？`, `Deactivate ${browserName(target)}?`)); title.id = "billing-deactivate-title";
    const dismiss = () => { modal.close(); modal.remove(); confirmation = null; if (source?.isConnected) source.focus({ preventScroll: true }); };
    body.append(title, el("p", "billing-copy", self
      ? text("将释放 1 个名额，其他浏览器不受影响。之后可以使用许可证重新激活。", "This frees 1 slot. Other browsers stay active. Reactivate anytime with your license.")
      : text("该浏览器将退出 Pro，下次联网时生效。之后可以使用许可证重新激活。", "That browser leaves Pro the next time it goes online. It can be reactivated with the license.")));
    const activating = !self && context !== "settings";
    const deactivate = button(activating ? text("停用并激活本浏览器", "Deactivate and activate this browser") : text("确认停用", "Deactivate"), async () => {
      deactivate.disabled = true;
      try {
        if (self) { await request("deactivate"); dismiss(); if (dialog) change("upgrade"); return; }
        if (!activating) { await request("deactivate", { activationId: target.id }); dismiss(); return; }
        copyInput();
        await request("release", { activationId: target.id, ...(context === "redeem" ? { licenseKey: licenseValue } : {}) });
        dismiss();
        if (context === "redeem") void perform(() => request("redeem", { licenseKey: licenseValue }), () => { licenseValue = ""; screen = "success"; });
        else startPolling();
      } catch {
        deactivate.disabled = false; body.querySelector("[role=alert]")?.remove();
        body.append(note(text("停用失败，请检查网络后重试。", "Could not deactivate. Check your connection and retry."), true));
      }
    }, !activating);
    body.append(deactivate, button(self ? text("保留激活", "Keep this browser active") : text("取消", "Cancel"), dismiss, activating));
    modal.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
    modal.append(body); document.body.append(modal); modal.showModal();
  }

  function open(next = "upgrade", { platform } = {}) {
    if (next === "deactivate") { confirmDeactivation(); return; }
    targetPlatform = SUPPORTED_PLATFORMS.find(item => item.key === platform) || null;
    if (!dialog) {
      returnFocus = document.activeElement;
      dialog = el("main", "billing-page");
      dialog.setAttribute("aria-labelledby", "billing-title");
      renderedScreen = "";
      onOpenPage(dialog);
    }
    change(next);
  }

  function mountSettings(panel) {
    settingsPanel = panel;
    const section = el("section", "settings-section billing-settings");
    section.append(el("h2", "settings-section-title", tierLabel()));
    if (view?.tier === "pro") section.append(el("p", "billing-copy", text("买断许可 · 最多 3 个浏览器 · 无自动续费", "Lifetime license · Up to 3 browsers · No recurring charges")));
    if (view?.remoteDeactivated) section.append(note(text("本浏览器已在另一个浏览器中停用，Pro 已退出。可以使用许可证重新激活。", "This browser was deactivated from another browser and left Pro. Reactivate anytime with your license.")));
    if (view?.unavailable) section.append(note(text("许可服务暂时无法连接。请稍后重试。", "The license service is unavailable. Please retry later.")));
    if (view?.tier === "pro" && view.activations?.length) section.append(el("h3", "billing-devices-title", text("已激活的浏览器", "Active browsers")), deviceList(view.activations, "settings"));
    else if (view?.tier === "pro") section.append(button(text("停用本浏览器", "Deactivate this browser"), () => open("deactivate"), true));
    else section.append(button(text("升级 Polaris Pro", "Upgrade to Polaris Pro"), () => open("upgrade")));
    if (view?.hasPurchase) section.append(button(text("查看购买进度", "Check purchase progress"), () => { open("processing"); startPolling(); }, true));
    section.append(link(text("已有许可证？", "Already have a license?"), () => open("redeem")));
    if (view?.tier === "free") {
      const names = (view.platforms || []).map(key => SUPPORTED_PLATFORMS.find(platform => platform.key === key)?.label).filter(Boolean).join(", ");
      section.append(el("p", "billing-copy", text(`免费平台：${names || "尚未选择"}`, `Free platforms: ${names || "Not selected"}`)));
      section.append(link(text("更换免费平台", "Change free platforms"), () => open("platforms")));
    }
    panel.replaceChildren(section);
  }

  function mountSettingsEntry(entry) {
    settingsEntry = entry;
    if (!entry.firstChild) {
      entry.setAttribute("aria-label", "Polaris Pro");
      const status = el("p", "settings-pro-status", text("完整功能试用中", "Full-access trial"));
      const frame = el("div", "settings-pro-frame");
      const surface = el("div", "settings-pro-surface");
      const header = el("div", "settings-pro-header");
      const star = el("span", "settings-pro-star");
      star.setAttribute("aria-hidden", "true");
      const image = el("img");
      image.src = chrome.runtime.getURL("icons/pro-entry-star.svg");
      image.alt = "";
      image.width = 96; image.height = 86;
      star.append(image);
      const copy = el("div", "settings-pro-copy");
      copy.append(el("h2", "settings-pro-title", "Get Pro"),
        el("p", "settings-pro-subtitle"));
      header.append(star, copy);
      const action = button("", () => open());
      action.className = "settings-pro-cta";
      action.dataset.settingsFocus = "upgrade";
      action.dataset.settingsDestination = "license";
      surface.append(header, action); frame.append(surface); entry.append(status, frame);
    }
    entry.querySelector(".settings-pro-status").hidden = true;
    entry.querySelector(".settings-pro-title").textContent = view?.tier === "pro" ? "Polaris Pro" : "Get Pro";
    entry.querySelector(".settings-pro-subtitle").textContent = view?.tier === "pro"
      ? text("已激活 · 最多 3 个浏览器", "Active · Up to 3 browsers")
      : text("解锁全部平台、无限长对话模式与全文检索、无限星标，以及不限次数续聊与 PDF/Markdown 导出。", "Unlock every supported platform, unlimited long-chat mode & full search, unlimited pins, and unlimited Handoff, PDF & Markdown exports.");
    entry.querySelector(".settings-pro-cta").textContent = view?.tier === "pro" ? text("查看会员信息", "View membership")
      : text("了解 Pro", "Explore Pro");
  }

  const ready = request("get").catch(() => {});
  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "POLARIS_BILLING_UPDATED") setView(message.view);
  });
  const refresh = () => {
    if (document.hidden) { stopPolling(); return; }
    void request("get").then(() => {
      if (!busy && dialog && ["checkout", "processing"].includes(screen) && view?.hasPurchase) startPolling();
    }).catch(() => {});
  };
  document.addEventListener("visibilitychange", refresh);
  win.addEventListener("focus", refresh);
  const refreshTimer = win.setInterval(refresh, 60000);
  win.addEventListener("pagehide", () => { stopPolling(); win.clearInterval(refreshTimer); }, { once: true });
  return {
    ready, open, close, startCheckout, checkoutInline, formatPrice, mountSettings, mountSettingsEntry,
    selectPlatforms: platforms => request("platforms", { platforms }),
    isOpen: () => !!dialog,
    back: goBack,
    getView: () => view,
    async afterOnboarding() { await ready; if (view?.available && view.tier !== "pro") open(view.needsPlatformChoice ? "platforms" : "upgrade"); },
    async initialPrompt() { await ready; if (view?.needsPlatformChoice && !document.querySelector("dialog[open]")) open("platforms"); },
    rememberPlatform(platform) { void request("remember-platform", { platform }).catch(() => {}); }
  };
}
