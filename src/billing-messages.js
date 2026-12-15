import { BILLING_ERRORS } from "./billing-service.js";

export function createBillingMessageHandler({ chrome, service, conversationDownloads, longChatQuota }) {
  const extensionUrl = new URL(chrome.runtime.getURL(""));
  function trustedPage(sender) {
    try {
      const url = new URL(sender.url);
      return sender?.id === chrome.runtime.id && url.protocol === extensionUrl.protocol && url.host === extensionUrl.host;
    } catch { return false; }
  }
  function allowedContentSender(sender) {
    return trustedPage(sender) || Boolean(sender?.tab?.id != null || /^https?:/i.test(sender?.url || ""));
  }
  return async (message, sender) => {
    if (sender?.id !== chrome.runtime.id) return { ok: false };
    if (message.action === "access") return { ok: true, view: await (service.getAccess ? service.getAccess() : service.getView()) };
    if (message.action === "long-chat-quota") {
      if (!allowedContentSender(sender)) return { ok: false };
      if (!longChatQuota) return { ok: true, quota: { unlimited: true, active: false, locked: false, limit: 1, used: 0, remaining: null, resetAt: 0 } };
      return { ok: true, quota: await longChatQuota.getQuota(String(message.routeKey || "")) };
    }
    if (message.action === "long-chat-consume") {
      if (!allowedContentSender(sender)) return { ok: false };
      if (!longChatQuota) return { ok: true, quota: { unlimited: true, active: true, locked: false, limit: 1, used: 0, remaining: null, resetAt: 0 } };
      try {
        return await longChatQuota.consume(String(message.routeKey || ""));
      } catch {
        return { ok: false, error: "billing_unavailable" };
      }
    }
    if (message.action === "remember-platform") {
      if (!allowedContentSender(sender)) return { ok: false };
      try {
        return { ok: true, view: await service.rememberPlatform(message.platform) };
      } catch {
        return { ok: false, error: "billing_unavailable" };
      }
    }
    if (!trustedPage(sender)) return { ok: false };
    try {
      switch (message.action) {
        case "export-file": return await conversationDownloads.exportFile(message);
        case "export-quota": return { ok: true, quota: await conversationDownloads.getQuota() };
        case "pro-action-consume": {
          if (!conversationDownloads?.consumeProAction) return { ok: true, quota: { unlimited: true, used: 0, limit: 1, remaining: null, resetAt: 0 } };
          return await conversationDownloads.consumeProAction(message.kind);
        }
        case "get": return { ok: true, view: await service.getView() };
        case "refresh": return { ok: true, view: await service.refresh() };
        case "purchase-status": return { ok: true, view: await service.purchaseStatus() };
        case "redeem": return { ok: true, view: await service.redeem(message.licenseKey) };
        case "recover": return { ok: true, ...await service.recover(message.email) };
        case "deactivate": return { ok: true, view: await service.deactivate(message.activationId) };
        case "release": return { ok: true, view: await service.release({ activationId: message.activationId, licenseKey: message.licenseKey }) };
        case "platforms": return { ok: true, view: await service.selectPlatforms(message.platforms) };
        case "checkout": {
          const result = await service.checkout(message.quote);
          await chrome.tabs.create({ url: result.checkoutUrl, active: true });
          return { ok: true, view: await service.getView() };
        }
        default: return { ok: false };
      }
    } catch (error) {
      const code = BILLING_ERRORS.has(error?.message) ? error.message : "billing_unavailable";
      return { ok: false, error: code, ...(code === "activation_limit_reached" ? { activations: error.activations || [] } : {}) };
    }
  };
}
