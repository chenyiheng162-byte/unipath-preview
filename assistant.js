/* UniPath Qwen assistant: a small chat panel that the page drives through an adapter. */
(() => {
  "use strict";

  const SVG = "http://www.w3.org/2000/svg";
  const MAX_SCOPES = 8;
  const MAX_TURNS = 20;
  const HISTORY_TURNS = 4;
  const SEARCH_LIMIT = 250;
  const CHAT_LIMIT = 800;
  const MAX_PROMPTS = 4;
  const VISIBLE_CARDS = 3;

  const ICONS = {
    spark: [["M12 3.2c.55 4.3 2.7 6.45 7 7-4.3.55-6.45 2.7-7 7-.55-4.3-2.7-6.45-7-7 4.3-.55 6.45-2.7 7-7Z", 1], ["M18.6 15.6c.22 1.55 1 2.33 2.55 2.55-1.55.22-2.33 1-2.55 2.55-.22-1.55-1-2.33-2.55-2.55 1.55-.22 2.33-1 2.55-2.55Z", 1]],
    search: [["M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"], ["M15 15l4.5 4.5"]],
    chat: [["M19.5 11.6c0 3.8-3.4 6.9-7.5 6.9-1 0-2-.18-2.9-.52L5 19.5l1.15-3.3A6.6 6.6 0 0 1 4.5 11.6c0-3.8 3.4-6.9 7.5-6.9s7.5 3.1 7.5 6.9Z"]],
    send: [["M12 19V5.5"], ["M6.5 11 12 5.5l5.5 5.5"]],
    stop: [["M8.5 7.5h7a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z", 1]],
    minimize: [["M6 12h12"]],
    down: [["M6 9.5l6 6 6-6"]],
    trash: [["M5 7h14"], ["M10 7V5h4v2"], ["M7 7l.9 12h8.2L17 7"]],
    copy: [["M9.5 9h8.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"], ["M5.5 15V5.5a1 1 0 0 1 1-1H15"]],
    check: [["M5 12.5l4.5 4.5L19 7.5"]],
    retry: [["M4.5 12a7.5 7.5 0 1 0 2.2-5.3"], ["M4.5 4.5v3.8h3.8"]],
    edit: [["M5 19h3.8L19 8.8 15.2 5 5 15.2V19Z"]],
    latest: [["M12 5v13"], ["M6.5 12.5 12 18l5.5-5.5"]],
  };

  const TEXT = {
    launcher: ["Ask Qwen", "问 Qwen", "問 Qwen"],
    launcherNew: ["Ask Qwen, new reply", "问 Qwen，有新回复", "問 Qwen，有新回覆"],
    panel: ["Qwen assistant", "Qwen 助手", "Qwen 助手"],
    title: ["Qwen", "Qwen", "Qwen"],
    minimize: ["Minimize", "收起", "收起"],
    clear: ["Clear conversation", "清空对话", "清除對話"],
    cleared: ["Conversation cleared.", "对话已清空。", "對話已清除。"],
    undo: ["Undo", "撤销", "復原"],
    emptySearch: ["Describe the schools you want, or ask a question.", "说说你想找什么样的学校，或者直接提问。", "說說你想找怎樣的院校，或直接提問。"],
    emptyChat: ["What would you like to know?", "想了解什么？", "想了解甚麼？"],
    emptyContext: ["Answers take “{label}” into account.", "回答会参考「{label}」。", "回答會參考「{label}」。"],
    tryAsking: ["Try asking", "可以这样问", "可以這樣問"],
    modes: ["What should Qwen do?", "让 Qwen 做什么", "讓 Qwen 做甚麼"],
    modeGeneral: ["Chat", "聊天", "聊天"],
    modePage: ["This page", "问本页", "問本頁"],
    modeFind: ["Schools", "搜院校", "搜院校"],
    emptyGeneral: ["How can I help with your applications?", "关于大学申请，想聊些什么？", "關於大學申請，想聊些甚麼？"],
    emptyGeneralSub: ["Ask about college search, majors, timelines or essays—or use the current page for context.", "专注升学、选校、专业、计划与文书，也可以问当前页面内容。", "專注升學、選校、專業、計劃與文書，也可以問目前頁面內容。"],
    generalPlaceholder: ["Ask about colleges, majors or study plans…", "问问升学、选校、专业或学习规划…", "問問升學、選校、專業或學習規劃…"],
    generalNotice: ["Admissions & study questions only. No page data attached.", "仅限升学与学习相关问题，不附带页面资料。", "僅限升學與學習相關問題，不附帶頁面資料。"],
    searchNotice: ["Only your search is sent. Results update the school list.", "只发送搜索词，搜索会更新院校列表。", "只傳送搜尋字詞，搜尋會更新院校清單。"],
    modeSearch: ["Search schools", "搜院校", "搜院校"],
    modeChat: ["Ask a question", "问问题", "問問題"],
    searchTag: ["School search", "搜院校", "搜院校"],
    placeholderSearch: ["e.g. affordable engineering schools in Canada", "例如：加拿大学费不高的工科院校", "例如：加拿大學費不高的工程院校"],
    placeholderChat: ["Ask about what you're viewing…", "问问与当前页面有关的问题…", "問問與目前頁面有關的問題…"],
    input: ["Message Qwen", "给 Qwen 的消息", "給 Qwen 的訊息"],
    send: ["Send", "发送", "傳送"],
    stop: ["Stop", "停止", "停止"],
    thinking: ["Thinking…", "正在思考…", "正在思考…"],
    searching: ["Searching…", "正在搜索…", "正在搜尋…"],
    you: ["You", "你", "你"],
    stopped: ["Stopped.", "已停止。", "已停止。"],
    interrupted: ["Stopped because you switched pages.", "切换页面时已停止。", "切換頁面時已停止。"],
    failed: ["Qwen couldn't answer this time.", "Qwen 这次没能回答。", "Qwen 這次未能回答。"],
    noAnswer: ["Qwen didn't return an answer.", "Qwen 没有给出回答。", "Qwen 未有提供回答。"],
    retry: ["Retry", "重试", "重試"],
    edit: ["Edit", "修改", "修改"],
    copy: ["Copy", "复制", "複製"],
    copied: ["Copied", "已复制", "已複製"],
    copyFailed: ["Couldn't copy", "复制失败", "未能複製"],
    latest: ["Latest", "回到最新", "回到最新"],
    more: ["Show {n} more", "再显示 {n} 个", "再顯示 {n} 個"],
    replied: ["Qwen replied.", "Qwen 已回复。", "Qwen 已回覆。"],
    conversation: ["Conversation", "对话记录", "對話記錄"],
    offline: ["Qwen isn't connected. Your text will be kept.", "Qwen 尚未连接，你输入的文字会保留。", "Qwen 尚未連線，你輸入的文字會保留。"],
    reconnect: ["Reconnect", "重新连接", "重新連線"],
    connecting: ["Connecting…", "正在连接…", "正在連線…"],
    stillOffline: ["Still can't reach Qwen. Try again in a moment.", "仍然连不上 Qwen，请稍后再试。", "仍然未能連線 Qwen，請稍後再試。"],
    connected: ["Qwen is connected.", "Qwen 已连接。", "Qwen 已連線。"],
    tooLong: ["Too long to send. Shorten it to {n} characters.", "内容太长，请精简到 {n} 字以内。", "內容太長，請精簡至 {n} 字以內。"],
    actionFailed: ["That didn't work. Please try again.", "操作没有成功，请再试一次。", "操作未成功，請再試一次。"],
  };

  const str = value => (typeof value === "string" ? value : value == null ? "" : String(value));
  const clip = (value, max) => str(value).replace(/\r\n?/g, "\n").trim().slice(0, max);
  const list = value => (Array.isArray(value) ? value : []);
  const locale = () => str(window.UniPathI18n?.locale) || document.documentElement.lang || "en";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cleanLocale = value => (/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$/.test(str(value)) ? str(value) : "");

  function tr(key, values = {}) {
    const [english, simplified, traditional] = TEXT[key];
    const localize = window.UniPathI18n?.localize;
    const text = typeof localize === "function" ? localize(english, simplified, traditional) : english;
    return str(text).replace(/\{(\w+)\}/g, (match, name) => (Object.hasOwn(values, name) ? str(values[name]) : match));
  }

  function h(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? "" : str(value));
    }
    for (const child of [].concat(children)) if (child != null && child !== false) node.append(child);
    return node;
  }

  function icon(name) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", "upa-icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    for (const [d, filled] of ICONS[name]) {
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", filled ? "currentColor" : "none");
      path.setAttribute("stroke", filled ? "none" : "currentColor");
      path.setAttribute("stroke-width", "1.8");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.append(path);
    }
    return svg;
  }

  /* Untrusted model text becomes plain DOM: paragraphs, lists, headings, **bold** and `code`. */
  function inline(text) {
    const fragment = document.createDocumentFragment();
    for (const part of text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/)) {
      if (!part) continue;
      if (/^\*\*[^*]+\*\*$/.test(part)) fragment.append(h("strong", { text: part.slice(2, -2) }));
      else if (/^`[^`]+`$/.test(part)) fragment.append(h("code", { text: part.slice(1, -1) }));
      else fragment.append(part);
    }
    return fragment;
  }

  function richText(text) {
    const root = h("div", { class: "upa-reply-body" });
    let paragraph = null;
    let listNode = null;
    const flush = () => { paragraph = null; listNode = null; };
    for (const raw of text.split("\n")) {
      const line = raw.trimEnd();
      const bullet = line.match(/^\s*[-*•·]\s+(.+)$/);
      const ordered = line.match(/^\s*(\d{1,3})[.)、]\s+(.+)$/);
      const heading = line.match(/^\s*#{1,6}\s+(.+)$/);
      if (!line.trim()) { flush(); continue; }
      if (bullet || ordered) {
        const tag = bullet ? "ul" : "ol";
        if (!listNode || listNode.localName !== tag) {
          listNode = h(tag);
          if (ordered && ordered[1] !== "1") listNode.setAttribute("start", ordered[1]);
          root.append(listNode);
          paragraph = null;
        }
        listNode.append(h("li", {}, inline((bullet ? bullet[1] : ordered[2]).trim())));
      } else if (heading) {
        flush();
        root.append(h("p", { class: "upa-h" }, inline(heading[1].replace(/\*\*/g, ""))));
      } else {
        listNode = null;
        if (paragraph) paragraph.append(h("br"));
        else root.append(paragraph = h("p"));
        paragraph.append(inline(line.trim()));
      }
    }
    return root;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = h("textarea", { readonly: true, "aria-hidden": "true" });
      area.style.cssText = "position:fixed;opacity:0;inset:0 auto auto 0";
      area.value = text;
      document.body.append(area);
      area.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch { copied = false; }
      area.remove();
      return copied;
    }
  }

  let instances = 0;

  function create(adapter) {
    if (!adapter || typeof adapter.describe !== "function" || typeof adapter.ask !== "function") {
      throw new TypeError("UniPathAssistant.create needs an adapter with describe() and ask().");
    }
    const uid = `upa-${++instances}`;
    const root = document.documentElement;
    const scopes = new Map();
    const timers = new Set();
    const cleanups = [];
    let active = null;
    let desc = readDescription();
    let state = scopeState(desc.scope);
    let open = false;
    let destroyed = false;
    let suppressed = false;
    let composing = false;
    let compositionEnded = 0;
    let stick = true;
    let unread = false;
    let returnFocus = null;
    let offlineNote = "";
    let reconnecting = false;
    let renderKey = "";
    let closeTimer = 0;
    let animTimer = 0;
    let turnSeq = 0;
    const turnNodes = new Map();

    /* Elements */

    const launcherLabel = h("span", { class: "upa-launcher-label" });
    const launcher = h("button", {
      class: "upa-launcher", type: "button", "data-up-assistant": "launcher", "data-unread": "false",
      "aria-controls": `${uid}-panel`, "aria-expanded": "false", "aria-keyshortcuts": "Alt+J",
    }, [h("span", { class: "upa-launcher-mark", "aria-hidden": "true" }, [icon("spark"), h("span", { class: "upa-launcher-dot" })]), launcherLabel]);

    const scrim = h("div", { class: "upa-scrim", hidden: true, "aria-hidden": "true" });

    const title = h("h2", { class: "upa-title", id: `${uid}-title` });
    const contextText = h("span", { class: "upa-context-text" });
    const context = h("p", { class: "upa-context" }, [h("span", { class: "upa-context-dot", "aria-hidden": "true" }), contextText]);
    const clearButton = h("button", { class: "upa-icon-button", type: "button", "data-upa-fid": "clear" }, icon("trash"));
    const minimizeButton = h("button", { class: "upa-icon-button", type: "button", "data-upa-fid": "minimize" });
    const header = h("header", { class: "upa-head" }, [
      h("span", { class: "upa-mark", "aria-hidden": "true" }, icon("spark")),
      h("div", { class: "upa-titles" }, [title, context]),
      clearButton, minimizeButton,
    ]);

    const log = h("div", { class: "upa-log", tabindex: "0", role: "region" });
    const jump = h("button", { class: "upa-jump", type: "button", hidden: true }, [icon("latest"), h("span")]);
    const scroller = h("div", { class: "upa-scroller" }, [log, jump]);

    const offlineText = h("p");
    const reconnectButton = h("button", { class: "upa-action", type: "button" });
    const offline = h("div", { class: "upa-offline", hidden: true, role: "status" }, [offlineText, reconnectButton]);
    const modeButtons = {
      general: h("button", { class: "upa-mode", type: "button", role: "radio", "data-mode": "general" }, [icon("spark"), h("span")]),
      search: h("button", { class: "upa-mode", type: "button", role: "radio", "data-mode": "search" }, [icon("search"), h("span")]),
      chat: h("button", { class: "upa-mode", type: "button", role: "radio", "data-mode": "chat" }, [icon("chat"), h("span")]),
    };
    const modes = h("div", { class: "upa-modes", role: "radiogroup", hidden: true }, [modeButtons.general, modeButtons.chat, modeButtons.search]);
    const input = h("textarea", {
      class: "upa-input", id: `${uid}-input`, rows: "1", autocomplete: "off", spellcheck: "true",
      "aria-describedby": `${uid}-notice ${uid}-count`,
    });
    const inputLabel = h("label", { class: "upa-sr", for: `${uid}-input` });
    const sendButton = h("button", { class: "upa-send", type: "button", "data-role": "send" });
    const field = h("div", { class: "upa-field" }, [inputLabel, input, sendButton]);
    const notice = h("p", { class: "upa-notice", id: `${uid}-notice` });
    const count = h("span", { class: "upa-count", id: `${uid}-count`, hidden: true });
    const composer = h("form", { class: "upa-composer", novalidate: true }, [offline, modes, field, h("div", { class: "upa-meta" }, [notice, count])]);
    const live = h("div", { class: "upa-sr", "aria-live": "polite", "aria-atomic": "true" });

    const panel = h("section", {
      class: "upa-panel", id: `${uid}-panel`, "data-up-assistant": "panel", role: "dialog", hidden: true,
    }, [header, scroller, composer, live]);

    document.body.append(scrim, launcher, panel);
    const slot=document.getElementById("assistant-slot");
    if(slot){slot.append(launcher);slot.hidden=false;}
    root.setAttribute("data-upa-mounted", "");

    /* Context and per-page conversations */

    function readDescription() {
      let raw = {};
      try { raw = adapter.describe() || {}; } catch { raw = {}; }
      const canSearch = raw.canSearch === true, canGeneral = raw.canGeneral === true;
      const prompt = item => ({
        label: clip(item?.label, 120),
        text: clip(item?.text, 800),
        mode: canGeneral && item?.mode === "general" ? "general" : canSearch && item?.mode === "search" ? "search" : item?.mode === "chat" || !canSearch ? "chat" : null,
      });
      const max = Number.isInteger(raw.maxLength) && raw.maxLength > 0 ? Math.min(raw.maxLength, 4000) : CHAT_LIMIT;
      return {
        scope: clip(raw.scope, 200) || "default",
        label: clip(raw.label, 80),
        placeholder: clip(raw.placeholder, 160),
        notice: clip(raw.notice, 200),
        prompts: list(raw.prompts).map(prompt).filter(item => item.text && item.label).slice(0, MAX_PROMPTS),
        mode: canGeneral ? "general" : canSearch && raw.mode === "search" ? "search" : "chat",
        canSearch,canGeneral,
        enabled: raw.enabled !== false,
        disabledReason: clip(raw.disabledReason, 240),
        maxLength: max,
        promptMode: prompt,
      };
    }

    function scopeState(scope) {
      let entry = scopes.get(scope);
      if (entry) scopes.delete(scope);
      else entry = { scope, turns: [], draft: "", mode: null, scrollTop: 0, stick: true, cleared: null };
      scopes.set(scope, entry);
      for (const key of scopes.keys()) {
        if (scopes.size <= MAX_SCOPES) break;
        if (key !== scope && active?.scope !== key) scopes.delete(key);
      }
      return entry;
    }

    const availableModes = () => desc.canGeneral ? (desc.canSearch ? ["general","chat","search"] : ["general","chat"]) : (desc.canSearch?["search","chat"]:["chat"]);
    const currentMode = () => availableModes().includes(state.mode) ? state.mode : desc.mode;
    function routeDraft(){
      if(state.manualMode||!adapter.route||composing)return;
      const prior=state.turns.findLast(t=>t.state==="done")?.mode;
      const next=adapter.route(input.value,prior);
      state.mode=availableModes().includes(next)?next:null;
    }
    const limitFor = mode => (mode === "search" ? Math.min(SEARCH_LIMIT, desc.maxLength) : desc.maxLength);

    function history(entry, turn) {
      if(turn.freshContext)return [];
      const index = entry.turns.indexOf(turn);
      return entry.turns.slice(0, index < 0 ? entry.turns.length : index)
        .filter(item => item.state === "done" && item.reply?.text && (item.mode==="general")===(turn.mode==="general"))
        .slice(-HISTORY_TURNS)
        .map(item => ({ question: item.question, text: item.reply.text, locale: item.reply.locale || item.locale }));
    }

    function normalizeReply(raw) {
      const reply = raw && typeof raw === "object" ? raw : { text: str(raw) };
      const actions = (items, max) => list(items).map(item => ({
        id: clip(item?.id, 200), label: clip(item?.label, 80), primary: item?.primary === true,
      })).filter(item => item.id && item.label).slice(0, max);
      return {
        text: clip(reply.text, 12000),
        locale: cleanLocale(reply.locale),
        quote: clip(reply.quote, 1200),
        cards: list(reply.cards).map(card => ({
          title: clip(card?.title, 200), meta: clip(card?.meta, 240), detail: clip(card?.detail, 700), actions: actions(card?.actions, 3),
        })).filter(card => card.title).slice(0, 12),
        actions: actions(reply.actions, 4),
        suggestions: list(reply.suggestions).map(desc.promptMode).filter(item => item.text && item.label).slice(0, 3),
      };
    }

    /* Rendering */

    function fid(node, value) { node.setAttribute("data-upa-fid", value); return node; }

    function actionButton(action, key, turn) {
      const button = fid(h("button", { class: "upa-action", type: "button", disabled:!!action.done,"data-primary": action.primary ? "true" : null }, action.label), key);
      button.addEventListener("click", () => runAction(action, button));
      return button;
    }

    function promptButton(item, key, className) {
      const button = fid(h("button", { class: className, type: "button", disabled: !desc.enabled || !!active }, [
        icon(item.mode === "search" ? "search" : item.mode==="general"?"spark":"chat"), h("span", { text: item.label }),
      ]), key);
      button.addEventListener("click", () => send(item.text, item.mode || currentMode(), false));
      return button;
    }

    function renderEmpty() {
      const nodes = [];
      if (state.cleared) {
        const undo = fid(h("button", { class: "upa-action", type: "button" }, tr("undo")), "undo");
        undo.addEventListener("click", undoClear);
        nodes.push(h("div", { class: "upa-cleared" }, [h("span", { text: tr("cleared") }), undo]));
      }
      nodes.push(h("p", { class: "upa-empty-title", text: tr(desc.canGeneral?"emptyGeneral":desc.canSearch ? "emptySearch" : "emptyChat") }));
      if (desc.label) nodes.push(h("p", { class: "upa-empty-sub", text: desc.canGeneral?tr("emptyGeneralSub"):tr("emptyContext", { label: desc.label }) }));
      if (desc.prompts.length) {
        nodes.push(h("ul", { class: "upa-prompts", "aria-label": tr("tryAsking") },
          desc.prompts.map((item, index) => h("li", {}, promptButton(item, `prompt:${index}`, "upa-prompt")))));
      }
      return h("div", { class: "upa-empty" }, nodes);
    }

    function problem(turn, kind, message) {
      const buttons = [];
      const retry = fid(h("button", { class: "upa-action", type: "button", disabled: !desc.enabled }, [icon("retry"), tr("retry")]), `turn:${turn.id}:retry`);
      retry.addEventListener("click", () => retryTurn(turn));
      const edit = fid(h("button", { class: "upa-action", type: "button" }, [icon("edit"), tr("edit")]), `turn:${turn.id}:edit`);
      edit.addEventListener("click", () => editTurn(turn));
      buttons.push(retry, edit);
      return h("div", { class: "upa-problem", "data-kind": kind }, [h("p", { text: message }), h("div", { class: "upa-actions" }, buttons)]);
    }

    function renderReply(turn) {
      const reply = turn.reply;
      const nodes = [h("span", { class: "upa-sr", text: `${tr("title")}:` })];
      if (reply.text) nodes.push(richText(reply.text));
      if (reply.quote) nodes.push(h("blockquote", { class: "upa-quote", text: reply.quote }));
      if (reply.cards.length) {
        const cards = h("ol", { class: "upa-cards" });
        reply.cards.forEach((card, index) => {
          const item = h("li", { class: "upa-card", hidden: index >= VISIBLE_CARDS && !turn.expanded }, [
            h("h3", { class: "upa-card-title", text: card.title }),
            card.meta && h("p", { class: "upa-card-meta", text: card.meta }),
            card.detail && h("p", { class: "upa-card-detail", text: card.detail }),
            card.actions.length && h("div", { class: "upa-actions" },
              card.actions.map((action, n) => actionButton(action, `turn:${turn.id}:card:${index}:${n}`, turn))),
          ]);
          cards.append(item);
        });
        nodes.push(cards);
        const hiddenCount = reply.cards.length - VISIBLE_CARDS;
        if (hiddenCount > 0 && !turn.expanded) {
          const more = fid(h("button", { class: "upa-more", type: "button", text: tr("more", { n: hiddenCount }) }), `turn:${turn.id}:more`);
          more.addEventListener("click", () => {
            turn.expanded = true;
            const first = cards.children[VISIBLE_CARDS];
            for (const item of cards.children) item.hidden = false;
            more.remove();
            const target = first?.querySelector("button") || first;
            if (target === first) first.tabIndex = -1;
            target?.focus();
          });
          nodes.push(more);
        }
      }
      if (reply.actions.length) nodes.push(h("div", { class: "upa-actions" }, reply.actions.map((action, n) => actionButton(action, `turn:${turn.id}:action:${n}`, turn))));
      if (reply.suggestions.length) {
        nodes.push(h("div", { class: "upa-suggestions" }, reply.suggestions.map((item, n) => promptButton(item, `turn:${turn.id}:suggest:${n}`, "upa-chip"))));
      }
      const copy = fid(h("button", { class: "upa-tool", type: "button" }, [icon("copy"), h("span", { text: tr("copy") })]), `turn:${turn.id}:copy`);
      copy.addEventListener("click", () => copyReply(turn, copy));
      const tools = [copy];
      if (!reply.guarded) {
        const retry = fid(h("button", { class: "upa-tool", type: "button" }, [icon("retry"), h("span", { text: tr("retry") })]), `turn:${turn.id}:retry`);
        retry.addEventListener("click", () => { if (!active) run(turn); });
        tools.push(retry);
      }
      nodes.push(h("div", { class: "upa-tools" }, tools));
      return nodes;
    }

    function renderTurn(turn) {
      const user = h("div", { class: "upa-user", lang: turn.locale || null }, [h("span", { class: "upa-sr", text: `${tr("you")}:` })]);
      if (turn.mode === "search") user.append(h("span", { class: "upa-user-mode" }, [icon("search"), tr("searchTag")]));
      user.append(turn.question);
      const reply = h("div", { class: "upa-reply", lang: turn.reply?.locale || null });
      if (turn.state === "pending") {
        reply.append(h("p",{class:"upa-preview",dir:"auto",text:turn.preview||""}));
        reply.append(h("div", { class: "upa-wait" }, [
          h("span", { class: "upa-dots", "aria-hidden": "true" }, [h("i"), h("i"), h("i")]),
          h("span", { class: "upa-wait-text", text: turn.status || tr(turn.mode === "search" ? "searching" : "thinking") }),
        ]));
      } else if (turn.state === "done") {
        reply.append(...renderReply(turn));
      } else if (turn.state === "error") {
        reply.append(problem(turn, "error", turn.error || tr("failed")));
      } else {
        reply.append(problem(turn, "stopped", tr(turn.state === "interrupted" ? "interrupted" : "stopped")));
      }
      const node = h("article", { class: "upa-turn", "data-turn": turn.id, "data-fresh": turn.fresh ? "true" : null }, [user, reply]);
      turn.fresh = false;
      turnNodes.set(turn.id, node);
      return node;
    }

    function focusedId() {
      const focused = document.activeElement;
      return panel.contains(focused) ? focused.closest("[data-upa-fid]")?.getAttribute("data-upa-fid") : null;
    }

    function restoreFocus(id, fallback) {
      if (!id) return;
      const target = panel.querySelector(`[data-upa-fid="${CSS.escape(id)}"]`);
      const next = target && !target.disabled && !target.closest("[hidden]") ? target : fallback;
      next?.focus({ preventScroll: true });
    }

    function renderLog(keepScroll = true) {
      const focus = focusedId();
      const logFocused = document.activeElement === log;
      const top = log.scrollTop;
      turnNodes.clear();
      log.replaceChildren(...(state.turns.length ? state.turns.map(renderTurn) : [renderEmpty()]));
      renderKey = currentRenderKey();
      if (keepScroll) log.scrollTop = top;
      restoreFocus(focus, input);
      if (logFocused) log.focus({ preventScroll: true });
      syncChrome();
    }

    function updateTurn(turn, focusFallback = input) {
      const old = turnNodes.get(turn.id);
      if (!old || !old.isConnected) return null;
      const focus = old.contains(document.activeElement) ? focusedId() : null;
      const next = renderTurn(turn);
      old.replaceWith(next);
      restoreFocus(focus, focusFallback);
      return next;
    }

    function currentRenderKey() {
      return JSON.stringify([locale(), desc.label, desc.prompts, desc.enabled, desc.canSearch, desc.canGeneral, !!active, !!state.cleared]);
    }

    function syncChrome() {
      const mode = currentMode();
      const limit = limitFor(mode);
      const length = input.value.length;
      const over = length > limit;
      launcherLabel.textContent = tr("launcher");
      launcher.setAttribute("aria-label", tr(unread ? "launcherNew" : "launcher"));
      launcher.title = `${tr("launcher")} (Alt+J)`;
      launcher.dataset.unread = String(unread);
      launcher.dataset.offline = String(!desc.enabled);
      panel.setAttribute("aria-label", tr("panel"));
      panel.dataset.online = String(desc.enabled);
      title.textContent = tr("title");
      contextText.textContent = mode==="general"?tr("modeGeneral"):desc.label;
      context.hidden = !desc.label;
      clearButton.hidden = !state.turns.length;
      clearButton.setAttribute("aria-label", tr("clear"));
      clearButton.title = tr("clear");
      swapIcon(minimizeButton, panel.dataset.layout === "sheet" ? "down" : "minimize");
      minimizeButton.setAttribute("aria-label", tr("minimize"));
      minimizeButton.title = `${tr("minimize")} (Esc)`;
      log.setAttribute("aria-label", tr("conversation"));
      jump.lastChild.textContent = tr("latest");

      offline.hidden = desc.enabled;
      offlineText.textContent = offlineNote || desc.disabledReason || tr("offline");
      reconnectButton.hidden = typeof adapter.reconnect !== "function";
      reconnectButton.disabled = reconnecting;
      reconnectButton.textContent = tr(reconnecting ? "connecting" : "reconnect");

      const options=availableModes();
      modes.hidden=options.length<2;
      modes.dataset.count=String(options.length);
      modes.setAttribute("aria-label", tr("modes"));
      const labels=desc.canGeneral?{general:"modeGeneral",chat:"modePage",search:"modeFind"}:{chat:"modeChat",search:"modeSearch"};
      for (const [key, button] of Object.entries(modeButtons)) {
        button.hidden=!options.includes(key);
        if(button.hidden)continue;
        button.lastChild.textContent = tr(labels[key]);
        button.setAttribute("aria-checked", String(key === mode));
        button.tabIndex = key === mode ? 0 : -1;
      }

      const placeholder = mode==="general"?tr("generalPlaceholder"):
        mode==="search"&&desc.placeholder?desc.placeholder:
        !desc.canGeneral&&mode===desc.mode&&desc.placeholder?desc.placeholder:tr(mode==="search"?"placeholderSearch":"placeholderChat");
      if (input.placeholder !== placeholder) input.placeholder = placeholder;
      const maxLength = Math.max(desc.maxLength, desc.canSearch ? SEARCH_LIMIT : 0);
      if (input.maxLength !== maxLength) input.maxLength = maxLength;
      input.enterKeyHint = finePointer() ? "send" : "enter";
      inputLabel.textContent = tr("input");
      input.setAttribute("aria-invalid", String(over));
      field.dataset.over = String(over);
      count.hidden = length < limit * 0.8;
      count.dataset.over = String(over);
      count.textContent = `${length}/${limit}`;
      count.title = over ? tr("tooLong", { n: limit }) : "";
      notice.textContent=mode==="general"?tr("generalNotice"):desc.canGeneral&&mode==="search"?tr("searchNotice"):desc.notice;
      notice.hidden=!notice.textContent;

      const stopping = !!active;
      sendButton.dataset.role = stopping ? "stop" : "send";
      swapIcon(sendButton, stopping ? "stop" : "send");
      sendButton.setAttribute("aria-label", tr(stopping ? "stop" : "send"));
      sendButton.title = tr(stopping ? "stop" : "send");
      sendButton.disabled = !stopping && (!desc.enabled || !input.value.trim() || over);
    }

    function swapIcon(button, name) {
      if (button.dataset.icon === name) return;
      button.dataset.icon = name;
      button.replaceChildren(icon(name));
    }

    function autosize() {
      input.style.height = "auto";
      input.style.height = `${Math.min(input.scrollHeight + 2, 168)}px`;
    }

    function announce(text) {
      live.textContent = "";
      later(() => { live.textContent = text; }, 60);
    }

    function later(fn, ms) {
      const id = window.setTimeout(() => { timers.delete(id); if (!destroyed) fn(); }, ms);
      timers.add(id);
      return id;
    }

    /* Scrolling */

    const distanceFromBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight;

    function onScroll() {
      stick = distanceFromBottom() < 48;
      jump.hidden = stick || !state.turns.length;
    }

    function toBottom(smooth = false) {
      jump.hidden = true;
      log.scrollTo({ top: log.scrollHeight, behavior: smooth && !reducedMotion() ? "smooth" : "instant" });
      stick = true;
    }

    function reveal(node, follow) {
      if (!node || !open) return;
      if (!follow) { jump.hidden = false; return; }
      const offset = node.getBoundingClientRect().top - log.getBoundingClientRect().top;
      if (node.offsetHeight > log.clientHeight - 24) {
        log.scrollTo({ top: log.scrollTop + offset - 12, behavior: "instant" });
      } else toBottom();
    }

    /* Asking */

    function send(text, mode, fromComposer, freshContext=false) {
      const question = clip(text, 4000);
      let sendMode=availableModes().includes(mode)?mode:desc.mode;
      if(desc.canGeneral && fromComposer && sendMode!=="general" && adapter.conversational?.(question) &&
          adapter.route?.(question,state.turns.at(-1)?.mode)==="general")sendMode="general";
      if (!question || active || !desc.enabled || destroyed) return false;
      if (question.length > limitFor(sendMode)) return false;
      if (state.cleared) dropCleared();
      if(!fromComposer && !input.value){state.mode=desc.canGeneral?null:sendMode;state.manualMode=false;}
      const turn = { id: ++turnSeq, question, mode: sendMode, freshContext, locale: locale(), state: "pending", reply: null, error: "", status: "", fresh: true };
      state.turns.push(turn);
      while (state.turns.length > MAX_TURNS) state.turns.shift();
      if (fromComposer) {
        input.value = "";
        state.draft = "";
        state.manualMode = false;
        if(desc.canGeneral)state.mode=null;
        autosize();
      }
      if (log.querySelector(".upa-empty")) log.replaceChildren();
      for (const node of log.querySelectorAll(".upa-turn")) if (!state.turns.some(item => String(item.id) === node.dataset.turn)) node.remove();
      log.append(renderTurn(turn));
      toBottom();
      run(turn);
      if (!fromComposer && open) input.focus({ preventScroll: true });
      return true;
    }

    async function run(turn) {
      const entry = state;
      const controller = new AbortController();
      const job = { turn, scope: entry.scope, entry, controller, reason: "" };
      active = job;
      turn.state = "pending";
      turn.status = "";
      turn.error = "";
      turn.started=Date.now();
      turn.reply = null;
      turn.preview = "";
      syncBusy();
      const onStatus = text => {
        if (active !== job || controller.signal.aborted) return;
        turn.status = clip(text, 120);
        const label = turnNodes.get(turn.id)?.querySelector(".upa-wait-text");
        if (label && entry === state) label.textContent = turn.status || tr(turn.mode === "search" ? "searching" : "thinking");
        if (stick && entry === state) toBottom();
      };
      function elapsed(){
        if(active!==job || controller.signal.aborted || destroyed)return;
        const label=turnNodes.get(turn.id)?.querySelector(".upa-wait-text");
        if(label && entry===state)label.textContent=(turn.status||tr(turn.mode==="search"?"searching":"thinking"))+" · "+Math.floor((Date.now()-turn.started)/1000)+(locale().startsWith("zh")?" 秒":"s");
        later(elapsed,1000);
      }
      later(elapsed,4000);
      const onPreview = value => {
        if (active !== job || controller.signal.aborted || entry !== state) return;
        const text=clip(value,1600);
        if(!text || turn.preview===text)return;
        turn.preview=text;
        const prefix=turnNodes.get(turn.id)?.querySelector(".upa-preview");
        if(prefix)prefix.textContent=text;
        if(stick)toBottom();
      };
      let result;
      let failure;
      const guarded = window.UniPathIntent?.guard?.(turn.question, turn.locale, { strictTopic: turn.mode === "general" });
      if (guarded) {
        active = null;
        turn.state = "done";
        turn.reply = { ...normalizeReply({ text: guarded.text, locale: turn.locale }), guarded: guarded.reason };
        finish(job);
        return;
      }
      try {
        result = await adapter.ask({
          text: turn.question, scope: job.scope, mode: turn.mode, history: history(entry, turn), signal: controller.signal, onStatus, onPreview,
        });
      } catch (error) {
        failure = error || new Error("Failed");
      }
      if (job.reason || destroyed || active !== job) return;
      active = null;
      if (controller.signal.aborted || failure?.name === "AbortError") {
        turn.state = "stopped";
      } else if (failure) {
        turn.state = "error";
        turn.error = localizeError(failure);
      } else {
        const reply = normalizeReply(result);
        if (reply.text || reply.cards.length || reply.actions.length) {
          turn.state = "done";
          turn.reply = reply;
        } else {
          turn.state = "error";
          turn.error = tr("noAnswer");
        }
      }
      finish(job);
    }

    function finish(job) {
      const visible = job.entry === state;
      const top = log.scrollTop;
      const follow = visible && distanceFromBottom() < 48;
      const node = visible ? updateTurn(job.turn) : null;
      syncBusy();
      if (!visible) return;
      if (!follow) log.scrollTo({top,behavior:"instant"});
      reveal(node, follow);
      if (!open || suppressed) {
        unread = job.turn.state === "done";
        syncChrome();
      }
      if (job.turn.state === "done") announce(`${tr("replied")} ${job.turn.reply.text.slice(0, 360)}`);
      else announce(job.turn.state === "error" ? job.turn.error : tr("stopped"));
    }

    function localizeError(error) {
      if (typeof adapter.error === "function") {
        try {
          const message = clip(adapter.error(error), 300);
          if (message) return message;
        } catch {
          // Fall back to the generic message below.
        }
      }
      return tr("failed");
    }

    function abort(reason) {
      const job = active;
      if (!job) return;
      job.reason = reason;
      active = null;
      job.turn.state = reason;
      job.controller.abort();
      if (job.entry === state) updateTurn(job.turn);
      syncBusy();
      if (reason === "stopped") announce(tr("stopped"));
    }

    function syncBusy() {
      for (const button of log.querySelectorAll(".upa-prompt, .upa-chip")) button.disabled = !desc.enabled || !!active;
      for (const button of log.querySelectorAll('[data-upa-fid$=":retry"]')) button.disabled = !desc.enabled || !!active;
      renderKey = currentRenderKey();
      syncChrome();
    }

    function retryTurn(turn) {
      if (active || !desc.enabled) return;
      if (state.turns.at(-1) === turn) {
        Object.assign(turn, { state: "pending", status: "", error: "", reply: null, fresh: false });
        updateTurn(turn);
        run(turn);
        input.focus({ preventScroll: true });
        if (stick) toBottom();
      } else send(turn.question, turn.mode, false);
    }

    function editTurn(turn) {
      if (state.turns.at(-1) === turn && turn.state !== "done" && turn.state !== "pending") {
        state.turns.pop();
        turnNodes.get(turn.id)?.remove();
        if (!state.turns.length) renderLog(false);
      }
      if (availableModes().includes(turn.mode)){state.mode=turn.mode;state.manualMode=true;}
      setDraft(turn.question);
      input.focus();
    }

    async function runAction(action, button) {
      if (typeof adapter.runAction !== "function" || button.dataset.busy === "true") return;
      const scope = desc.scope;
      button.dataset.busy = "true";
      button.setAttribute("aria-busy", "true");
      try {
        const update=await adapter.runAction(action.id);
        if(update?.done && typeof update.label==="string"){
          action.label=clip(update.label,80);
          action.done=true;
          announce(action.label);
          button.textContent=action.label;
          button.disabled=true;
        }
      } catch {
        if (button.isConnected) {
          const note = h("p", { class: "upa-problem", role: "alert", text: tr("actionFailed") });
          button.closest(".upa-actions")?.after(note);
          later(() => note.remove(), 5000);
        }
      } finally {
        button.removeAttribute("data-busy");
        button.removeAttribute("aria-busy");
      }
      if (destroyed) return;
      refresh();
      if (open && panel.dataset.layout !== "dock" && desc.scope !== scope) close({ restore: false });
    }

    async function copyReply(turn, button) {
      const reply = turn.reply;
      const parts = [reply.text, reply.quote && `“${reply.quote}”`, ...reply.cards.map(card => [card.title, card.meta, card.detail].filter(Boolean).join("\n"))];
      const ok = await copyText(parts.filter(Boolean).join("\n\n"));
      if (!button.isConnected) return;
      button.dataset.done = String(ok);
      button.replaceChildren(icon(ok ? "check" : "copy"), h("span", { text: tr(ok ? "copied" : "copyFailed") }));
      announce(tr(ok ? "copied" : "copyFailed"));
      later(() => {
        if (!button.isConnected) return;
        button.removeAttribute("data-done");
        button.replaceChildren(icon("copy"), h("span", { text: tr("copy") }));
      }, 1800);
    }

    function clearConversation() {
      if (!state.turns.length) return;
      if (active?.entry === state) abort("stopped");
      const entry = state;
      dropCleared();
      entry.cleared = { turns: entry.turns, timer: later(() => { if (entry.cleared) { entry.cleared = null; if (entry === state && !entry.turns.length) renderLog(); } }, 8000) };
      entry.turns = [];
      renderLog(false);
      panel.querySelector('[data-upa-fid="undo"]')?.focus();
      announce(tr("cleared"));
    }

    function dropCleared() {
      if (!state.cleared) return;
      window.clearTimeout(state.cleared.timer);
      timers.delete(state.cleared.timer);
      state.cleared = null;
    }

    function undoClear() {
      const saved = state.cleared;
      if (!saved) return;
      dropCleared();
      state.turns = saved.turns.concat(state.turns).slice(-MAX_TURNS);
      renderLog(false);
      toBottom();
      input.focus({ preventScroll: true });
    }

    /* Composer */

    function setDraft(text) {
      input.value = str(text).slice(0, input.maxLength > 0 ? input.maxLength : 4000);
      state.draft = input.value;
      autosize();
      syncChrome();
      input.setSelectionRange(input.value.length, input.value.length);
    }

    function setMode(mode, focusInput) {
      if (!availableModes().includes(mode))return;
      state.mode = mode;
      state.manualMode = true;
      syncChrome();
      if (focusInput) input.focus({ preventScroll: true });
      else modeButtons[mode].focus();
    }

    function submit() {
      if (active) return;
      if (!desc.enabled) {
        offline.animate?.([{ transform: "translateX(0)" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "translateX(0)" }], { duration: reducedMotion() ? 0 : 220 });
        return;
      }
      routeDraft();
      send(input.value, currentMode(), true);
    }

    function onKeydown(event) {
      if (event.key !== "Enter" && event.key !== "ArrowUp") return;
      if (event.isComposing || composing || event.keyCode === 229 || performance.now() - compositionEnded < 40) return;
      if (event.key === "ArrowUp") {
        if (input.value) return;
        const last = state.turns.at(-1);
        if (last) { event.preventDefault(); setDraft(last.question); }
        return;
      }
      const forced = event.ctrlKey || event.metaKey;
      if (event.shiftKey || event.altKey || (!forced && !finePointer())) return;
      event.preventDefault();
      submit();
    }

    async function reconnect() {
      if (reconnecting || typeof adapter.reconnect !== "function") return;
      reconnecting = true;
      offlineNote = "";
      const hadFocus = document.activeElement === reconnectButton;
      syncChrome();
      let ok = false;
      try { ok = (await adapter.reconnect()) === true; } catch { ok = false; }
      if (destroyed) return;
      reconnecting = false;
      refresh();
      if (ok && desc.enabled) {
        announce(tr("connected"));
        if (hadFocus) input.focus({ preventScroll: true });
      } else {
        offlineNote = tr("stillOffline");
        syncChrome();
        announce(offlineNote);
        if (hadFocus) reconnectButton.focus();
      }
    }

    /* Visibility, layout and page integration */

    const queries = { sheet: window.matchMedia("(max-width: 760px)"), dock: window.matchMedia("(min-width: 1024px)") };
    const layout = () => (queries.sheet.matches ? "sheet" : queries.dock.matches ? "dock" : "float");

    function modalOpen() {
      return [...document.querySelectorAll("dialog[open], [aria-modal='true']")].some(node => {
        if (panel.contains(node)) return false;
        if (node.localName === "dialog") return true;
        return !node.hidden && node.getClientRects().length > 0;
      });
    }

    function applyVisibility() {
      if (destroyed) return;
      const mode = layout();
      if (panel.dataset.layout !== mode) {
        panel.dataset.layout = mode;
        syncChrome();
      }
      const showPanel = open && (!suppressed || (mode === "dock" && !panel.hidden));
      launcher.hidden = open || suppressed;
      launcher.setAttribute("aria-expanded", String(open));
      if (!closeTimer) panel.hidden = !showPanel;
      panel.inert = suppressed;
      panel.dataset.inert = String(suppressed);
      panel.setAttribute("aria-modal", String(mode !== "dock"));
      scrim.hidden = !(showPanel && mode !== "dock");
      if (showPanel) root.setAttribute("data-upa-layout", mode);
      else root.removeAttribute("data-upa-layout");
    }

    function checkModals() {
      const next = modalOpen();
      if (next === suppressed) return;
      suppressed = next;
      applyVisibility();
      if (!suppressed && open && pendingFocus) {
        pendingFocus = false;
        input.focus({ preventScroll: true });
      }
    }

    let pendingFocus = false;
    let modalFrame = 0;
    const modalObserver = new MutationObserver(() => {
      if (modalFrame) return;
      modalFrame = window.requestAnimationFrame(() => { modalFrame = 0; checkModals(); });
    });
    modalObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "aria-modal", "hidden"] });

    function show(focus) {
      window.clearTimeout(closeTimer);
      closeTimer = 0;
      const wasOpen = open;
      open = true;
      unread = false;
      if (!wasOpen) {
        const focused = document.activeElement;
        returnFocus = focused && focused !== document.body && !panel.contains(focused) && focused !== launcher ? focused : null;
        panel.dataset.anim = "in";
        window.clearTimeout(animTimer);
        animTimer = later(() => panel.removeAttribute("data-anim"), 320);
      }
      applyVisibility();
      syncChrome();
      autosize();
      if (!wasOpen) {
        if (state.stick) toBottom();
        else log.scrollTop = state.scrollTop;
      }
      if (focus) {
        if (suppressed) pendingFocus = true;
        else input.focus({ preventScroll: true });
      }
    }

    function close({ restore = true } = {}) {
      if (!open) return;
      const hadFocus = panel.contains(document.activeElement);
      state.scrollTop = log.scrollTop;
      state.stick = stick;
      open = false;
      pendingFocus = false;
      const animate = !reducedMotion() && panel.dataset.layout !== "dock" && !panel.hidden;
      if (animate) {
        panel.dataset.anim = "out";
        closeTimer = later(() => {
          closeTimer = 0;
          panel.removeAttribute("data-anim");
          applyVisibility();
        }, 150);
      }
      applyVisibility();
      if (hadFocus && restore) {
        const target = returnFocus?.isConnected && !returnFocus.closest("[hidden], [inert]") ? returnFocus : launcher;
        target.focus({ preventScroll: true });
      }
      returnFocus = null;
    }

    function trapFocus(event) {
      if (event.key !== "Tab" || panel.dataset.layout === "dock") return;
      const items = [...panel.querySelectorAll("button, textarea, [tabindex='0']")].filter(node => !node.disabled && node.getClientRects().length && !node.closest("[hidden]"));
      if (!items.length) return;
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }

    function syncViewport() {
      const viewport = window.visualViewport;
      if (!viewport) return;
      const keyboard = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
      panel.style.setProperty("--upa-kb", `${keyboard}px`);
      panel.style.setProperty("--upa-vvh", `${Math.round(viewport.height)}px`);
      panel.dataset.keyboard = String(keyboard > 80);
      if (keyboard > 80 && open && stick) toBottom();
    }

    let toastNode = null;
    let toastObserver = null;
    let toastResize = null;
    function watchToast() {
      toastNode = document.getElementById("workspace-toast") || document.querySelector(".toast");
      if (!toastNode) return;
      const measure = () => {
        const height = toastNode.isConnected ? toastNode.getBoundingClientRect().height : 0;
        launcher.style.setProperty("--upa-toast-lift", `${height ? Math.ceil(height + 10) : 0}px`);
      };
      toastObserver = new MutationObserver(measure);
      toastObserver.observe(toastNode, { childList: true, characterData: true, subtree: true, attributes: true });
      if (typeof ResizeObserver === "function") {
        toastResize = new ResizeObserver(measure);
        toastResize.observe(toastNode);
      }
      measure();
    }

    function listen(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      cleanups.push(() => target.removeEventListener(type, handler, options));
    }

    listen(launcher, "click", () => show(true));
    listen(scrim, "click", () => close());
    listen(clearButton, "click", clearConversation);
    listen(minimizeButton, "click", () => close());
    listen(jump, "click", () => toBottom(true));
    listen(log, "scroll", onScroll, { passive: true });
    listen(reconnectButton, "click", reconnect);
    listen(composer, "submit", event => { event.preventDefault(); submit(); });
    listen(sendButton, "click", () => (active ? abort("stopped") : submit()));
    listen(input, "input", () => {
      state.draft = input.value;
      routeDraft();
      autosize();syncChrome();
    });
    listen(input, "keydown", onKeydown);
    listen(input, "compositionstart", () => { composing = true; });
    listen(input, "compositionend", () => { composing = false; compositionEnded = performance.now();routeDraft();syncChrome(); });
    for (const [key, button] of Object.entries(modeButtons)) {
      listen(button, "click", event => setMode(key, event.detail > 0));
      listen(button, "keydown", event => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const options=availableModes(),d=["ArrowLeft","ArrowUp"].includes(event.key)?-1:1;
        setMode(options[(options.indexOf(key)+d+options.length)%options.length],false);
      });
    }
    listen(panel, "keydown", event => {
      trapFocus(event);
      if (event.key === "Escape" && !event.isComposing && !composing) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    });
    listen(document, "keydown", event => {
      if(event.key==="Escape" && open && !suppressed && !event.defaultPrevented && !event.isComposing &&
          !event.target.closest?.("input,textarea,select,dialog,[role=listbox],[aria-expanded=true]")){
        event.preventDefault();close();return;
      }
      if (!event.altKey || event.ctrlKey || event.metaKey || event.code !== "KeyJ" || event.isComposing) return;
      if (suppressed) return;
      event.preventDefault();
      if (!open) show(true);
      else if (panel.contains(document.activeElement)) close();
      else input.focus();
    });
    listen(window, "unipath:locale", () => refresh());
    for (const query of Object.values(queries)) listen(query, "change", applyVisibility);
    listen(window, "resize", syncViewport, { passive: true });
    if (window.visualViewport) {
      listen(window.visualViewport, "resize", syncViewport, { passive: true });
      listen(window.visualViewport, "scroll", syncViewport, { passive: true });
    }

    /* Public API */

    function refresh() {
      if (destroyed) return;
      const previous = desc;
      desc = readDescription();
      if (desc.scope !== previous.scope) {
        state.scrollTop = log.scrollTop;
        state.stick = stick;
        if (active) abort("interrupted");
        state = scopeState(desc.scope);
        offlineNote = desc.enabled ? "" : offlineNote;
        input.value = state.draft;
        autosize();
        renderLog(false);
        stick = state.stick;
        if (stick) toBottom();
        else log.scrollTop = state.scrollTop;
        onScroll();
      } else if (currentRenderKey() !== renderKey) {
        if (desc.enabled) offlineNote = "";
        renderLog(true);
      } else {
        if (desc.enabled) offlineNote = "";
        syncChrome();
      }
      applyVisibility();
    }

    function openPanel(options = {}) {
      if (destroyed) return;
      refresh();
      if (availableModes().includes(options?.mode)) {
        state.mode = options.mode;state.manualMode=!options.automatic;
      }
      if (options && typeof options.draft === "string") setDraft(options.draft);
      else syncChrome();
      show(true);
    }

    function reset() {
      if (destroyed) return;
      if (active) {
        active.reason = "stopped";
        active.controller.abort();
        active = null;
      }
      for (const entry of scopes.values()) if (entry.cleared) window.clearTimeout(entry.cleared.timer);
      scopes.clear();
      desc = readDescription();
      state = scopeState(desc.scope);
      unread = false;
      offlineNote = "";
      input.value = "";
      autosize();
      renderLog(false);
      stick = true;
      jump.hidden = true;
      applyVisibility();
    }

    function destroy() {
      if (destroyed) return;
      if (active) {
        active.reason = "stopped";
        active.controller.abort();
        active = null;
      }
      destroyed = true;
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      window.cancelAnimationFrame(modalFrame);
      modalObserver.disconnect();
      toastObserver?.disconnect();
      toastResize?.disconnect();
      for (const cleanup of cleanups.splice(0)) cleanup();
      scopes.clear();
      const hadFocus = panel.contains(document.activeElement) || document.activeElement === launcher;
      launcher.remove();
      if(slot)slot.hidden=true;
      panel.remove();
      scrim.remove();
      if (!document.querySelector("[data-up-assistant]")) {
        root.removeAttribute("data-upa-layout");
        root.removeAttribute("data-upa-mounted");
      }
      if (hadFocus) document.querySelector("#page-content, main")?.focus?.({ preventScroll: true });
    }

    panel.dataset.layout = layout();
    renderLog(false);
    watchToast();
    syncViewport();
    suppressed = modalOpen();
    applyVisibility();

    function fromSearchBar(text){
      if(!desc.canGeneral||destroyed||active)return false;
      openPanel();
      return send(text,"general",false,true);
    }

    return Object.freeze({ refresh, open: openPanel, fromSearchBar, close: () => close(), reset, destroy });
  }

  window.UniPathAssistant = Object.freeze({ create });
})();
