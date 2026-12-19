// Light and dark appearance. The chosen mode is "system", "light" or "dark";
// html[data-theme] holds the one in effect, html[data-theme-choice] the choice.
(() => {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const storageKey = "unipath-theme-v1";
  const choices = ["system", "light", "dark"];
  const barColors = { light: "#f5f8f7", dark: "#0d181b" };
  const root = document.documentElement;
  const media = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const copy = {
    Appearance: ["外观", "外觀"],
    System: ["跟随系统", "跟隨系統"],
    Light: ["浅色", "淺色"],
    Dark: ["深色", "深色"],
    "Now light": ["当前为浅色", "目前為淺色"],
    "Now dark": ["当前为深色", "目前為深色"],
  };
  const icons = {
    system: '<circle cx="12" cy="12" r="8.25"/><path d="M12 3.75a8.25 8.25 0 0 1 0 16.5z" fill="currentColor" stroke="none"/>',
    light: '<circle cx="12" cy="12" r="3.75"/><path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.46 5.46l1.41 1.41M17.13 17.13l1.41 1.41M5.46 18.54l1.41-1.41M17.13 6.87l1.41-1.41"/>',
    dark: '<path d="M19.5 14.6A7.9 7.9 0 0 1 9.4 4.5a7.9 7.9 0 1 0 10.1 10.1z"/>',
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  };
  const svg = (name, size) => `<svg class="theme-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;

  let remembered = "system";
  let choice = "system";
  let theme = "light";
  let toggle = null;
  let menu = null;
  let stopWatching = null;

  const valid = value => choices.includes(value) ? value : null;

  function readChoice() {
    try {
      return valid(window.localStorage.getItem(storageKey)) || "system";
    } catch {
      // Storage can be blocked. The choice still lasts for this page.
      return remembered;
    }
  }

  function saveChoice(value) {
    remembered = value;
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      // Keep it for this page only.
    }
  }

  function text(key) {
    const locale = window.UniPathI18n?.locale || root.lang || "en";
    const [simplified, traditional] = copy[key] || [];
    if (/^zh-(Hant|HK|TW|MO)/i.test(locale)) return traditional || key;
    if (/^zh/i.test(locale)) return simplified || key;
    return key;
  }

  function meta(name) {
    let node = document.head?.querySelector(`meta[name="${name}"]`);
    if (!node && document.head) {
      node = document.createElement("meta");
      node.name = name;
      document.head.append(node);
    }
    return node;
  }

  function apply(next) {
    choice = valid(next) || "system";
    theme = choice === "system" ? (media?.matches ? "dark" : "light") : choice;
    const changed = root.dataset.theme !== theme;
    const announce = changed || root.dataset.themeChoice !== choice;
    if (changed && root.dataset.theme) {
      // Swap colors at once instead of animating every control separately.
      root.setAttribute("data-theme-switching", "");
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => root.removeAttribute("data-theme-switching")));
    }
    root.dataset.theme = theme;
    root.dataset.themeChoice = choice;
    const scheme = meta("color-scheme");
    if (scheme) scheme.content = theme;
    const bar = meta("theme-color");
    if (bar) bar.content = barColors[theme];
    label();
    if (announce) window.dispatchEvent(new CustomEvent("unipath:theme", { detail: { theme, choice } }));
  }

  const nameOf = value => text(value === "system" ? "System" : value === "dark" ? "Dark" : "Light");

  function label() {
    if (!toggle) return;
    const current = text(theme === "dark" ? "Now dark" : "Now light");
    const name = nameOf(choice);
    const description = text("Appearance") + (/^zh/i.test(window.UniPathI18n?.locale || root.lang || "") ?
      "：" + name + (choice === "system" ? "（" + current + "）" : "") :
      ": " + name + (choice === "system" ? " (" + current.toLowerCase() + ")" : ""));
    toggle.setAttribute("aria-label", description);
    toggle.title = description;
    if (toggle.dataset.themeIcon !== choice) {
      toggle.dataset.themeIcon = choice;
      toggle.innerHTML = svg(choice, 20);
    }
    if (!menu) return;
    menu.setAttribute("aria-label", text("Appearance"));
    for (const item of menu.querySelectorAll("[data-theme-value]")) {
      const value = item.dataset.themeValue;
      item.setAttribute("aria-checked", String(value === choice));
      item.querySelector(".theme-option-label").textContent = nameOf(value);
      const hint = item.querySelector(".theme-option-hint");
      if (hint) hint.textContent = current;
    }
  }

  function choose(value) {
    const next = valid(value);
    if (!next) return;
    saveChoice(next);
    apply(next);
  }

  /* Menu */

  const items = () => Array.from(menu?.querySelectorAll("[data-theme-value]") || []);
  const isOpen = () => Boolean(menu && !menu.hidden);

  function place() {
    if (!isOpen()) return;
    const anchor = toggle.getBoundingClientRect();
    const view = document.documentElement;
    const pad = 8;
    if (!toggle.isConnected || !anchor.width || anchor.bottom < 0 || anchor.top > view.clientHeight) {
      close(false);
      return;
    }
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    const left = Math.min(Math.max(pad, anchor.right - width), view.clientWidth - width - pad);
    const below = anchor.bottom + 6;
    const top = below + height > view.clientHeight - pad && anchor.top - 6 - height >= pad ? anchor.top - 6 - height : below;
    menu.style.left = Math.max(pad, left) + "px";
    menu.style.top = top + "px";
  }

  function watch() {
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; place(); });
    };
    const outside = event => {
      if (!toggle.contains(event.target) && !menu.contains(event.target)) close(false);
    };
    const leave = event => {
      if (event.relatedTarget && !toggle.contains(event.relatedTarget) && !menu.contains(event.relatedTarget)) close(false);
    };
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    document.addEventListener("pointerdown", outside, true);
    menu.addEventListener("focusout", leave);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
      document.removeEventListener("pointerdown", outside, true);
      menu.removeEventListener("focusout", leave);
    };
  }

  function open(focus = "checked") {
    if (!menu || isOpen()) return;
    label();
    menu.hidden = false;
    if (menu.hasAttribute("popover")) {
      try { menu.showPopover(); } catch { menu.removeAttribute("popover"); }
    }
    toggle.setAttribute("aria-expanded", "true");
    place();
    stopWatching = watch();
    const list = items();
    const target = focus === "last" ? list.at(-1) : focus === "first" ? list[0] : list.find(item => item.getAttribute("aria-checked") === "true") || list[0];
    target?.focus({ preventScroll: true });
  }

  function close(restoreFocus = true) {
    if (!isOpen()) return;
    stopWatching?.();
    stopWatching = null;
    if (menu.hasAttribute("popover") && menu.matches(":popover-open")) menu.hidePopover();
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  function onMenuKey(event) {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const list = items();
    const index = list.indexOf(document.activeElement);
    const move = position => list[(position + list.length) % list.length]?.focus();
    switch (event.key) {
      case "ArrowDown": move(index + 1); break;
      case "ArrowUp": move(index - 1); break;
      case "Home": move(0); break;
      case "End": move(list.length - 1); break;
      case "Escape": close(); event.stopPropagation(); break;
      case "Tab": close(false); return;
      default: {
        if (event.key.length !== 1 || event.key === " ") return;
        const key = event.key.toLocaleLowerCase();
        const match = list.slice(index + 1).concat(list.slice(0, index + 1))
          .find(item => item.textContent.trim().toLocaleLowerCase().startsWith(key));
        if (!match) return;
        match.focus();
      }
    }
    event.preventDefault();
  }

  function onToggleKey(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      open(event.key === "ArrowUp" ? "last" : "checked");
    } else if (event.key === "Escape" && isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  function mount() {
    if (toggle?.isConnected) return;
    const actions = document.querySelector(".topbar-actions");
    if (!actions || document.getElementById("theme-toggle")) return;
    const wrapper = document.createElement("div");
    wrapper.className = "theme-switcher";
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.id = "theme-toggle";
    toggle.className = "theme-toggle";
    toggle.setAttribute("aria-haspopup", "menu");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "theme-menu");
    menu = document.createElement("div");
    menu.id = "theme-menu";
    menu.className = "theme-menu";
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    if (typeof menu.showPopover === "function") {
      menu.setAttribute("popover", "manual");
    }
    menu.innerHTML = choices.map(value => `<button type="button" class="theme-option" role="menuitemradio" tabindex="-1" data-theme-value="${value}" aria-checked="false">
        ${svg(value, 18)}<span class="theme-option-text"><span class="theme-option-label"></span>${value === "system" ? '<span class="theme-option-hint"></span>' : ""}</span>${svg("check", 16).replace('class="theme-icon"', 'class="theme-icon theme-option-check"')}
      </button>`).join("");
    wrapper.append(toggle, menu);
    const language = actions.querySelector(".language-switcher");
    if (language) language.after(wrapper);
    else actions.prepend(wrapper);

    toggle.addEventListener("click", () => (isOpen() ? close() : open()));
    toggle.addEventListener("keydown", onToggleKey);
    menu.addEventListener("keydown", onMenuKey);
    menu.addEventListener("click", event => {
      const item = event.target.closest("[data-theme-value]");
      if (!item) return;
      close();
      choose(item.dataset.themeValue);
    });
    label();
  }

  window.UniPathTheme = {
    get choice() { return choice; },
    get theme() { return theme; },
    set: choose,
  };

  apply(readChoice());
  const followSystem = () => { if (choice === "system") apply("system"); };
  if (media?.addEventListener) media.addEventListener("change", followSystem);
  else media?.addListener?.(followSystem);
  window.addEventListener("storage", event => {
    if (event.key !== storageKey && event.key !== null) return;
    const next = readChoice();
    if (next !== choice) apply(next);
  });
  window.addEventListener("unipath:locale", label);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
