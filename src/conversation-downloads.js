const key = "polaris-conversation-downloads";
const dailyLimit = 3;

function localDay(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}

export function createConversationDownloads({ chrome, getAccess, now = () => new Date() }) {
  const { downloads } = chrome;
  const storage = chrome.storage.local;
  const blobPrefix = "blob:" + chrome.runtime.getURL("");
  let tail = Promise.resolve();

  function serial(operation) {
    const result = tail.then(operation);
    tail = result.catch(() => {});
    return result;
  }

  async function read() {
    const day = localDay(now());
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
    for (const reservation of record.pending.slice()) {
      const query = reservation.id === undefined ? { url: reservation.url } : { id: reservation.id };
      const [item] = await downloads.search(query);
      if (item?.state === "in_progress") {
        reservation.id = item.id;
        delete reservation.url;
      } else {
        finish(record, reservation, item?.state, item?.endTime);
      }
    }
  }

  function onTerminal(id, state, observedAt) {
    void serial(async () => {
      const record = await read();
      const entry = record.pending.find(item => item.id === id);
      if (!entry) return;
      finish(record, entry, state, observedAt);
      await storage.set({ [key]: record });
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
    if (record.pending.length) {
      await reconcile(record);
      await storage.set({ [key]: record });
    }
  });

  return async ({ filename, url }) => {
    if (typeof url !== "string" || !url.startsWith(blobPrefix) ||
        typeof filename !== "string" || !/^[^/\\\u0000-\u001f]+\.(?:md|html)$/.test(filename)) {
      return { ok: false, error: "export_failed" };
    }
    try {
      return await serial(async () => {
        const options = { url, filename };
        if ((await getAccess()).fullAccess) {
          await downloads.download(options);
          return { ok: true };
        }
        const record = await read();
        await reconcile(record);
        if (record.completed + record.pending.length >= dailyLimit) {
          await storage.set({ [key]: record });
          return { ok: false, error: "export_limit_reached" };
        }
        const reservation = { url };
        record.pending.push(reservation);
        await storage.set({ [key]: record });
        try {
          reservation.id = await downloads.download(options);
        } catch (error) {
          finish(record, reservation, "interrupted");
          await storage.set({ [key]: record });
          throw error;
        }
        delete reservation.url;
        await storage.set({ [key]: record });
        return { ok: true };
      });
    } catch {
      return { ok: false, error: "export_failed" };
    }
  };
}
