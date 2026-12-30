// OutPost search: prominent search bar right of Encord's Actions button + right-side results panel.
// Both live in a body-level overlay, so Encord's own header layout never shifts.
(() => {
  const VERSION = "0.18.96-outpost";
  const ROOT_ID = "dyna-outpost-search";
  const BAR_ID = "dyna-outpost-search-bar";
  const PANEL_ID = "dyna-outpost-search-panel";
  const VIEWER_ID = "dyna-outpost-search-viewer";
  const STYLE_ID = "dyna-outpost-search-style";
  const LEGACY_IDS = ["dyna-outpost-search-button", "dyna-outpost-search-fab"];
  const LOG = "[dyna-outpost]";

  const GAP = 12;
  const BAR_MAX = 480;
  const BAR_MIN = 240;
  const LONG_PROMPT_MIN = 420;
  const COMPACT_WIDTH = 100;
  const ICON_WIDTH = 36;
  const PROJECT_KEY = "dynaOutpostProject";
  const PROMPT_LONG = "Not sure how to label this? Search past answers…";
  const PROMPT_SHORT = "Search past answers…";

  if (window.__encordOutpostSearch?.version === VERSION) return;

  for (const id of [ROOT_ID, STYLE_ID, ...LEGACY_IDS]) document.getElementById(id)?.remove();

  const CSS = `
    #${ROOT_ID} { --op-mint: #3ee0a0; --op-font: "Avenir Next", "Segoe UI", "Helvetica Neue", Helvetica, sans-serif; }
    #${ROOT_ID} * { box-sizing: border-box; }
    #${ROOT_ID} input::-webkit-search-cancel-button { display: none; }
    #${BAR_ID} {
      position: fixed; z-index: 20; display: flex; align-items: center; gap: 8px;
      height: 34px; margin: 0; padding: 0 3px 0 11px; border-radius: 10px;
      border: 1.5px solid var(--op-mint); background: #10201a; color: #f5f5f5;
      box-shadow: 0 0 12px rgba(62, 224, 160, 0.35); cursor: text;
      font: 500 13px/1 var(--op-font); transition: box-shadow 120ms ease, background 120ms ease;
    }
    #${BAR_ID}[data-mode="hidden"] { display: none; }
    #${BAR_ID}:hover { background: #142a21; box-shadow: 0 0 16px rgba(62, 224, 160, 0.5); }
    #${BAR_ID}:focus-within { box-shadow: 0 0 0 3px rgba(62, 224, 160, 0.3), 0 0 20px rgba(62, 224, 160, 0.55); }
    #${BAR_ID} svg { flex: 0 0 auto; }
    #${BAR_ID} input {
      flex: 1 1 auto; min-width: 0; height: 100%; margin: 0; padding: 0; border: 0; outline: 0;
      background: transparent; color: #f5f5f5; font: inherit; text-overflow: ellipsis; box-shadow: none;
    }
    #${BAR_ID} input::placeholder { color: #b9d8ca; opacity: 1; }
    #${ROOT_ID} button[type="submit"] {
      flex: 0 0 auto; margin: 0; border: 0; background: var(--op-mint); color: #0c1d15;
      font: 700 13px/1 var(--op-font); cursor: pointer; white-space: nowrap;
    }
    #${ROOT_ID} button[type="submit"]:hover { background: #63ecb6; }
    #${BAR_ID} button[type="submit"] { height: 26px; padding: 0 12px; border-radius: 7px; }
    #${BAR_ID}[data-mode="compact"], #${BAR_ID}[data-mode="icon"] {
      justify-content: center; padding: 0; background: var(--op-mint); cursor: pointer;
    }
    #${BAR_ID}[data-mode="compact"] input, #${BAR_ID}[data-mode="icon"] input { display: none; }
    #${BAR_ID}[data-mode="compact"] svg path, #${BAR_ID}[data-mode="icon"] svg path { fill: #0c1d15; }
    #${BAR_ID}[data-mode="compact"] button[type="submit"] { padding: 0; background: transparent; }
    #${BAR_ID}[data-mode="icon"] button[type="submit"] {
      position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; background: transparent; font-size: 0;
    }
    #${PANEL_ID} {
      position: fixed; right: 0; bottom: 0; z-index: 2147483000; display: flex; flex-direction: column;
      width: 400px; max-width: 100vw; padding: 16px; border-left: 1px solid rgba(255, 255, 255, 0.1);
      background: #111; color: #f3f3f3; box-shadow: -12px 0 32px rgba(0, 0, 0, 0.35);
      font: 13px/1.45 var(--op-font);
    }
    #${PANEL_ID}[hidden] { display: none; }
    #${PANEL_ID} form { display: flex; gap: 8px; margin: 0; padding-top: 8px; }
    #${PANEL_ID} [data-outpost-filter] {
      display: flex; align-items: center; gap: 8px; padding-top: 12px; color: #a5a5a5;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    #${PANEL_ID} select {
      flex: 1 1 auto; min-width: 0; height: 36px; margin: 0; padding: 0 8px; border-radius: 8px; outline: 0;
      border: 1px solid rgba(255, 255, 255, 0.14); background: #1c1c1c; color: #f3f3f3;
      font: inherit; text-overflow: ellipsis; cursor: pointer;
    }
    #${PANEL_ID} select:focus, #${PANEL_ID} select[data-active="true"] { border-color: var(--op-mint); }
    #${PANEL_ID} form input {
      flex: 1 1 auto; min-width: 0; padding: 10px 12px; border-radius: 8px; outline: 0;
      border: 1px solid rgba(255, 255, 255, 0.14); background: #1c1c1c; color: #f3f3f3; font: inherit;
    }
    #${PANEL_ID} form input:focus { border-color: var(--op-mint); }
    #${PANEL_ID} form button { padding: 0 14px; border-radius: 8px; }
    #${PANEL_ID} [data-outpost-close] { border: 0; background: transparent; color: #f3f3f3; cursor: pointer; font: inherit; }
    #${PANEL_ID} [data-outpost-results] { flex: 1 1 auto; min-height: 0; overflow: auto; }
    #${PANEL_ID} [data-outpost-status] { min-height: 18px; margin: 8px 0; color: #a5a5a5; }
    #${ROOT_ID} .op-card {
      margin: 10px 0 0; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.08); background: #1c1c1c;
    }
    #${ROOT_ID} .op-card:hover, #${ROOT_ID} .op-card[data-open="true"] { border-color: rgba(62, 224, 160, 0.6); }
    #${ROOT_ID} .op-toggle {
      display: block; width: 100%; margin: 0; padding: 12px; border: 0; border-radius: 10px; text-align: left;
      background: transparent; color: #f3f3f3; font: inherit; cursor: pointer;
    }
    #${ROOT_ID} .op-question { font-weight: 600; white-space: pre-wrap; overflow-wrap: anywhere; }
    #${ROOT_ID} .op-meta { color: #a5a5a5; font-size: 11px; }
    #${ROOT_ID} .op-name { font-weight: 600; color: #d0d0d0; }
    #${ROOT_ID} .op-answer { margin-top: 8px; padding-left: 10px; border-left: 2px solid rgba(255, 255, 255, 0.22); color: #b4b4b4; }
    #${ROOT_ID} .op-answer[data-lead="true"] { border-left-color: var(--op-mint); color: #a4f0cf; }
    #${ROOT_ID} .op-card[data-open="true"] .op-answer { display: none; }
    #${ROOT_ID} .op-answer .op-text { margin: 0 0 2px; color: inherit; }
    #${ROOT_ID} .op-details { display: flex; justify-content: space-between; gap: 12px; margin-top: 10px; color: #a5a5a5; font-size: 11px; }
    #${ROOT_ID} .op-details span:last-child { flex: 0 0 auto; color: var(--op-mint); font-weight: 600; }
    #${ROOT_ID} .op-thread { padding: 0 12px 12px; }
    #${ROOT_ID} .op-thread[hidden] { display: none; }
    #${ROOT_ID} .op-message { margin-top: 12px; padding-left: 10px; border-left: 2px solid rgba(255, 255, 255, 0.14); }
    #${ROOT_ID} .op-message[data-lead="true"] { border-left-color: var(--op-mint); }
    #${ROOT_ID} .op-message[data-lead="true"] .op-name { color: var(--op-mint); font-weight: 700; }
    #${ROOT_ID} .op-text { margin: 2px 0 0; color: #e4e4e4; white-space: pre-wrap; overflow-wrap: anywhere; }
    #${ROOT_ID} .op-thumb {
      position: relative; display: flex; align-items: center; justify-content: center; width: 100%; min-height: 96px;
      margin: 8px 0 0; padding: 0; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px;
      background: #0b0b0b; color: #d0d0d0; font: 600 12px/1.3 var(--op-font); cursor: zoom-in;
    }
    #${ROOT_ID} .op-thumb:hover { border-color: var(--op-mint); }
    #${ROOT_ID} .op-thumb img { display: block; width: 100%; max-height: 240px; object-fit: contain; }
    #${ROOT_ID} .op-play {
      position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%;
      background: rgba(12, 29, 21, 0.85); border: 1.5px solid var(--op-mint);
    }
    #${ROOT_ID} .op-play::after {
      content: ""; position: absolute; left: 16px; top: 12px; border-left: 14px solid var(--op-mint);
      border-top: 9px solid transparent; border-bottom: 9px solid transparent;
    }
    #${ROOT_ID} a.op-link { display: inline-block; margin-top: 12px; color: var(--op-mint); font-weight: 600; text-decoration: none; }
    #${ROOT_ID} a.op-link:hover { text-decoration: underline; }
    #${ROOT_ID} button:focus-visible, #${ROOT_ID} a:focus-visible { outline: 2px solid var(--op-mint); outline-offset: 2px; }
    #${VIEWER_ID} {
      width: min(1200px, calc(100vw - 48px)); max-width: none; height: calc(100vh - 48px); max-height: none;
      margin: auto; padding: 0; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 12px;
      background: #111; color: #f3f3f3; font: 13px/1.45 var(--op-font);
    }
    #${VIEWER_ID}[open] { display: flex; flex-direction: column; }
    #${VIEWER_ID}::backdrop { background: rgba(0, 0, 0, 0.75); }
    #${VIEWER_ID} .op-stage {
      flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center; background: #0b0b0b;
    }
    #${VIEWER_ID} .op-stage img, #${VIEWER_ID} .op-stage video { display: block; width: 100%; height: 100%; object-fit: contain; }
    #${VIEWER_ID} .op-caption { flex: 0 0 auto; display: flex; align-items: flex-start; gap: 16px; padding: 12px 16px; }
    #${VIEWER_ID} .op-caption > div { flex: 1 1 auto; min-width: 0; max-height: 96px; overflow: auto; }
    #${VIEWER_ID} .op-caption a.op-link { flex: 0 0 auto; margin: 0; }
    #${VIEWER_ID} .op-close {
      flex: 0 0 auto; margin: 0; padding: 0; border: 0; background: transparent; color: #f3f3f3; font: inherit; cursor: pointer;
    }
  `;

  /** Only the newest search may write to the panel. */
  let searchSeq = 0;
  let lastQuery = "";

  /** Selected project ({ id, name }), or null for all projects. */
  let project = null;
  let projects = [];
  let projectsFailed = false;

  function log(...args) {
    try {
      console.log(LOG, ...args);
    } catch {
      /* ignore */
    }
  }

  function el(tag, props = {}, style = {}) {
    const node = Object.assign(document.createElement(tag), props);
    Object.assign(node.style, style);
    return node;
  }

  function sparkleIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6L12 1.5z");
    path.setAttribute("fill", "#3ee0a0");
    svg.appendChild(path);
    return svg;
  }

  function sendToBackground(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (result) => {
          const err = chrome.runtime.lastError;
          if (err) resolve({ ok: false, error: err.message });
          else resolve(result || { ok: false, error: "No response." });
        });
      } catch {
        // The extension was reloaded underneath this tab.
        resolve({ ok: false, error: "Extension was updated. Reload this tab." });
      }
    });
  }

  // --- Project filter ---

  const projectRestored = (async () => {
    try {
      const saved = (await chrome.storage.local.get(PROJECT_KEY))[PROJECT_KEY];
      if (saved?.id && saved?.name) project = { id: saved.id, name: saved.name };
    } catch (err) {
      log("project restore failed", err?.message || err);
    }
  })();

  async function setProject(next) {
    project = next;
    renderProjects();
    try {
      if (next) await chrome.storage.local.set({ [PROJECT_KEY]: next });
      else await chrome.storage.local.remove(PROJECT_KEY);
    } catch (err) {
      log("project save failed", err?.message || err);
    }
  }

  function renderProjects() {
    const select = getPanel()?.querySelector("[data-outpost-project]");
    if (!select) return;

    // Keep the saved project selectable even when the list could not be loaded.
    const listed = !project || projects.some((item) => item.id === project.id);
    const options = [{ id: "", name: "All projects" }, ...(listed ? [] : [project]), ...projects];
    const signature = JSON.stringify([options, projectsFailed]);
    if (select.dataset.signature !== signature) {
      select.dataset.signature = signature;
      select.replaceChildren(...options.map(({ id, name }) => el("option", { value: id, textContent: name })));
      if (projectsFailed) {
        select.appendChild(el("option", { disabled: true, textContent: "Couldn't load the project list" }));
      }
    }
    select.value = project?.id || "";
    select.dataset.active = String(Boolean(project));
    select.title = project?.name || "All projects";
  }

  async function loadProjects() {
    await projectRestored;
    renderProjects();
    const result = await sendToBackground({ type: "OUTPOST_PROJECTS" });
    projectsFailed = !result?.ok;
    if (projectsFailed) {
      log("projects failed", result?.error);
    } else {
      projects = result.projects.filter((item) => item?.id && item?.name);
      // The saved project was deleted or renamed in OutPost.
      const current = project && projects.find((item) => item.id === project.id);
      if (project && current?.name !== project.name) await setProject(current || null);
    }
    renderProjects();
  }

  function buildProjectFilter() {
    const label = el("label", { textContent: "Project" });
    label.dataset.outpostFilter = "1";
    const select = el("select");
    select.dataset.outpostProject = "1";
    select.addEventListener("change", () => {
      setProject(projects.find((item) => item.id === select.value) || null);
      // Refresh the results on screen, unless the question has been edited since.
      const query = getPanel().querySelector("[data-outpost-input]").value.trim();
      if (lastQuery && query === lastQuery) runSearch(query);
    });
    label.appendChild(select);
    return label;
  }

  // --- Panel ---

  function getPanel() {
    return document.getElementById(PANEL_ID);
  }

  function isPanelOpen() {
    const panel = getPanel();
    return Boolean(panel && !panel.hidden);
  }

  function setPanelOpen(open) {
    const panel = getPanel();
    if (!panel) return;
    const opening = open && panel.hidden;
    panel.hidden = !open;
    if (opening) loadProjects();
  }

  /** Open the panel ready to type, without running a search. */
  function openSearch() {
    setPanelOpen(true);
    if (!lastQuery) renderStatus("Pick a project if you like, then describe the scenario.");
    getPanel()?.querySelector("[data-outpost-input]")?.focus();
  }

  function renderStatus(text) {
    const status = getPanel()?.querySelector("[data-outpost-status]");
    if (status) status.textContent = text || "";
  }

  // --- Threads and media ---

  function formatWhen(iso) {
    const date = new Date(iso || "");
    if (Number.isNaN(date.getTime())) return "";
    const options = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
    if (date.getFullYear() !== new Date().getFullYear()) options.year = "numeric";
    return date.toLocaleString(undefined, options);
  }

  function buildMeta(message) {
    const meta = el("div", { className: "op-meta" });
    const when = formatWhen(message.createdAt);
    if (message.authorName) meta.append(el("span", { className: "op-name", textContent: message.authorName }));
    if (message.isLead) meta.append(" · Lead");
    if (when) meta.append(message.authorName ? ` · ${when}` : when);
    return meta;
  }

  function buildOutpostLink(match) {
    return el("a", {
      className: "op-link", href: match.url, target: "_blank", rel: "noopener noreferrer", textContent: "Open in OutPost",
    });
  }

  /** Swap an expired link for a new one. Resolves to whether that worked. */
  async function refreshMedia(item) {
    let key = "";
    try {
      key = decodeURIComponent(new URL(item.url).pathname.split("/message-objects/")[1] || "");
    } catch {
      /* not a stored file */
    }
    if (!key) return false;
    const result = await sendToBackground({ type: "OUTPOST_MEDIA", key });
    if (!result?.ok) return false;
    item.url = result.url;
    item.posterUrl = result.posterUrl;
    return true;
  }

  /** Load media from item[field]; on failure retry once with a new link, then give up. */
  function loadMedia(node, item, field, onFail) {
    let retried = false;
    node.addEventListener("error", async () => {
      if (!retried) {
        retried = true;
        if ((await refreshMedia(item)) && item[field]) {
          if (node.isConnected) node.src = item[field];
          return;
        }
      }
      onFail();
    });
    node.src = item[field];
  }

  function openViewer(match, message, item) {
    document.getElementById(VIEWER_ID)?.close();
    const viewer = el("dialog", { id: VIEWER_ID });
    viewer.setAttribute("aria-label", item.kind === "video" ? "Video" : "Image");

    const stage = el("div", { className: "op-stage" });
    const fail = () => {
      if (!viewer.isConnected) return;
      stage.replaceChildren(el("p", { textContent: `This ${item.kind} can't be shown here. Try opening it in OutPost.` }));
    };
    let media;
    if (item.kind === "video") {
      media = el("video", { controls: true, autoplay: true, playsInline: true });
      if (item.posterUrl) media.poster = item.posterUrl;
      // Chrome plays only the sound of a video format it can't decode.
      media.addEventListener("loadedmetadata", () => {
        if (media.videoWidth) return;
        media.pause();
        fail();
      });
    } else {
      media = el("img", { alt: item.name || "", referrerPolicy: "no-referrer" });
    }
    stage.appendChild(media);

    const text = el("div");
    text.append(buildMeta(message), el("p", { className: "op-text", textContent: message.text || "" }));
    const close = el("button", { type: "button", className: "op-close", textContent: "Close" });
    close.addEventListener("click", () => viewer.close());
    const caption = el("div", { className: "op-caption" });
    caption.append(text, ...(match.url ? [buildOutpostLink(match)] : []), close);

    viewer.append(stage, caption);
    viewer.addEventListener("click", (event) => {
      if (event.target === viewer) viewer.close();
    });
    viewer.addEventListener("close", () => {
      if (item.kind === "video") media.pause();
      viewer.remove();
    });
    document.getElementById(ROOT_ID).appendChild(viewer);
    viewer.showModal();
    loadMedia(media, item, "url", fail);
    if (item.kind === "video") media.focus();
    else close.focus();
  }

  function buildAttachment(match, message, item) {
    if (item.kind !== "image" && item.kind !== "video") {
      return el("a", {
        className: "op-link", href: item.url, target: "_blank", rel: "noopener noreferrer", textContent: item.name || "Attachment",
      });
    }
    const isVideo = item.kind === "video";
    const thumb = el("button", { type: "button", className: "op-thumb" });
    thumb.setAttribute("aria-label", isVideo ? "Play video" : "Enlarge image");
    const field = isVideo ? "posterUrl" : "url";
    if (item[field]) {
      const img = el("img", { alt: "", referrerPolicy: "no-referrer" });
      thumb.appendChild(img);
      loadMedia(img, item, field, () => img.replaceWith(isVideo ? "" : "Image unavailable"));
    }
    if (isVideo) thumb.appendChild(el("span", { className: "op-play" }));
    thumb.addEventListener("click", () => openViewer(match, message, item));
    return thumb;
  }

  /** Conversation, oldest first. Falls back to plain text if OutPost sends no messages. */
  function threadOf(match) {
    if (Array.isArray(match.messages) && match.messages.length) return match.messages;
    return [match.question, ...(Array.isArray(match.answers) ? match.answers : [])].map((text) => ({ text }));
  }

  function plural(count, word) {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
  }

  /** "DTF Napkins v8.0 Project: DTF Napkins v8.0 SOP" -> "DTF Napkins v8.0" */
  function shortProjectName(name) {
    const full = String(name || "").trim();
    return full.split(":")[0].replace(/\s+project\s*$/i, "").trim() || full;
  }

  /** The reply worth reading first: a lead's if there is one, otherwise the earliest. */
  function buildAnswer([, ...replies]) {
    const answer = el("div", { className: "op-answer" });
    const leads = replies.filter((message) => message.isLead);
    const reply = leads[0] || replies[0];
    if (!reply) {
      answer.textContent = "No replies yet";
      return answer;
    }
    answer.dataset.lead = String(Boolean(leads.length));

    const notes = [];
    if (reply.authorName) notes.push(reply.authorName);
    if (leads.length > 1) notes.push(`+${leads.length - 1} more lead ${leads.length === 2 ? "reply" : "replies"}`);
    // Without OutPost's messages we can't tell who is a lead, so don't claim either way.
    if (reply.isLead === false) notes.push("No lead reply yet");
    answer.append(
      el("p", { className: "op-text", textContent: reply.text || "(attachment only)" }),
      el("div", { className: "op-meta", textContent: notes.join(" · ") })
    );
    return answer;
  }

  function buildThread(match, messages) {
    const [question, ...replies] = messages;
    const asked = buildMeta(question);
    asked.append(`${asked.childNodes.length ? " · " : ""}${plural(messages.length, "message")}`);
    const attachments = (message) =>
      (message.attachments || []).map((item) => buildAttachment(match, message, item));
    return [
      asked,
      ...attachments(question),
      ...replies.map((message) => {
        const row = el("div", { className: "op-message" });
        row.dataset.lead = String(Boolean(message.isLead));
        row.append(buildMeta(message), el("p", { className: "op-text", textContent: message.text || "" }), ...attachments(message));
        return row;
      }),
      ...(match.url ? [buildOutpostLink(match)] : []),
    ];
  }

  function buildCard(match, { startOpen, showProject }) {
    const messages = threadOf(match);
    const media = messages.flatMap((message) => message.attachments || []);
    const videos = media.filter((item) => item.kind === "video").length;
    const images = media.filter((item) => item.kind === "image").length;

    const card = el("article", { className: "op-card" });
    const toggle = el("button", { type: "button", className: "op-toggle" });

    const facts = [
      showProject && shortProjectName(match.projectName),
      match.stepLabel,
      match.wrongIntention && "WI",
      videos && plural(videos, "video"),
      images && plural(images, "image"),
    ].filter(Boolean);
    const details = el("div", { className: "op-details" });
    const hint = el("span");
    details.append(el("span", { textContent: facts.join(" · ") }), hint);

    toggle.append(
      el("div", { className: "op-question", textContent: match.question || "" }),
      buildAnswer(messages),
      details
    );

    const thread = el("div", { className: "op-thread" });
    const setOpen = (open) => {
      // Media loads only once a thread is opened.
      if (open && !thread.childElementCount) thread.append(...buildThread(match, messages));
      thread.hidden = !open;
      card.dataset.open = String(open);
      toggle.setAttribute("aria-expanded", String(open));
      hint.textContent = open ? "Hide thread" : "Show thread";
    };
    toggle.addEventListener("click", () => {
      const results = card.parentElement;
      const top = toggle.getBoundingClientRect().top;
      const opening = thread.hidden;
      // One thread at a time.
      if (opening) results.querySelector('.op-card[data-open="true"] .op-toggle')?.click();
      setOpen(opening);
      // Closing a thread above must not move the one just clicked.
      results.scrollTop += toggle.getBoundingClientRect().top - top;
    });
    setOpen(startOpen);

    card.append(toggle, thread);
    return card;
  }

  async function runSearch(rawQuery) {
    const query = String(rawQuery || "").trim();
    const results = getPanel()?.querySelector("[data-outpost-results]");
    if (!results) return;

    const seq = ++searchSeq;
    setPanelOpen(true);
    if (!query) {
      renderStatus("Type a scenario question.");
      getPanel().querySelector("[data-outpost-input]")?.focus();
      return;
    }

    results.replaceChildren();
    lastQuery = query;
    renderStatus("Searching…");
    await projectRestored;
    const scope = project;
    const result = await sendToBackground({ type: "OUTPOST_SEARCH", q: query, project: scope?.id });
    if (seq !== searchSeq) return;

    if (!result?.ok) {
      renderStatus(result?.error || "Search failed.");
      return;
    }
    const matches = Array.isArray(result.matches) ? result.matches : [];
    results.replaceChildren(...matches.map((match) => buildCard(match, { startOpen: matches.length === 1, showProject: !scope })));
    results.scrollTop = 0;
    const count = matches.length
      ? `${matches.length} situation${matches.length === 1 ? "" : "s"}`
      : "No matching situations";
    renderStatus(`${count} in ${scope ? shortProjectName(scope.name) : "all projects"}`);
  }

  // --- UI ---

  function buildInput(placeholder) {
    const input = el("input", { type: "search", placeholder, autocomplete: "off" });
    input.dataset.outpostInput = "1";
    input.setAttribute("aria-label", "Search past labeling answers");
    input.addEventListener("input", () => {
      for (const other of document.querySelectorAll(`#${ROOT_ID} [data-outpost-input]`)) {
        if (other !== input) other.value = input.value;
      }
    });
    return input;
  }

  function buildForm(input) {
    const form = el("form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      event.stopPropagation();
      runSearch(input.value);
    });
    return form;
  }

  function buildBar() {
    const input = buildInput(PROMPT_LONG);
    const bar = buildForm(input);
    bar.id = BAR_ID;
    bar.dataset.mode = "hidden";
    bar.setAttribute("role", "search");
    bar.append(
      sparkleIcon(),
      input,
      el("button", { type: "submit", textContent: "Search", title: "Search past labeling answers" })
    );
    // Clicking anywhere but Search moves typing into the panel, next to the project filter.
    bar.addEventListener("click", (event) => {
      if (!event.target.closest("button")) openSearch();
    });
    return bar;
  }

  function buildPanel() {
    const panel = el("aside", { id: PANEL_ID, hidden: true });
    panel.setAttribute("aria-label", "OutPost search results");

    const header = el("div", {}, { display: "flex", justifyContent: "space-between", marginBottom: "8px" });
    const close = el("button", { type: "button", textContent: "Close" });
    close.dataset.outpostClose = "1";
    close.addEventListener("click", () => setPanelOpen(false));
    header.append(el("strong", { textContent: "OutPost search" }), close);

    const results = el("div");
    results.dataset.outpostResults = "1";
    const status = el("p");
    status.dataset.outpostStatus = "1";
    status.setAttribute("aria-live", "polite");

    const input = buildInput("Search past answers…");
    const form = buildForm(input);
    form.append(input, el("button", { type: "submit", textContent: "Search" }));

    panel.append(header, results, status, buildProjectFilter(), form);
    return panel;
  }

  // --- Placement ---

  function findHeader() {
    return (
      document.querySelector('[data-testid="editor-video-tool"] > header') ||
      document.querySelector('[data-testid="header-support-widget"]')?.closest("header") ||
      null
    );
  }

  function findActionsButton(header) {
    return (
      [...header.querySelectorAll("button")].find((btn) =>
        /^Actions\b/.test((btn.textContent || "").trim())
      ) || null
    );
  }

  /** Left edge of the first visible control in the header's right-hand group. */
  function rightGroupEdge(header) {
    const anchor = header.querySelector(
      '[data-testid="header-support-widget"], [data-testid="open-issue-panel"]'
    );
    const group = anchor ? [...header.children].find((child) => child.contains(anchor)) : null;
    const lefts = [...(group?.children || [])]
      .map((child) => child.getBoundingClientRect())
      .filter((rect) => rect.width > 0)
      .map((rect) => rect.left);
    return lefts.length ? Math.min(...lefts) : header.getBoundingClientRect().right;
  }

  function positionUi() {
    const bar = document.getElementById(BAR_ID);
    const panel = getPanel();
    if (!bar || !panel) return;

    const header = findHeader();
    const actions = header && findActionsButton(header);
    const actionsRect = actions?.getBoundingClientRect();
    if (!actionsRect?.width) {
      bar.dataset.mode = "hidden";
      return;
    }

    const headerRect = header.getBoundingClientRect();
    const available = Math.floor(rightGroupEdge(header) - actionsRect.right - GAP * 2);

    let mode = "hidden";
    let width = 0;
    if (available >= BAR_MIN) {
      mode = "full";
      width = Math.min(BAR_MAX, available);
    } else if (available >= COMPACT_WIDTH) {
      mode = "compact";
      width = COMPACT_WIDTH;
    } else if (available >= ICON_WIDTH) {
      mode = "icon";
      width = ICON_WIDTH;
    }

    bar.dataset.mode = mode;
    bar.style.left = `${Math.round(actionsRect.right + GAP)}px`;
    bar.style.top = `${Math.round(headerRect.top + (headerRect.height - 34) / 2)}px`;
    bar.style.width = `${width}px`;
    bar.querySelector("input").placeholder = width >= LONG_PROMPT_MIN ? PROMPT_LONG : PROMPT_SHORT;
    panel.style.top = `${Math.round(headerRect.bottom)}px`;
  }

  const headerResize = new ResizeObserver(() => positionUi());
  let observedHeader = null;

  function watchHeader() {
    const header = findHeader();
    if (header === observedHeader) return;
    headerResize.disconnect();
    observedHeader = header;
    if (!header) return;
    headerResize.observe(header);
    for (const child of header.children) headerResize.observe(child);
  }

  function ensureInjected() {
    let root = document.getElementById(ROOT_ID);
    if (!location.pathname.includes("/label_editor/")) {
      root?.remove();
      return false;
    }
    if (!document.getElementById(STYLE_ID)) {
      document.head.appendChild(el("style", { id: STYLE_ID, textContent: CSS }));
    }
    if (!root) {
      root = el("div", { id: ROOT_ID });
      root.append(buildBar(), buildPanel());
      document.body.appendChild(root);
      log("injected search bar");
    }
    watchHeader();
    positionUi();
    return true;
  }

  // --- Keyboard: keep keys used in our UI away from Encord's hotkeys ---

  function onKey(event) {
    const viewer = document.getElementById(VIEWER_ID);
    const inOurUi = event.target?.closest?.(`#${ROOT_ID}`);
    const isEscape = event.type === "keydown" && event.key === "Escape";
    if (viewer) {
      // Playing or closing a video must never drive Encord's own player.
      event.stopImmediatePropagation();
      if (isEscape && !document.fullscreenElement) {
        event.preventDefault();
        viewer.close();
      }
      return;
    }
    if (isEscape && (inOurUi || isPanelOpen())) {
      setPanelOpen(false);
      if (inOurUi) event.target.blur();
    }
    if (!inOurUi) return;
    event.stopImmediatePropagation();
    const input = event.target.closest("[data-outpost-input]");
    if (input && event.type === "keydown" && event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      runSearch(input.value);
    }
  }
  for (const type of ["keydown", "keypress", "keyup"]) window.addEventListener(type, onKey, true);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "OUTPOST_SEARCH_STATUS") return false;
    sendResponse({ ok: true, version: VERSION, injected: Boolean(document.getElementById(ROOT_ID)) });
    return false;
  });

  let debounceTimer = null;
  function scheduleEnsure() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      try {
        ensureInjected();
      } catch (err) {
        log("ensure failed", err?.message || err);
      }
    }, 80);
  }

  new MutationObserver(scheduleEnsure).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("resize", positionUi);
  scheduleEnsure();

  window.__encordOutpostSearch = { version: VERSION, ensure: ensureInjected };
  log("ready", VERSION);
})();
