try {
  importScripts("usage-key.js");
} catch {
  // Git ignores this file. Without it, usage logging stays off.
}
importScripts("usage-log.js", "layout-ops.js");

const MENU = {
  SAVE: "encord-layout-save",
  DETAILS: "encord-layout-details",
  RESTORE: "encord-layout-restore",
};

function installContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU.RESTORE,
      title: "Restore layout",
      contexts: ["action"],
    });
    chrome.contextMenus.create({
      id: MENU.SAVE,
      title: "Save layout",
      contexts: ["action"],
    });
    chrome.contextMenus.create({
      id: MENU.DETAILS,
      title: "Open details…",
      contexts: ["action"],
    });
  });
}

async function withErrorToast(tab, fn) {
  try {
    return await fn();
  } catch (err) {
    const message = err?.message || String(err);
    if (tab?.id) {
      await LayoutOps.toast(tab.id, message, "error");
    }
    await LayoutOps.setBadge("!", "#c62828", "#ffffff");
    await chrome.storage.local.set({
      lastAction: { type: "error", message, at: Date.now() },
    });
    console.warn("[Encord Camera Layout]", message);
    return { ok: false, error: message };
  }
}

const ACTION_TITLE =
  "Dyna Ops: Encord Automations. Click to restore · Right click for restore | save | details";

chrome.runtime.onInstalled.addListener(() => {
  installContextMenus();
  chrome.action.setTitle({ title: ACTION_TITLE });
});

chrome.runtime.onStartup.addListener(() => {
  installContextMenus();
  UsageLog.flush();
});

// Primary path: one click restores.
chrome.action.onClicked.addListener((tab) => {
  withErrorToast(tab, () => LayoutOps.restore(tab));
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === MENU.RESTORE) {
    await withErrorToast(tab, () => LayoutOps.restore(tab));
    return;
  }
  if (info.menuItemId === MENU.SAVE) {
    await withErrorToast(tab, () => LayoutOps.save(tab));
    return;
  }
  if (info.menuItemId === MENU.DETAILS) {
    const params = new URLSearchParams();
    if (tab?.id) params.set("tabId", String(tab.id));
    const qs = params.toString();
    await chrome.windows.create({
      url: chrome.runtime.getURL(`popup.html${qs ? `?${qs}` : ""}`),
      type: "popup",
      width: 420,
      height: 720,
      focused: true,
    });
  }
});

const OUTPOST_ORIGINS = [
  "http://localhost:3000",
  "https://dyna-slack-thread-organizer.vercel.app",
];

/** Fetch a JSON path from the first OutPost origin that serves it. */
async function outpostFetch(path, fallbackError, init) {
  let lastError = fallbackError;
  for (const origin of OUTPOST_ORIGINS) {
    try {
      const response = await fetch(`${origin}${path}`, init);
      const data = await response.json().catch(() => ({}));
      if (response.ok) return { ok: true, origin, data };
      lastError = data?.error || `${fallbackError} (${response.status})`;
      // Another app may be on the local port; try the next origin.
      if (response.status === 404 && origin.includes("localhost")) continue;
      return { ok: false, error: lastError };
    } catch (err) {
      lastError = err?.message || String(err);
    }
  }
  return { ok: false, error: lastError };
}

async function searchOutpost(query, projectId) {
  const q = String(query || "").trim().slice(0, 300);
  if (!q) return { ok: false, error: "Type a scenario question." };

  const params = new URLSearchParams({ q });
  if (projectId) params.set("project", projectId);
  const result = await outpostFetch(`/api/search?${params}`, "OutPost search is unavailable.");
  if (!result.ok) return result;
  const { matches } = result.data;
  return { ok: true, origin: result.origin, matches: Array.isArray(matches) ? matches : [] };
}

async function listOutpostProjects() {
  const result = await outpostFetch("/api/projects", "OutPost projects are unavailable.");
  if (!result.ok) return result;
  if (!Array.isArray(result.data.projects)) {
    return { ok: false, error: "OutPost projects are unavailable." };
  }
  return { ok: true, origin: result.origin, projects: result.data.projects };
}

/** Photo and video links expire after an hour; get a new one for a stored file. */
async function refreshOutpostMedia(key) {
  const result = await outpostFetch("/api/attachments/presign", "OutPost media is unavailable.", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ keys: [key] }),
  });
  if (!result.ok) return result;
  const attachment = result.data.attachments?.[0];
  if (!attachment?.url) return { ok: false, error: "OutPost media is unavailable." };
  return { ok: true, url: attachment.url, posterUrl: attachment.posterUrl || null };
}

// Popup / content can request the same ops.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message?.type === "OUTPOST_SEARCH") return searchOutpost(message.q, message.project);
    if (message?.type === "OUTPOST_MEDIA") return refreshOutpostMedia(message.key);
    if (message?.type === "OUTPOST_PROJECTS") return listOutpostProjects();
    if (message?.type === "OPS_RESTORE") return LayoutOps.restore(message.tab);
    if (message?.type === "OPS_SAVE") return LayoutOps.save(message.tab);
    if (message?.type === "TRY_AUTO_LAYOUT") {
      const tab = message.tab || sender.tab;
      return LayoutOps.tryAutoLayout(tab, message.usageId);
    }
    if (message?.type === "RECORD_LAYOUT_USAGE") {
      await UsageLog.record(message.event);
      return { ok: true };
    }
    if (message?.type === "CHECK_LAYOUT_MISMATCH") {
      const tab = message.tab || sender.tab;
      return LayoutOps.checkMismatch(tab);
    }
    if (message?.type === "LOCK_EPISODE_DEFAULT") {
      const tab = message.tab || sender.tab;
      return LayoutOps.lockEpisodeDefault(tab);
    }
    if (message?.type === "CLEAR_EPISODE_DEFAULT") {
      return LayoutOps.clearEpisodeDefault();
    }
    if (message?.type === "OPS_GRADE_SYNC_NOW") {
      return withErrorToast(message.tab, () => LayoutOps.gradeSyncNow(message.tab));
    }
    return { ok: false, error: "Unknown background op." };
  })()
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
  return true;
});

// Ensure menus exist after extension reload / SW wake.
installContextMenus();
chrome.action.setTitle({ title: ACTION_TITLE });
