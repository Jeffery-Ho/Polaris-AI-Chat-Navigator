const key = "polaris-conversation-downloads";
const proActionsKey = "polaris-pro-actions";
const dailyLimit = 3;
const proActionDailyLimit = 1;

function localDay(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}

export function createConversationDownloads({ chrome, getAccess, onQuotaChanged = () => {}, now = () => new Date() }) {
  const { downloads } = chrome;
  const storage = chrome.storage.local;
  const blobPrefix = "blob:" + chrome.runtime.getURL("");
  let tail = Promise.resolve();
  const starting = new Set();

  function serial(operation) {
    const result = tail.then(operation);
    tail = result.catch(() => {});
    return result;
  }

  async function read(date = now()) {
    const day = localDay(date);
    const record = (await storage.get(key))[key];
    return {
      day,
      completed: record?.day === day ? record.completed : 0,
      pending: record?.pending || []
    };
  }

  function finish(record, reservation, state, endTime) {
    record.pending = record.pending.filter(entry => entry !== reservation);
    if (state === "complete" && localDay(endTime ? new Date(endTime) : now()) === record.day) {
      record.completed++;
    }
  }

  // Recover after a browser restart, including a suspension between download()
  // and recording its numeric ID. The blob URL is unique to this export.
  async function reconcile(record) {
    let changed = false;
    const previousCount = record.pending.length;
    for (const reservation of record.pending.slice()) {
      if (starting.has(reservation.url)) continue;
      const query = reservation.id === undefined ? { url: reservation.url } : { id: reservation.id };
      const [item] = await downloads.search(query);
      if (item?.state === "in_progress") {
        if (reservation.id === item.id) continue;
        changed = true;
        reservation.id = item.id;
        delete reservation.url;
      } else {
        changed = true;
        finish(record, reservation, item?.state, item?.endTime);
      }
    }
    if (changed) {
      await storage.set({ [key]: record });
      if (previousCount !== record.pending.length) onQuotaChanged();
    }
  }

  async function writeQuotaChange(record) {
    await storage.set({ [key]: record });
    onQuotaChanged();
  }

  function onTerminal(id, state, observedAt) {
    void serial(async () => {
      const record = await read();
      const entry = record.pending.find(item => item.id === id);
      if (!entry) return;
      finish(record, entry, state, observedAt);
      await writeQuotaChange(record);
    });
  }

  downloads.onChanged.addListener(delta => {
    if (["complete", "interrupted"].includes(delta.state?.current)) {
      onTerminal(delta.id, delta.state.current, delta.endTime?.current || now());
    }
  });
  downloads.onErased.addListener(id => onTerminal(id, "erased", now()));
  void serial(async () => {
    const record = await read();
    await reconcile(record);
  });

  function getQuota() {
    return serial(async () => {
      const date = now();
      const record = await read(date);
      await reconcile(record);
      const unlimited = (await getAccess()).fullAccess === true;
      const pending = record.pending.length;
      const resetAt = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
      return { unlimited, completed: record.completed, pending, limit: dailyLimit,
        remaining: unlimited ? null : Math.max(0, dailyLimit - record.completed - pending), resetAt };
    });
  }

  async function exportFile({ filename, url }) {
    if (typeof url !== "string" || !url.startsWith(blobPrefix) ||
        typeof filename !== "string" || !/^[^/\\\u0000-\u001f]+\.(?:md|html)$/.test(filename)) {
      return { ok: false, error: "export_failed" };
    }
    try {
      const options = { url, filename };
      if ((await getAccess()).fullAccess) {
        await downloads.download(options);
        return { ok: true };
      }
      const error = await serial(async () => {
        const record = await read();
        await reconcile(record);
        if (record.completed + record.pending.length >= dailyLimit) {
          return record.completed >= dailyLimit ? "export_limit_reached" : "export_pending";
        }
        record.pending.push({ url });
        await writeQuotaChange(record);
        starting.add(url);
      });
      if (error) return { ok: false, error };

      // The Save As prompt can remain open. Other panels must still be able
      // to read the reserved quota while the browser waits for a choice.
      let id;
      try {
        id = await downloads.download(options);
      } finally {
        await serial(async () => {
          starting.delete(url);
          const record = await read();
          const entry = record.pending.find(item => item.url === url);
          if (!entry) return;
          if (id === undefined) {
            finish(record, entry, "interrupted");
            await writeQuotaChange(record);
            return;
          }
          entry.id = id;
          delete entry.url;
          await storage.set({ [key]: record });
          await reconcile(record);
        });
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "export_failed" };
    }
  }
  async function consumeProAction(kind = "handoff") {
    return serial(async () => {
      const date = now();
      const day = localDay(date);
      const resetAt = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
      const unlimited = (await getAccess()).fullAccess === true;
      if (unlimited) {
        return { ok: true, quota: { unlimited: true, used: 0, limit: proActionDailyLimit, remaining: null, resetAt } };
      }
      const stored = (await storage.get(proActionsKey))[proActionsKey];
      const used = stored?.day === day ? Number(stored.used) || 0 : 0;
      if (used >= proActionDailyLimit) {
        return {
          ok: false,
          error: "export_limit_reached",
          quota: { unlimited: false, used, limit: proActionDailyLimit, remaining: 0, resetAt }
        };
      }
      const nextUsed = used + 1;
      await storage.set({ [proActionsKey]: { day, used: nextUsed, lastKind: String(kind || "handoff") } });
      return {
        ok: true,
        quota: { unlimited: false, used: nextUsed, limit: proActionDailyLimit, remaining: Math.max(0, proActionDailyLimit - nextUsed), resetAt }
      };
    });
  }

  return { exportFile, getQuota, consumeProAction };
}
