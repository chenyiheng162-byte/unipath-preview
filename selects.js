(() => {
  "use strict";

  const nativeSelector = "select[data-site-select]";
  const widgets = new WeakMap();
  const viewportPadding = 10;
  const anchorGap = 8;
  const preferredMenuWidth = 192;
  const menuHeightLimit = 288;
  let openWidget = null;
  let nextId = 0;

  function findSelects(root) {
    return root.matches?.(nativeSelector) ? [root] : root.querySelectorAll(nativeSelector);
  }

  function element(tag, className) {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  }

  function fieldLabel(select) {
    return select.getAttribute("aria-label") || select.parentElement.querySelector("[data-select-label]")?.textContent.trim() || "";
  }

  function setOptionText(element, option) {
    element.textContent = option?.label || "";
    if (option?.lang) element.lang = option.lang;
    else element.removeAttribute("lang");
  }

  function refresh(widget) {
    const { select, value, trigger, list, choices } = widget;
    setOptionText(value, select.options[select.selectedIndex]);
    if (!trigger) return;
    trigger.value = value.textContent;
    const label = fieldLabel(select);
    trigger.setAttribute("aria-label", label);
    list.setAttribute("aria-label", label);
    trigger.disabled = select.disabled;
    choices.forEach(({ button, index }) => {
      button.setAttribute("aria-selected", String(index === select.selectedIndex));
    });
  }

  function highlight(widget, position) {
    const { trigger, list, enabled } = widget;
    const next = Math.max(0, Math.min(position, enabled.length - 1));
    enabled[widget.active]?.button.removeAttribute("data-active");
    widget.active = next;
    const choice = enabled[next];
    choice.button.setAttribute("data-active", "true");
    trigger.setAttribute("aria-activedescendant", choice.button.id);
    const areaTop = list.getBoundingClientRect().top + list.clientTop;
    const areaBottom = areaTop + list.clientHeight;
    const option = choice.button.getBoundingClientRect();
    if (option.top < areaTop) list.scrollTop -= areaTop - option.top;
    else if (option.bottom > areaBottom) list.scrollTop += option.bottom - areaBottom;
  }

  function placeMenu(widget) {
    const { trigger, list } = widget;
    const anchor = trigger.getBoundingClientRect();
    const visualViewport = window.visualViewport;
    const left = (visualViewport?.offsetLeft ?? 0) + viewportPadding;
    const top = (visualViewport?.offsetTop ?? 0) + viewportPadding;
    const right = left + (visualViewport?.width ?? document.documentElement.clientWidth) - viewportPadding * 2;
    const bottom = top + (visualViewport?.height ?? document.documentElement.clientHeight) - viewportPadding * 2;
    const below = bottom - anchor.bottom - anchorGap;
    const above = anchor.top - top - anchorGap;
    if (!trigger.isConnected || !anchor.width || !anchor.height || right <= left || bottom <= top || Math.max(above, below) <= 2 ||
        anchor.bottom <= top - viewportPadding || anchor.top >= bottom + viewportPadding ||
        anchor.right <= left - viewportPadding || anchor.left >= right + viewportPadding) {
      close(widget);
      return;
    }

    const width = Math.min(Math.max(anchor.width, preferredMenuWidth), right - left);
    list.style.width = width + "px";
    const naturalHeight = Math.min(menuHeightLimit, list.scrollHeight + list.offsetHeight - list.clientHeight);
    const placeAbove = below < naturalHeight && above > below;
    const maxHeight = Math.min(menuHeightLimit, placeAbove ? above : below);
    list.style.maxHeight = maxHeight + "px";
    list.style.left = Math.min(Math.max(anchor.left, left), right - width) + "px";
    const height = list.getBoundingClientRect().height;
    const y = placeAbove ? anchor.top - anchorGap - height : anchor.bottom + anchorGap;
    list.style.top = Math.min(Math.max(y, top), bottom - height) + "px";
  }

  function watchMenu(widget) {
    const viewport = window.visualViewport;
    const dialog = widget.trigger.closest("dialog");
    let frame = 0;
    const schedule = event => {
      if (frame || event?.target === widget.list) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (openWidget === widget) placeMenu(widget);
      });
    };
    const onDialogClose = () => close(widget);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
    observer?.observe(widget.trigger);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule, { passive: true });
    viewport?.addEventListener("resize", schedule);
    dialog?.addEventListener("close", onDialogClose);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      viewport?.removeEventListener("resize", schedule);
      dialog?.removeEventListener("close", onDialogClose);
    };
  }

  function close(widget) {
    if (openWidget !== widget) return;
    openWidget = null;
    widget.stopWatching?.();
    widget.stopWatching = null;
    if (widget.list.hasAttribute("popover") && widget.list.matches(":popover-open")) widget.list.hidePopover();
    widget.list.hidden = true;
    widget.trigger.setAttribute("aria-expanded", "false");
    widget.trigger.removeAttribute("aria-activedescendant");
    widget.enabled[widget.active]?.button.removeAttribute("data-active");
    widget.typed = "";
  }

  function open(widget, position) {
    if (openWidget) close(openWidget);
    openWidget = widget;
    widget.list.hidden = false;
    if (widget.list.hasAttribute("popover")) {
      try {
        widget.list.showPopover();
      } catch {
        widget.list.removeAttribute("popover");
      }
    }
    placeMenu(widget);
    if (openWidget !== widget) return;
    widget.trigger.focus({ preventScroll: true });
    widget.trigger.setAttribute("aria-expanded", "true");
    const selected = widget.enabled.findIndex(choice => choice.index === widget.select.selectedIndex);
    highlight(widget, position ?? selected);
    widget.stopWatching = watchMenu(widget);
  }

  function commit(widget, choice) {
    if (!choice || choice.button.disabled) return;
    const { select, trigger } = widget;
    close(widget);
    trigger.focus({ preventScroll: true });
    if (choice.index === select.selectedIndex) return;
    select.selectedIndex = choice.index;
    refresh(widget);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function searchText(text) {
    return text.normalize("NFD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase();
  }

  function typeAhead(widget, key) {
    if (openWidget !== widget) open(widget);
    if (openWidget !== widget) return;
    const now = Date.now();
    const char = searchText(key);
    if (now - widget.lastTyped > 550) widget.typed = "";
    const repeated = widget.typed === char;
    widget.typed = repeated ? char : widget.typed + char;
    widget.lastTyped = now;
    const start = repeated || widget.typed.length === char.length ? widget.active + 1 : widget.active;
    for (let step = 0; step < widget.enabled.length; step += 1) {
      const position = (start + step) % widget.enabled.length;
      const { index } = widget.enabled[position];
      if (searchText(widget.select.options[index].label).startsWith(widget.typed)) {
        highlight(widget, position);
        break;
      }
    }
  }

  function keydown(widget, event) {
    if (event.isComposing || event.ctrlKey || event.metaKey) return;
    const expanded = openWidget === widget;
    if (event.altKey && event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    switch (event.key) {
      case "ArrowDown":
        if (!expanded) open(widget);
        else if (!event.altKey) highlight(widget, widget.active + 1);
        break;
      case "ArrowUp":
        if (expanded && event.altKey) close(widget);
        else if (!expanded) open(widget, 0);
        else highlight(widget, widget.active - 1);
        break;
      case "Home":
      case "End": {
        const position = event.key === "Home" ? 0 : widget.enabled.length - 1;
        if (expanded) highlight(widget, position);
        else open(widget, position);
        break;
      }
      case "PageUp":
      case "PageDown":
        if (!expanded) return;
        highlight(widget, widget.active + (event.key === "PageUp" ? -10 : 10));
        break;
      case "Enter":
      case " ":
        if (expanded) commit(widget, widget.enabled[widget.active]);
        else open(widget);
        break;
      case "Escape":
        if (!expanded) return;
        close(widget);
        event.stopPropagation();
        break;
      case "Tab":
        close(widget);
        return;
      default:
        if (event.key.length !== 1 || event.altKey) return;
        typeAhead(widget, event.key);
    }
    event.preventDefault();
  }

  function optionButton(option, index, instanceId) {
    const button = element("button", "site-select-option");
    const label = element("span", "site-select-option-label");
    const check = element("span", "site-select-check");
    button.type = "button";
    button.tabIndex = -1;
    button.id = instanceId + "-option-" + index;
    button.disabled = option.disabled || Boolean(option.closest("optgroup[disabled]"));
    button.setAttribute("role", "option");
    check.textContent = "✓";
    check.setAttribute("aria-hidden", "true");
    setOptionText(label, option);
    button.append(label, check);
    return { button, index };
  }

  function enhance(select) {
    if (widgets.has(select) || select.multiple || select.size > 1) return;
    const instanceId = "unipath-select-" + (++nextId);
    const choices = Array.from(select.options, (option, index) => optionButton(option, index, instanceId));
    const enabled = choices.filter(choice => !choice.button.disabled);
    if (!enabled.length) return;

    const single = enabled.length === 1 && enabled[0].index === select.selectedIndex;
    const value = element(single ? "div" : "span", single ? "site-select-value" : "site-select-current");
    const widget = { select, value, choices, enabled, active: -1, typed: "", lastTyped: 0 };

    if (single) {
      select.after(value);
    } else {
      const wrapper = element("div", "site-select");
      const trigger = element("button", "site-select-trigger");
      const list = element("div", "site-select-list");
      trigger.type = "button";
      trigger.setAttribute("role", "combobox");
      trigger.setAttribute("aria-haspopup", "listbox");
      trigger.setAttribute("aria-expanded", "false");
      list.id = instanceId + "-list";
      list.setAttribute("role", "listbox");
      list.hidden = true;
      if (typeof list.showPopover === "function" && typeof list.hidePopover === "function") {
        list.setAttribute("popover", "manual");
        list.addEventListener("toggle", event => {
          if (event.newState === "closed" && !list.matches(":popover-open")) close(widget);
        });
      }
      trigger.setAttribute("aria-controls", list.id);
      trigger.append(value);
      for (const choice of choices) {
        choice.button.addEventListener("click", () => commit(widget, choice));
        list.append(choice.button);
      }
      widget.wrapper = wrapper;
      widget.trigger = trigger;
      widget.list = list;
      wrapper.append(trigger, list);
      trigger.addEventListener("click", () => {
        if (openWidget === widget) close(widget);
        else open(widget);
      });
      trigger.addEventListener("keydown", event => keydown(widget, event));
      select.after(wrapper);
    }

    widgets.set(select, widget);
    refresh(widget);
    select.addEventListener("change", () => refresh(widget));
    select.hidden = true;
  }

  function mount(root = document) {
    if (openWidget && !openWidget.select.isConnected) close(openWidget);
    for (const select of findSelects(root)) enhance(select);
  }

  function sync(root = document) {
    for (const select of findSelects(root)) {
      const widget = widgets.get(select);
      if (!widget) continue;
      close(widget);
      refresh(widget);
    }
  }

  function focus(select, options) {
    if (!select) return;
    const widget = widgets.get(select);
    const target = widget?.trigger || widget?.value || select;
    if (target === widget?.value) target.tabIndex = -1;
    target.focus(options);
  }

  document.addEventListener("click", event => {
    const field = event.target.closest(".field, .filter, .language-switcher");
    if (field && (event.target === field || event.target.hasAttribute("data-select-label"))) {
      const widget = widgets.get(field.querySelector(nativeSelector));
      if (widget?.trigger && !widget.trigger.disabled) {
        widget.trigger.click();
        return;
      }
    }
    if (openWidget && !openWidget.wrapper.contains(event.target)) close(openWidget);
  });

  window.UniPathSelects = { mount, sync, focus };
})();
