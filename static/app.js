  const joinForm = document.getElementById("join-form");
  const joinScreen = document.getElementById("join-screen");
  const chatScreen = document.getElementById("chat-screen");
  const headerTitle = document.getElementById("header-title");
  const statusDot = document.getElementById("status-dot");
  const statusText = document.getElementById("status-text");
  const log = document.getElementById("log");
  const sendRow = document.getElementById("send-row");
  const messageInput = document.getElementById("message");
  const sendButton = document.getElementById("send-button");
  const leaveBtn = document.getElementById("leave-btn");
  const typingIndicator = document.getElementById("typing-indicator");
  const typingTextEl = typingIndicator.querySelector(".typing-text");
  const usernameInput = document.getElementById("username");
  const roomInput = document.getElementById("room");

  const panel = document.getElementById("panel");
  const panelBackdrop = document.getElementById("panel-backdrop");
  const openPanelBtn = document.getElementById("open-panel");
  const closePanelBtn = document.getElementById("close-panel");
  const eventLogEl = document.getElementById("event-log");

  const onlineBtn = document.getElementById("open-online");
  const onlineCountBadge = document.getElementById("online-count-badge");
  const onlinePanel = document.getElementById("online-panel");
  const onlinePanelCount = document.getElementById("online-panel-count");
  const onlineListEl = document.getElementById("online-list");
  const closeOnlinePanelBtn = document.getElementById("close-online-panel");

  const reconnectBanner = document.getElementById("reconnect-banner");
  const reconnectText = document.getElementById("reconnect-text");
  const reconnectRetryBtn = document.getElementById("reconnect-retry");

  const nameTakenWarning = document.getElementById("name-taken-warning");
  const nameTakenText = document.getElementById("name-taken-text");
  const roomPreviewEl = document.getElementById("room-preview");
  const randomRoomBtn = document.getElementById("random-room-btn");
  const recentRoomsEl = document.getElementById("recent-rooms");

  const logWrap = document.querySelector(".log-wrap");
  const emptyStateEl = document.getElementById("empty-state");
  const jumpBtn = document.getElementById("jump-latest");
  const jumpCountEl = document.getElementById("jump-latest-count");
  const soundToggleBtn = document.getElementById("sound-toggle");

  const copyInviteBtn = document.getElementById("copy-invite-link");
  const copyInviteLabel = document.getElementById("copy-invite-label");

  const copyLogBtn = document.getElementById("copy-log-btn");
  const copyLogLabel = document.getElementById("copy-log-label");

  const leaveConfirmBackdrop = document.getElementById("leave-confirm-backdrop");
  const leaveConfirm = document.getElementById("leave-confirm");
  const leaveConfirmRoomEl = document.getElementById("leave-confirm-room");
  const leaveConfirmCancel = document.getElementById("leave-confirm-cancel");
  const leaveConfirmOk = document.getElementById("leave-confirm-ok");

  const roomListEl = document.getElementById("room-list");
  const roomNameEl = document.getElementById("room-name");
  const onlineSummaryEl = document.getElementById("online-summary");
  const meNameEl = document.getElementById("me-name");
  const meAvatarEl = document.getElementById("me-avatar");
  const openSidebarBtn = document.getElementById("open-sidebar");
  const newRoomBtn = document.getElementById("new-room-btn");
  const openPaletteBtn = document.getElementById("open-palette");
  const palette = document.getElementById("palette");
  const paletteBackdrop = document.getElementById("palette-backdrop");
  const paletteInput = document.getElementById("palette-input");
  const paletteList = document.getElementById("palette-list");

  const BASE_TITLE = document.title;

  // ---------- theme (light / dark / auto) ----------
  // Light is the default. "auto" removes the data-theme attribute so the
  // stylesheet's prefers-color-scheme rule takes over.
  const THEME_KEY = "chat-theme"; // "light" | "dark" | "auto"
  const THEME_METAS = { dark: "#0e1013", light: "#ffffff" };
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

  function effectiveTheme() {
    const explicit = document.documentElement.getAttribute("data-theme");
    if (explicit === "light" || explicit === "dark") return explicit;
    return prefersDark.matches ? "dark" : "light";
  }

  function updateThemeColorMeta() {
    if (themeColorMeta) themeColorMeta.setAttribute("content", THEME_METAS[effectiveTheme()]);
  }

  function setThemeSegActive(choice) {
    document.querySelectorAll(".seg-btn[data-theme-choice]").forEach((b) => {
      const on = b.dataset.themeChoice === choice;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function applyTheme(choice) {
    if (choice === "light" || choice === "dark") {
      document.documentElement.setAttribute("data-theme", choice);
    } else {
      choice = "auto";
      document.documentElement.removeAttribute("data-theme");
    }
    try { localStorage.setItem(THEME_KEY, choice); } catch (_) {}
    updateThemeColorMeta();
    setThemeSegActive(choice);
  }

  document.querySelectorAll(".seg-btn[data-theme-choice]").forEach((b) => {
    b.addEventListener("click", () => applyTheme(b.dataset.themeChoice));
  });

  let savedTheme = "light";
  try { savedTheme = localStorage.getItem(THEME_KEY) || "light"; } catch (_) {}
  applyTheme(savedTheme);

  prefersDark.addEventListener("change", () => {
    if (!document.documentElement.getAttribute("data-theme")) updateThemeColorMeta();
  });

  let ws = null;
  let username = "";
  let currentRoom = null;
  let leaving = false;
  let reconnectAttempts = 0;
  let reconnectTimer = null;

  // ---------- connection log helpers ----------
  function nowLabel() {
    const d = new Date();
    return d.toTimeString().split(" ")[0] + "." + String(d.getMilliseconds()).padStart(3, "0");
  }

  // "all" | "send" | "recv" | "error" — "error" also covers "close" rows,
  // since an unexpected close is the thing you're usually hunting for
  // alongside outright errors.
  let logFilter = "all";

  function matchesLogFilter(cls, filter) {
    if (filter === "all") return true;
    if (filter === "error") return cls === "error" || cls === "close";
    return cls === filter;
  }

  function logEvent(cls, text) {
    const row = document.createElement("div");
    row.className = "ev " + cls;
    row.innerHTML = `<span class="t">${nowLabel()}</span><span class="m"></span>`;
    row.querySelector(".m").textContent = text;
    row.hidden = !matchesLogFilter(cls, logFilter);
    eventLogEl.appendChild(row);
    eventLogEl.scrollTop = eventLogEl.scrollHeight;
  }

  document.querySelectorAll(".log-filter-btn").forEach((b) => {
    b.addEventListener("click", () => {
      logFilter = b.dataset.logFilter;
      document.querySelectorAll(".log-filter-btn").forEach((btn) => {
        btn.classList.toggle("active", btn === b);
      });
      eventLogEl.querySelectorAll(".ev").forEach((row) => {
        const cls = Array.from(row.classList).find((c) => c !== "ev");
        row.hidden = !matchesLogFilter(cls, logFilter);
      });
    });
  });

  copyLogBtn.addEventListener("click", async () => {
    const lines = Array.from(eventLogEl.querySelectorAll(".ev")).map((row) => {
      const t = row.querySelector(".t").textContent;
      const m = row.querySelector(".m").textContent;
      return `${t}  ${m}`;
    });
    let copied = true;
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch (_) {
      try {
        const ta = document.createElement("textarea");
        ta.value = lines.join("\n");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (_) {
        copied = false;
      }
    }
    if (!copied) return;
    copyLogBtn.classList.add("copied");
    copyLogLabel.textContent = "Copied!";
    setTimeout(() => {
      copyLogBtn.classList.remove("copied");
      copyLogLabel.textContent = "Copy log";
    }, 1500);
  });

  function openSheet(sheetEl) {
    document.querySelectorAll(".sheet.show").forEach((s) => s.classList.remove("show"));
    sheetEl.classList.add("show");
    panelBackdrop.classList.add("show");
  }
  function closeSheets() {
    document.querySelectorAll(".sheet.show").forEach((s) => s.classList.remove("show"));
    chatScreen.classList.remove("sidebar-open");
    panelBackdrop.classList.remove("show");
  }
  openPanelBtn.addEventListener("click", () => openSheet(panel));
  closePanelBtn.addEventListener("click", closeSheets);
  panelBackdrop.addEventListener("click", closeSheets);
  onlineBtn.addEventListener("click", () => openSheet(onlinePanel));
  closeOnlinePanelBtn.addEventListener("click", closeSheets);

  // ---------- swipe down on a sheet's handle to close it ----------
  const SWIPE_CLOSE_THRESHOLD = 80;

  function enableSwipeToClose(sheetEl, handleEl) {
    let startY = null;

    function onMove(e) {
      if (startY === null) return;
      const delta = Math.max(0, e.clientY - startY);
      sheetEl.style.transform = `translateY(${delta}px)`;
    }

    function onUp(e) {
      if (startY === null) return;
      const delta = Math.max(0, e.clientY - startY);
      sheetEl.style.transition = "";
      sheetEl.style.transform = "";
      if (delta > SWIPE_CLOSE_THRESHOLD) closeSheets();
      startY = null;
      handleEl.removeEventListener("pointermove", onMove);
      handleEl.removeEventListener("pointerup", onUp);
      handleEl.removeEventListener("pointercancel", onUp);
    }

    handleEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (!window.matchMedia("(max-width: 767px)").matches) return; // desktop uses side drawers
      startY = e.clientY;
      sheetEl.style.transition = "none";
      try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
      handleEl.addEventListener("pointermove", onMove);
      handleEl.addEventListener("pointerup", onUp);
      handleEl.addEventListener("pointercancel", onUp);
    });
  }

  enableSwipeToClose(panel, panel.querySelector(".sheet-handle"));
  enableSwipeToClose(onlinePanel, onlinePanel.querySelector(".sheet-handle"));

  // ---------- chat ----------
  // Each username deterministically hashes to one avatar colour, so a given
  // name looks the same to everyone. All eight keep white initials at >= 4.5:1.
  const USER_COLORS = ["#4f46e5", "#b45309", "#0f766e", "#be185d", "#7c3aed", "#15803d", "#c2410c", "#0369a1"];

  function colorForUser(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    }
    return USER_COLORS[hash % USER_COLORS.length];
  }

  // ---------- day dividers + message grouping ----------
  // A run of consecutive messages from the same sender within this window
  // shares one name label instead of repeating it on every bubble.
  const GROUP_WINDOW_MS = 5 * 60 * 1000;
  let lastMessageDateKey = null;
  let lastRenderedMsgMeta = null; // { kind, key, atMs } | null

  function dateKeyOf(d) { return d.toDateString(); }

  function dayLabelFor(d) {
    const now = new Date();
    const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
    const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    const opts = { month: "short", day: "numeric" };
    if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
    return d.toLocaleDateString(undefined, opts);
  }

  function formatTime(d) {
    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }

  function maybeInsertDayDivider(isoTimestamp) {
    const d = isoTimestamp ? new Date(isoTimestamp) : new Date();
    const key = dateKeyOf(d);
    if (key === lastMessageDateKey) return;
    lastMessageDateKey = key;
    lastRenderedMsgMeta = null; // a new day divider always breaks a grouping run
    const divider = document.createElement("div");
    divider.className = "day-divider";
    divider.textContent = dayLabelFor(d);
    log.appendChild(divider);
  }

  function resetLogState() {
    lastMessageDateKey = null;
    lastRenderedMsgMeta = null;
  }

  // ---------- reactions ----------
  const QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "😮"];
  const messageElements = new Map(); // message_id -> .msg element

  function closeAllReactionPickers() {
    document.querySelectorAll(".reaction-picker").forEach((p) => p.remove());
  }

  function sendReaction(messageId, emoji) {
    if (!ws || ws.readyState !== WebSocket.OPEN || !messageId) return;
    ws.send(JSON.stringify({ type: "reaction", message_id: messageId, emoji }));
  }

  function openReactionPicker(triggerBtn, messageId) {
    closeAllReactionPickers();
    const picker = document.createElement("div");
    picker.className = "reaction-picker";
    QUICK_EMOJIS.forEach((emoji) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = emoji;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        sendReaction(messageId, emoji);
        closeAllReactionPickers();
      });
      picker.appendChild(b);
    });
    triggerBtn.parentElement.appendChild(picker);
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".reaction-picker") && !e.target.closest(".react-trigger")) {
      closeAllReactionPickers();
    }
  });

  function renderReactions(wrap, reactionsMap) {
    const container = wrap.querySelector(".reactions");
    if (!container) return;
    container.innerHTML = "";
    const messageId = wrap.dataset.messageId;
    Object.entries(reactionsMap || {}).forEach(([emoji, users]) => {
      if (!users || users.length === 0) return;
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "reaction-pill" + (users.includes(username) ? " mine" : "");
      pill.textContent = `${emoji} ${users.length}`;
      pill.title = users.join(", ");
      pill.addEventListener("click", () => sendReaction(messageId, emoji));
      container.appendChild(pill);
    });
  }

  // ---------- message formatting: links, line breaks, code ----------
  // All user text is HTML-escaped first; the handful of tags below are the
  // only markup ever introduced, and only around content that has already
  // been escaped — never from raw, un-escaped user input.
  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function linkify(escapedText) {
    return escapedText.replace(/(https?:\/\/[^\s<]+)|(\bwww\.[^\s<]+\.[^\s<]+)/gi, (match) => {
      let trail = "";
      while (match.length && /[),.:;!?'"]/.test(match[match.length - 1])) {
        trail = match[match.length - 1] + trail;
        match = match.slice(0, -1);
      }
      if (!match) return trail;
      const href = /^https?:\/\//i.test(match) ? match : `https://${match}`;
      return `<a href="${href}" target="_blank" rel="noopener noreferrer nofollow">${match}</a>${trail}`;
    });
  }

  function renderMessageBody(rawText) {
    const escaped = escapeHtml(rawText);

    // Pull code out first so its contents never get linkified or have their
    // newlines turned into <br>.
    const codeBlocks = [];
    let working = escaped.replace(/```([\s\S]*?)```/g, (_, code) => {
      codeBlocks.push(code.replace(/^\n/, ""));
      return `\u0000B${codeBlocks.length - 1}\u0000`;
    });
    const codeSpans = [];
    working = working.replace(/`([^`\n]+)`/g, (_, code) => {
      codeSpans.push(code);
      return `\u0000S${codeSpans.length - 1}\u0000`;
    });

    working = linkify(working).replace(/\n/g, "<br>");

    working = working.replace(/\u0000S(\d+)\u0000/g, (_, i) => `<span class="inline-code">${codeSpans[i]}</span>`);
    working = working.replace(/\u0000B(\d+)\u0000/g, (_, i) => `<span class="code-block">${codeBlocks[i]}</span>`);
    return working;
  }

  // ---------- jump-to-latest ----------
  let unseenCount = 0;

  function isNearBottom() {
    return log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  }

  function showJumpButton() {
    jumpCountEl.textContent = unseenCount > 0 ? String(unseenCount) : "";
    jumpBtn.classList.add("show");
    updateRoomBadge();
  }

  function hideJumpButton() {
    jumpBtn.classList.remove("show");
    unseenCount = 0;
    updateRoomBadge();
  }

  log.addEventListener("scroll", () => {
    if (isNearBottom()) hideJumpButton();
  });

  jumpBtn.addEventListener("click", () => {
    log.scrollTop = log.scrollHeight;
    hideJumpButton();
  });

  // ---------- empty-state hint ----------
  // Shown fresh on every join (this app keeps no history, so the log is
  // always empty at that point); hidden the moment a real chat message
  // (not a system/roster/typing notice) appears.
  function showEmptyState() {
    emptyStateEl.hidden = false;
  }
  function hideEmptyState() {
    emptyStateEl.hidden = true;
  }

  // ---------- unread tab badge + sound ----------
  let soundEnabled = true;
  try { soundEnabled = localStorage.getItem("chat-sound") !== "off"; } catch (_) {}

  function setSoundEnabled(on) {
    soundEnabled = on;
    soundToggleBtn.classList.toggle("on", on);
    soundToggleBtn.setAttribute("aria-checked", String(on));
    try { localStorage.setItem("chat-sound", on ? "on" : "off"); } catch (_) {}
  }
  setSoundEnabled(soundEnabled);
  soundToggleBtn.addEventListener("click", () => setSoundEnabled(!soundEnabled));

  let audioCtx = null;
  function playPing() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.15);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch (_) {}
  }

  let unreadTabCount = 0;

  function clearUnreadBadge() {
    unreadTabCount = 0;
    document.title = BASE_TITLE;
  }

  function notifyNewMessage(who, text) {
    if (document.hidden) {
      unreadTabCount += 1;
      document.title = `(${unreadTabCount}) ${BASE_TITLE}`;
      if (soundEnabled) playPing();
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) clearUnreadBadge();
  });
  window.addEventListener("focus", clearUnreadBadge);

  const REACT_ICON =
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';

  function appendMessage(kind, who, text, colorKey, isoTimestamp, messageId) {
    if (kind === "them" || kind === "me") hideEmptyState();
    const wasNearBottom = isNearBottom();
    const wrap = document.createElement("div");
    const groupKey = kind === "them" || kind === "me" ? (colorKey || who) : null;
    const atMs = isoTimestamp ? new Date(isoTimestamp).getTime() : Date.now();
    const grouped = !!(
      groupKey &&
      lastRenderedMsgMeta &&
      lastRenderedMsgMeta.kind === kind &&
      lastRenderedMsgMeta.key === groupKey &&
      atMs - lastRenderedMsgMeta.atMs < GROUP_WINDOW_MS
    );

    wrap.className = "msg " + kind + (grouped ? " grouped" : "");

    if (kind === "system") {
      wrap.innerHTML = `<div class="bubble"></div>`;
      wrap.querySelector(".bubble").textContent = text;
      lastRenderedMsgMeta = null; // a system notice always breaks a grouping run
    } else {
      const nameKey = colorKey || who;
      wrap.innerHTML =
        `<div class="avatar-slot">${grouped ? '<span class="meta"></span>' : '<span class="avatar" aria-hidden="true"></span>'}</div>` +
        `<div class="msg-col">` +
        (grouped ? "" : `<div class="msg-head"><span class="who"></span><span class="meta"></span></div>`) +
        `<div class="bubble-wrap"><div class="bubble"></div>` +
        `<div class="msg-tools"><button type="button" class="react-trigger" aria-label="Add reaction" title="Add reaction">${REACT_ICON}</button></div></div>` +
        `<div class="reactions"></div></div>`;

      if (!grouped) {
        const avatarEl = wrap.querySelector(".avatar");
        avatarEl.style.background = colorForUser(nameKey);
        avatarEl.textContent = nameKey.slice(0, 2).toUpperCase();
        wrap.querySelector(".who").textContent = who;
      }
      wrap.querySelector(".bubble").innerHTML = renderMessageBody(text);
      // Grouped rows show a compact time (no am/pm) in the narrow gutter; the
      // full time is in the tooltip.
      const metaEl = wrap.querySelector(".meta");
      const fullTime = formatTime(new Date(atMs));
      metaEl.textContent = grouped ? fullTime.replace(/\s*[ap]\.?m\.?/i, "") : fullTime;
      if (grouped) metaEl.title = fullTime;
      lastRenderedMsgMeta = { kind, key: groupKey, atMs };
      wrap.dataset.colorKey = nameKey;

      if (messageId) {
        wrap.dataset.messageId = messageId;
        messageElements.set(messageId, wrap);
        wrap.querySelector(".react-trigger").addEventListener("click", (e) => {
          e.stopPropagation();
          openReactionPicker(e.currentTarget, messageId);
        });
      }
    }
    log.appendChild(wrap);

    if (kind === "me" || wasNearBottom) {
      log.scrollTop = log.scrollHeight;
      hideJumpButton();
    } else if (kind === "them") {
      unseenCount += 1;
      showJumpButton();
    }

    if (kind === "them") notifyNewMessage(who, text);
  }

  // ---------- online users panel ----------
  let onlineUsers = new Set();

  function renderOnlineList() {
    const count = onlineUsers.size;
    onlineCountBadge.textContent = String(count);
    onlineCountBadge.hidden = count === 0;
    onlinePanelCount.textContent = String(count);
    onlineSummaryEl.textContent = count > 0 ? `${count} online` : "";

    const names = Array.from(onlineUsers).sort((a, b) => {
      if (a === username) return -1;
      if (b === username) return 1;
      return a.localeCompare(b);
    });

    onlineListEl.innerHTML = "";
    if (names.length === 0) {
      onlineListEl.innerHTML = `<li class="online-empty">No one online</li>`;
      return;
    }
    names.forEach((name) => {
      const li = document.createElement("li");
      li.className = "online-item";
      li.innerHTML = `<span class="online-avatar" aria-hidden="true"></span><span class="online-name"></span>`;
      const avatar = li.querySelector(".online-avatar");
      avatar.style.background = colorForUser(name);
      avatar.textContent = name.slice(0, 2).toUpperCase();
      li.querySelector(".online-name").textContent = name;
      if (name === username) {
        const you = document.createElement("span");
        you.className = "online-you";
        you.textContent = "you";
        li.appendChild(you);
      }
      const presence = document.createElement("span");
      presence.className = "presence";
      presence.title = "Online";
      li.appendChild(presence);
      onlineListEl.appendChild(li);
    });
  }

  function setOnlineUsers(list) {
    onlineUsers = new Set(list || []);
    renderOnlineList();
  }

  const COLD_START_HINT_MS = 4000; // Render's free tier can take a while to wake from idle
  let coldStartTimer = null;

  function setStatus(state) {
    statusDot.className = "status-dot " + state;
    clearTimeout(coldStartTimer);
    if (state === "connecting") {
      statusText.textContent = "Connecting…";
      coldStartTimer = setTimeout(() => {
        statusText.textContent = "Waking up the server… this can take a bit on the free tier";
      }, COLD_START_HINT_MS);
    } else if (state === "closed") {
      statusText.textContent = "Disconnected";
    } else {
      statusText.textContent = "Connected";
    }
    updateSendButtonState();
  }

  function wsUrl(room, user) {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${window.location.host}/ws/${encodeURIComponent(room)}/${encodeURIComponent(user)}`;
  }

  // ---------- typing indicator ----------
  const typingUsers = new Map(); // username -> timeout id
  const TYPING_HOLD_MS = 3000;
  const TYPING_SEND_THROTTLE_MS = 1500;
  let lastTypingSentAt = 0;

  function renderTypingIndicator() {
    const names = Array.from(typingUsers.keys());
    if (names.length === 0) {
      typingIndicator.classList.remove("show");
      return;
    }
    let text;
    if (names.length === 1) text = `${names[0]} is typing`;
    else if (names.length === 2) text = `${names[0]} and ${names[1]} are typing`;
    else text = `${names.length} people are typing`;
    typingTextEl.textContent = text;
    typingIndicator.classList.add("show");
  }

  function markUserTyping(name) {
    if (!name || name === username) return;
    clearTimeout(typingUsers.get(name));
    const timeoutId = setTimeout(() => {
      typingUsers.delete(name);
      renderTypingIndicator();
    }, TYPING_HOLD_MS);
    typingUsers.set(name, timeoutId);
    renderTypingIndicator();
  }

  function clearUserTyping(name) {
    if (!typingUsers.has(name)) return;
    clearTimeout(typingUsers.get(name));
    typingUsers.delete(name);
    renderTypingIndicator();
  }

  messageInput.addEventListener("input", () => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (messageInput.value.trim() === "") return;
    const now = Date.now();
    if (now - lastTypingSentAt < TYPING_SEND_THROTTLE_MS) return;
    lastTypingSentAt = now;
    ws.send(JSON.stringify({ type: "typing" }));
  });

  // ---------- composer: auto-grow + Enter to send, Shift+Enter for a newline ----------
  function autoGrowMessageInput() {
    messageInput.style.height = "auto";
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + "px";
    messageInput.style.overflowY = messageInput.scrollHeight > 120 ? "auto" : "hidden";
  }
  messageInput.addEventListener("input", autoGrowMessageInput);

  messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendRow.requestSubmit();
    }
  });

  // ---------- mobile keyboard handling ----------
  // 100dvh plus the viewport meta's interactive-widget=resizes-content
  // already keep the composer pinned above an on-screen keyboard on
  // modern mobile browsers without any JS. What's left: make sure the
  // latest message doesn't end up hidden behind the keyboard when it
  // opens, and that focusing the composer actually scrolls it into view.
  messageInput.addEventListener("focus", () => {
    setTimeout(() => {
      messageInput.scrollIntoView({ block: "end", behavior: "smooth" });
      if (isNearBottom()) log.scrollTop = log.scrollHeight;
    }, 300); // let the keyboard's resize settle first
  });

  if (window.visualViewport) {
    let lastViewportHeight = window.visualViewport.height;
    window.visualViewport.addEventListener("resize", () => {
      const vv = window.visualViewport;
      const shrank = vv.height < lastViewportHeight;
      lastViewportHeight = vv.height;
      // Only snap to bottom if the conversation was already being
      // followed — someone scrolled up to read history shouldn't get
      // yanked down just because the keyboard opened.
      if (shrank && isNearBottom()) {
        requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
      }
    });
  }

  // ---------- send button state ----------
  function updateSendButtonState() {
    const empty = messageInput.value.trim() === "";
    const offline = !ws || ws.readyState !== WebSocket.OPEN;
    sendButton.disabled = empty || offline;
  }
  messageInput.addEventListener("input", updateSendButtonState);
  sendButton.addEventListener("animationend", () => sendButton.classList.remove("sending"));
  updateSendButtonState();

  // ---------- session persistence ----------
  // The socket itself dies with the page, so on refresh we remember who was
  // in which room and transparently rejoin. sessionStorage is per-tab, so
  // two tabs can still be two different users, and it's cleared on Leave.
  const SESSION_KEY = "chat-session";

  function saveSession(room, user) {
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ room, user })); } catch (_) {}
  }

  function clearSession() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
  }

  function loadSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY));
      return saved && saved.room && saved.user ? saved : null;
    } catch (_) {
      return null;
    }
  }

  // ---------- room info: live "N online" preview + best-effort "name
  // already taken" warning, sharing one fetch of /api/rooms/{room}/users.
  // The name check is purely informational: the server doesn't enforce
  // unique usernames (that would break same-user-reconnecting-after-a-
  // refresh), so it never blocks submission — it just warns before connect.
  let roomInfoTimer = null;

  function showNameWarning(user, room) {
    nameTakenText.textContent = `"${user}" is already in #${room} — you can still continue, or pick another name.`;
    nameTakenWarning.hidden = false;
  }

  function hideNameWarning() {
    nameTakenWarning.hidden = true;
  }

  function showRoomPreview(room, count) {
    roomPreviewEl.hidden = false;
    roomPreviewEl.textContent =
      count === 0 ? `#${room} is empty — you'll be first` : `${count} ${count === 1 ? "person" : "people"} already in #${room}`;
  }

  function hideRoomPreview() {
    roomPreviewEl.hidden = true;
  }

  async function refreshRoomInfo() {
    const room = roomInput.value.trim();
    if (!room) { hideRoomPreview(); hideNameWarning(); return; }
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(room)}/users`);
      if (!res.ok) { hideRoomPreview(); hideNameWarning(); return; }
      const data = await res.json();
      showRoomPreview(room, data.count || 0);
      const user = usernameInput.value.trim();
      if (!user) { hideNameWarning(); return; }
      const taken = (data.users || []).some((n) => n.toLowerCase() === user.toLowerCase());
      if (taken) showNameWarning(user, room); else hideNameWarning();
    } catch (_) {
      hideRoomPreview(); hideNameWarning(); // offline/unreachable — don't block on a soft check
    }
  }

  function scheduleRoomInfoRefresh() {
    clearTimeout(roomInfoTimer);
    roomInfoTimer = setTimeout(refreshRoomInfo, 350);
  }

  usernameInput.addEventListener("input", scheduleRoomInfoRefresh);
  roomInput.addEventListener("input", scheduleRoomInfoRefresh);
  usernameInput.addEventListener("blur", refreshRoomInfo);

  // ---------- random room name ----------
  const ROOM_ADJECTIVES = ["swift", "lucid", "mellow", "brisk", "cosmic", "quiet", "bold", "amber", "violet", "nimble"];
  const ROOM_NOUNS = ["otter", "comet", "harbor", "lantern", "meadow", "falcon", "ember", "glacier", "orchard", "nebula"];

  function randomRoomName() {
    const a = ROOM_ADJECTIVES[Math.floor(Math.random() * ROOM_ADJECTIVES.length)];
    const n = ROOM_NOUNS[Math.floor(Math.random() * ROOM_NOUNS.length)];
    const num = Math.floor(Math.random() * 90 + 10);
    return `${a}-${n}-${num}`;
  }

  randomRoomBtn.addEventListener("click", () => {
    roomInput.value = randomRoomName();
    refreshRoomInfo();
  });

  // ---------- recent rooms ----------
  const RECENT_ROOMS_KEY = "chat-recent-rooms";
  const MAX_RECENT_ROOMS = 6;

  function loadRecentRooms() {
    try { return JSON.parse(localStorage.getItem(RECENT_ROOMS_KEY)) || []; } catch (_) { return []; }
  }

  function saveRecentRoom(room) {
    try {
      let rooms = loadRecentRooms().filter((r) => r.toLowerCase() !== room.toLowerCase());
      rooms.unshift(room);
      localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(rooms.slice(0, MAX_RECENT_ROOMS)));
    } catch (_) {}
  }

  function renderRecentRooms() {
    const rooms = loadRecentRooms();
    recentRoomsEl.innerHTML = "";
    if (rooms.length === 0) { recentRoomsEl.hidden = true; return; }
    recentRoomsEl.hidden = false;
    const label = document.createElement("span");
    label.className = "recent-label";
    label.textContent = "Recent";
    recentRoomsEl.appendChild(label);
    rooms.forEach((room) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "room-chip";
      chip.textContent = room;
      chip.addEventListener("click", () => {
        roomInput.value = room;
        refreshRoomInfo();
        usernameInput.focus();
      });
      recentRoomsEl.appendChild(chip);
    });
  }

  joinForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
    const user = usernameInput.value.trim();
    const room = roomInput.value.trim();
    if (!user || !room) return;
    hideNameWarning();
    reconnectAttempts = 0;
    connect(room, user);
  });

  // ---------- auto-reconnect ----------
  function showReconnectBanner(attempt) {
    reconnectText.textContent =
      attempt <= 1 ? "Connection lost — reconnecting…" : `Still trying to reconnect… (attempt ${attempt})`;
    reconnectBanner.classList.add("show");
  }

  function hideReconnectBanner() {
    reconnectBanner.classList.remove("show");
  }

  function scheduleReconnect() {
    if (reconnectTimer || !currentRoom || !username) return;
    reconnectAttempts += 1;
    showReconnectBanner(reconnectAttempts);
    const delay = Math.min(1000 * 2 ** (reconnectAttempts - 1), 15000);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect(currentRoom, username);
    }, delay);
  }

  reconnectRetryBtn.addEventListener("click", () => {
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    if (!currentRoom || !username) return;
    connect(currentRoom, username);
  });

  function connect(room, user) {
    username = user;
    currentRoom = room;
    const url = wsUrl(room, username);
    logEvent("info", `new WebSocket("${url}")`);
    logEvent("info", "readyState 0 CONNECTING — sending HTTP GET with Upgrade: websocket");
    setStatus("connecting");

    ws = new WebSocket(url);

    ws.onopen = () => {
      logEvent("open", "readyState 1 OPEN — server replied 101 Switching Protocols, handshake complete");
      setStatus("open");
      reconnectAttempts = 0;
      hideReconnectBanner();
      saveSession(room, username);
      saveRecentRoom(room);
      showEmptyState();
      joinScreen.style.display = "none";
      chatScreen.style.display = "flex";
      leaveBtn.classList.add("show");
      onlineBtn.classList.add("show");
      roomNameEl.textContent = room;
      meNameEl.textContent = username;
      meAvatarEl.textContent = username.slice(0, 2).toUpperCase();
      meAvatarEl.style.background = colorForUser(username);
      renderRoomList();
      // Ready to type straight away on desktop; on touch devices focusing would pop the keyboard open.
      if (!window.matchMedia("(pointer: coarse)").matches) messageInput.focus();
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "typing") {
        markUserTyping(data.username);
        return;
      }
      if (data.type === "reaction_update") {
        const el = messageElements.get(data.message_id);
        if (el) renderReactions(el, data.reactions);
        return;
      }
      if (data.type === "roster") {
        logEvent("recv", `roster: ${data.message}`);
        maybeInsertDayDivider(data.timestamp);
        appendMessage("system", null, `${data.message} · ${data.users_online} online`);
        setOnlineUsers([...(data.users || []), username]);
      } else if (data.type === "system") {
        logEvent("recv", `system: ${data.message}`);
        maybeInsertDayDivider(data.timestamp);
        appendMessage("system", null, `${data.message} · ${data.users_online} online`);
        clearUserTyping(data.message.split(" ")[0]);
        if (Array.isArray(data.users)) setOnlineUsers(data.users);
      } else {
        logEvent("recv", `message from ${data.username}: ${data.message}`);
        clearUserTyping(data.username);
        maybeInsertDayDivider(data.timestamp);
        const mine = data.username === username;
        appendMessage(mine ? "me" : "them", mine ? "You" : data.username, data.message, data.username, data.timestamp, data.id);
      }
    };

    ws.onclose = (event) => {
      logEvent("close", `readyState 3 CLOSED — code ${event.code}${event.reason ? " (" + event.reason + ")" : ""}`);
      setStatus("closed");

      if (leaving) {
        leaveBtn.classList.remove("show");
        onlineBtn.classList.remove("show");
        leaving = false;
        reconnectAttempts = 0;
        hideReconnectBanner();
        resetChatView();
        clearUnreadBadge();
        chatScreen.style.display = "none";
        joinScreen.style.display = "flex";
        roomNameEl.textContent = "";
        statusText.textContent = "";
        renderRecentRooms();
        hideNameWarning();
        scheduleRoomInfoRefresh(); // re-check once the server has dropped us from the room
        return;
      }

      // Unexpected drop (server restart, network blip, Render cold-sleep) —
      // keep the chat screen and log as-is and try to rejoin automatically.
      scheduleReconnect();
    };

    ws.onerror = () => {
      logEvent("error", "WebSocket error event fired");
      setStatus("closed");
    };
  }

  // ---------- leave confirmation ----------
  function openLeaveConfirm() {
    leaveConfirmRoomEl.textContent = currentRoom ? `#${currentRoom}` : "the room";
    leaveConfirm.classList.add("show");
    leaveConfirmBackdrop.classList.add("show");
  }

  function closeLeaveConfirm() {
    leaveConfirm.classList.remove("show");
    leaveConfirmBackdrop.classList.remove("show");
  }

  function performLeave() {
    if (!ws || leaving) return;
    leaving = true;
    clearSession();
    logEvent("info", "Leave confirmed — ws.close(1000, \"left the room\")");
    ws.close(1000, "left the room");
  }

  leaveBtn.addEventListener("click", () => {
    if (!ws || leaving) return;
    openLeaveConfirm();
  });
  leaveConfirmCancel.addEventListener("click", closeLeaveConfirm);
  leaveConfirmBackdrop.addEventListener("click", closeLeaveConfirm);
  leaveConfirmOk.addEventListener("click", () => {
    closeLeaveConfirm();
    performLeave();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && leaveConfirm.classList.contains("show")) closeLeaveConfirm();
  });

  // ---------- copy invite link ----------
  copyInviteBtn.addEventListener("click", async () => {
    if (!currentRoom) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(currentRoom)}`;
    let copied = true;
    try {
      await navigator.clipboard.writeText(url);
    } catch (_) {
      try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (_) {
        copied = false;
      }
    }
    if (!copied) return;
    copyInviteBtn.classList.add("copied");
    copyInviteLabel.textContent = "Link copied!";
    setTimeout(() => {
      copyInviteBtn.classList.remove("copied");
      copyInviteLabel.textContent = "Invite";
    }, 1500);
  });

  sendRow.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text || !ws || ws.readyState !== WebSocket.OPEN) return;
    const payload = JSON.stringify({ message: text });
    ws.send(payload);
    logEvent("send", `ws.send(${payload})`);
    sendButton.classList.remove("sending");
    void sendButton.offsetWidth; // restart the animation if sent again quickly
    sendButton.classList.add("sending");
    messageInput.value = "";
    autoGrowMessageInput();
    updateSendButtonState();
    lastTypingSentAt = 0;
  });

  // ---------- rooms: sidebar list, switching, Ctrl/Cmd+K switcher ----------
  const HASH_ICON = '<svg class="ico" aria-hidden="true"><use href="#i-hash"/></svg>';

  function resetChatView() {
    log.innerHTML = "";
    resetLogState();
    closeAllReactionPickers();
    messageElements.clear();
    hideJumpButton();
    hideEmptyState();
    typingUsers.forEach((id) => clearTimeout(id));
    typingUsers.clear();
    renderTypingIndicator();
    onlineUsers.clear();
    renderOnlineList();
  }

  function renderRoomList() {
    const rooms = loadRecentRooms();
    if (currentRoom && !rooms.some((r) => r.toLowerCase() === currentRoom.toLowerCase())) rooms.unshift(currentRoom);
    roomListEl.innerHTML = "";
    rooms.forEach((room) => {
      const active = !!currentRoom && room.toLowerCase() === currentRoom.toLowerCase();
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "room-item" + (active ? " active" : "");
      if (active) btn.setAttribute("aria-current", "true");
      btn.innerHTML = `${HASH_ICON}<span class="room-item-name"></span><span class="room-badge" hidden></span>`;
      btn.querySelector(".room-item-name").textContent = room;
      btn.addEventListener("click", () => {
        closeSheets();
        switchRoom(room);
      });
      roomListEl.appendChild(btn);
    });
    updateRoomBadge();
  }

  function updateRoomBadge() {
    const badge = roomListEl.querySelector(".room-item.active .room-badge");
    if (!badge) return;
    badge.textContent = String(unseenCount);
    badge.hidden = unseenCount === 0;
  }

  // Moves this user to another room over a fresh socket. The old socket's
  // handlers are detached first so its close doesn't trigger auto-reconnect.
  function switchRoom(room) {
    room = (room || "").trim();
    if (!room || !username || (currentRoom && room.toLowerCase() === currentRoom.toLowerCase())) return;
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    reconnectAttempts = 0;
    hideReconnectBanner();
    if (ws) {
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      try { ws.close(1000, "switching rooms"); } catch (_) {}
    }
    logEvent("info", `Switching room: #${room}`);
    resetChatView();
    connect(room, username);
  }

  function chatIsOpen() {
    return chatScreen.style.display === "flex";
  }

  let paletteItems = [];
  let paletteIndex = 0;
  let paletteReturnFocus = null;

  function paletteRooms() {
    const rooms = loadRecentRooms();
    if (currentRoom && !rooms.some((r) => r.toLowerCase() === currentRoom.toLowerCase())) rooms.unshift(currentRoom);
    return rooms;
  }

  function setPaletteIndex(i) {
    paletteIndex = i;
    paletteList.querySelectorAll(".palette-item").forEach((li, idx) => {
      li.setAttribute("aria-selected", String(idx === i));
    });
    paletteInput.setAttribute("aria-activedescendant", `palette-opt-${i}`);
    const el = document.getElementById(`palette-opt-${i}`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }

  function renderPalette() {
    const q = paletteInput.value.trim();
    const rooms = paletteRooms();
    paletteItems = rooms
      .filter((r) => r.toLowerCase().includes(q.toLowerCase()))
      .map((r) => ({
        room: r,
        hint: currentRoom && r.toLowerCase() === currentRoom.toLowerCase() ? "Current room" : "Switch",
      }));
    if (q && !rooms.some((r) => r.toLowerCase() === q.toLowerCase())) {
      paletteItems.push({ room: q, hint: "Join new room" });
    }
    paletteIndex = Math.min(paletteIndex, Math.max(0, paletteItems.length - 1));
    paletteList.innerHTML = "";
    if (paletteItems.length === 0) {
      const li = document.createElement("li");
      li.className = "palette-empty";
      li.textContent = "Type a room name to join it.";
      paletteList.appendChild(li);
      paletteInput.removeAttribute("aria-activedescendant");
      return;
    }
    paletteItems.forEach((item, i) => {
      const li = document.createElement("li");
      li.id = `palette-opt-${i}`;
      li.className = "palette-item";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === paletteIndex));
      li.innerHTML = `${HASH_ICON}<span class="palette-label"></span><span class="hint"></span>`;
      li.querySelector(".palette-label").textContent = item.room;
      li.querySelector(".hint").textContent = item.hint;
      li.addEventListener("mousemove", () => { if (paletteIndex !== i) setPaletteIndex(i); });
      li.addEventListener("click", () => choosePaletteItem(i));
      paletteList.appendChild(li);
    });
    paletteInput.setAttribute("aria-activedescendant", `palette-opt-${paletteIndex}`);
  }

  function openPalette() {
    if (!chatIsOpen()) return;
    closeSheets();
    paletteReturnFocus = document.activeElement;
    paletteIndex = 0;
    paletteInput.value = "";
    palette.classList.add("show");
    paletteBackdrop.classList.add("show");
    renderPalette();
    paletteInput.focus();
  }

  function closePalette() {
    palette.classList.remove("show");
    paletteBackdrop.classList.remove("show");
    if (paletteReturnFocus && document.contains(paletteReturnFocus)) paletteReturnFocus.focus();
    paletteReturnFocus = null;
  }

  function choosePaletteItem(i) {
    const item = paletteItems[i];
    if (!item) return;
    closePalette();
    switchRoom(item.room);
  }

  paletteInput.addEventListener("input", () => { paletteIndex = 0; renderPalette(); });
  paletteInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && paletteItems.length) {
      e.preventDefault();
      setPaletteIndex((paletteIndex + 1) % paletteItems.length);
    } else if (e.key === "ArrowUp" && paletteItems.length) {
      e.preventDefault();
      setPaletteIndex((paletteIndex - 1 + paletteItems.length) % paletteItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      choosePaletteItem(paletteIndex);
    } else if (e.key === "Tab") {
      e.preventDefault(); // keep focus inside the dialog
    }
  });
  paletteBackdrop.addEventListener("click", closePalette);
  openPaletteBtn.addEventListener("click", openPalette);
  newRoomBtn.addEventListener("click", openPalette);

  openSidebarBtn.addEventListener("click", () => {
    document.querySelectorAll(".sheet.show").forEach((s) => s.classList.remove("show"));
    chatScreen.classList.add("sidebar-open");
    panelBackdrop.classList.add("show");
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      if (!chatIsOpen()) return;
      e.preventDefault();
      if (palette.classList.contains("show")) closePalette(); else openPalette();
    } else if (e.key === "Escape") {
      if (palette.classList.contains("show")) closePalette();
      else closeSheets();
    }
  });

  if (/Mac|iPhone|iPad/.test(navigator.platform || "")) {
    const kbd = openPaletteBtn.querySelector("kbd");
    if (kbd) kbd.textContent = "\u2318 K";
  }

  // Rejoin automatically after a refresh; otherwise just prefill the form.
  const savedSession = loadSession();
  if (savedSession) {
    usernameInput.value = savedSession.user;
    roomInput.value = savedSession.room;
    logEvent("info", `restoring session: ${savedSession.user} in #${savedSession.room}`);
    connect(savedSession.room, savedSession.user);
  } else {
    // A shared invite link (?room=general) prefills the room so a recipient
    // only has to type their name. Only applies when there's no saved
    // session to restore, which always takes priority.
    try {
      const urlRoom = new URLSearchParams(window.location.search).get("room");
      if (urlRoom && urlRoom.trim()) {
        roomInput.value = urlRoom.trim();
        usernameInput.focus();
      }
    } catch (_) {}
    renderRecentRooms();
    scheduleRoomInfoRefresh();
  }
