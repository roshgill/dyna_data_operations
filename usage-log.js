// Records each time a saved camera layout is applied. Runs in the background worker only.
// Events wait in local storage until the usage API accepts them. Failures never affect a restore.
// eslint-disable-next-line no-unused-vars
const UsageLog = (() => {
  const ENDPOINT = "https://br-proud-sea-bom0le0e-usage.compute.c-11.us-east-2.aws.neon.tech/layout-events";
  // Write-only key from usage-key.js, which git ignores. Without it, nothing is recorded.
  const INGEST_KEY = self.USAGE_INGEST_KEY || "";
  const QUEUE_KEY = "usageQueue";
  const INSTALL_KEY = "usageInstallId";
  const RECENT_KEY = "usageRecentIds";
  const MAX_QUEUE = 500;
  const BATCH = 50;
  const ENCORD_ID = /^[A-Za-z0-9:_-]{1,100}$/;

  // Queue updates run one at a time so overlapping restores can't overwrite each other.
  let chain = Promise.resolve();
  function serial(task) {
    const run = chain.then(task);
    chain = run.catch(() => {});
    return run;
  }

  /** Encord editor URLs look like /label_editor/<project>/<episode>/... */
  function encordIds(url) {
    try {
      const [, , projectId, episodeId] = new URL(url).pathname.split("/");
      const clean = (id) => (id && ENCORD_ID.test(id) ? id : null);
      return { projectId: clean(projectId), episodeId: clean(episodeId) };
    } catch {
      return { projectId: null, episodeId: null };
    }
  }

  function cleanCameras(cameras) {
    const names = (Array.isArray(cameras) ? cameras : [])
      .map((name) => String(name).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 100))
      .filter(Boolean);
    return [...new Set(names)].slice(0, 40);
  }

  function enqueue({ id, trigger, url, cameras }) {
    const occurredAt = new Date().toISOString();
    return serial(async () => {
      const stored = await chrome.storage.local.get([QUEUE_KEY, INSTALL_KEY, RECENT_KEY]);
      const recent = stored[RECENT_KEY] || [];
      const eventId = id || crypto.randomUUID();
      if (recent.includes(eventId)) return;

      const installId = stored[INSTALL_KEY] || crypto.randomUUID();
      const event = {
        id: eventId,
        occurredAt,
        installId,
        trigger,
        ...encordIds(url),
        cameras: cleanCameras(cameras),
        extensionVersion: chrome.runtime.getManifest().version,
      };
      await chrome.storage.local.set({
        [INSTALL_KEY]: installId,
        [QUEUE_KEY]: [...(stored[QUEUE_KEY] || []), event].slice(-MAX_QUEUE),
        [RECENT_KEY]: [...recent, eventId].slice(-100),
      });
    });
  }

  async function sendQueue() {
    for (;;) {
      const stored = await chrome.storage.local.get(QUEUE_KEY);
      const batch = (stored[QUEUE_KEY] || []).slice(0, BATCH);
      if (!batch.length) return;

      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${INGEST_KEY}` },
        body: JSON.stringify({ events: batch }),
        signal: AbortSignal.timeout(15000),
      });
      // 400 and 422 mean these events will never be accepted, so drop them.
      if (!response.ok && response.status !== 400 && response.status !== 422) {
        throw new Error(`usage API returned ${response.status}`);
      }

      const sent = new Set(batch.map((event) => event.id));
      await serial(async () => {
        const latest = (await chrome.storage.local.get(QUEUE_KEY))[QUEUE_KEY] || [];
        await chrome.storage.local.set({ [QUEUE_KEY]: latest.filter((event) => !sent.has(event.id)) });
      });
    }
  }

  let flushing = null;
  let flushAgain = false;
  function flush() {
    if (!INGEST_KEY) return Promise.resolve();
    if (flushing) {
      flushAgain = true;
      return flushing;
    }
    flushing = (async () => {
      try {
        do {
          flushAgain = false;
          await sendQueue();
        } while (flushAgain);
      } catch (err) {
        // Kept for the next restore or browser start.
        console.warn("[Encord Camera Layout] usage upload postponed:", err?.message || err);
      } finally {
        flushing = null;
      }
    })();
    return flushing;
  }

  async function record(event) {
    if (!INGEST_KEY) return;
    try {
      await enqueue(event);
      await flush();
    } catch (err) {
      console.warn("[Encord Camera Layout] usage not recorded:", err?.message || err);
    }
  }

  return { record, flush };
})();
