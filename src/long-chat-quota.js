const STORAGE_KEY = "polaris-long-chat-quota";
const DAILY_LIMIT = 1;

export function normalizedQuotaRouteKey(rawUrl) {
  try {
    const url = new URL(String(rawUrl || ""));
    const chatQuery = ["conversationId", "chatId", "sessionId"].map((key) => url.searchParams.get(key) || "").join(":");
    return `${url.origin}${url.pathname}:${chatQuery}`;
  } catch {
    return "";
  }
}

function localDay(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}

export function createLongChatQuota({ storage, getAccess, now = () => new Date() }) {
  let queue = Promise.resolve();

  function serial(task) {
    const result = queue.then(task);
    queue = result.catch(() => {});
    return result;
  }

  async function read(date = now()) {
    const day = localDay(date);
    const stored = (await storage.get(STORAGE_KEY))[STORAGE_KEY];
    if (stored?.day !== day) {
      return { day, routes: [] };
    }
    return {
      day,
      routes: Array.isArray(stored.routes) ? stored.routes.filter((item) => typeof item === "string" && item) : []
    };
  }

  function snapshot(record, unlimited, routeKey = "", date = now()) {
    const resetAt = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const active = Boolean(routeKey && record.routes.includes(routeKey));
    const used = record.routes.length;
    return {
      unlimited,
      limit: DAILY_LIMIT,
      used,
      remaining: unlimited ? null : Math.max(0, DAILY_LIMIT - used),
      active,
      locked: !unlimited && !active && used >= DAILY_LIMIT,
      resetAt
    };
  }

  return {
    getQuota(routeKey = "") {
      return serial(async () => {
        const date = now();
        const record = await read(date);
        const unlimited = (await getAccess())?.fullAccess === true;
        return snapshot(record, unlimited, routeKey, date);
      });
    },
    consume(routeKey) {
      return serial(async () => {
        const date = now();
        const record = await read(date);
        const unlimited = (await getAccess())?.fullAccess === true;
        if (unlimited) {
          return { ok: true, quota: snapshot(record, true, routeKey, date) };
        }
        const key = String(routeKey || "");
        if (!key) {
          return { ok: false, error: "invalid_route", quota: snapshot(record, false, "", date) };
        }
        if (record.routes.includes(key)) {
          return { ok: true, quota: snapshot(record, false, key, date) };
        }
        if (record.routes.length >= DAILY_LIMIT) {
          return { ok: false, error: "long_chat_limit_reached", quota: snapshot(record, false, key, date) };
        }
        record.routes.push(key);
        await storage.set({ [STORAGE_KEY]: record });
        return { ok: true, quota: snapshot(record, false, key, date) };
      });
    }
  };
}
