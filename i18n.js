(() => {
  "use strict";

  const languageKey = "unipath-language-v1";
  const options = {
    en: "en-US",
    "zh-Hans": "zh-CN",
    "zh-Hant": "zh-HK",
  };
  const shellMessages = {
    "Language": ["界面语言", "介面語言"],
    "Skip to content": ["跳到主要内容", "跳到主要內容"],
    "Workspace sidebar": ["工作区侧栏", "工作區側欄"],
    "Main navigation": ["主导航", "主導覽"],
    "UniPath overview": ["UniPath 首页", "UniPath 首頁"],
    "Workspace settings": ["工作区设置", "工作區設定"],
    "Ranking preferences": ["排序偏好", "排序偏好"],
    "Clear preferences": ["清除偏好", "清除偏好"],
    "Remove {label} preference": ["移除「{label}」偏好", "移除「{label}」偏好"],
    "Saved only": ["仅看已收藏", "只看已收藏"],
    "Preferences change result order. Searching narrows the list.": ["偏好只改变排序，搜索会缩小结果范围。", "偏好只會調整排序，搜尋可縮窄結果範圍。"],
    "No saved schools match your search.": ["没有符合搜索条件的已收藏学校。", "沒有符合搜尋條件的已收藏院校。"],
    "Your shortlist is empty. Save schools to see them here.": ["你的收藏清单还是空的。收藏学校后会显示在这里。", "你的收藏清單暫時是空的。收藏院校後便會在這裏顯示。"],
    "Show all schools": ["显示所有学校", "顯示所有院校"],
    "Removed {title}": ["已删除「{title}」", "已移除「{title}」"],
    "Undo": ["撤销", "復原"],
    "Personal task restored.": ["个人任务已恢复。", "已恢復個人任務。"],
  };

  function fromLanguageTag(tag) {
    try {
      const locale = new Intl.Locale(tag).maximize();
      if (locale.language === "en") return "en";
      if (locale.language === "zh" || locale.language === "yue") {
        return locale.script === "Hant" ? "zh-Hant" : "zh-Hans";
      }
    } catch {
      return undefined;
    }
    return undefined;
  }

  function initialLanguage() {
    try {
      const saved = window.localStorage.getItem(languageKey);
      if (Object.hasOwn(options, saved)) return saved;
    } catch {
      // The workspace still works when the browser blocks storage.
    }
    const preferred = window.navigator.languages || [window.navigator.language];
    return preferred.map(fromLanguageTag).find(Boolean) ?? "en";
  }

  let current = initialLanguage();
  const selector = document.querySelector("#workspace-language");

  function localize(english, simplified, traditional) {
    if (current === "zh-Hans") return simplified ?? english;
    if (current === "zh-Hant") return traditional ?? english;
    return english;
  }

  function t(key, values = {}) {
    const translations = window.UniPathUiMessages;
    const dictionary = Object.hasOwn(shellMessages, key) ? shellMessages : translations;
    const [simplified, traditional] = dictionary && Object.hasOwn(dictionary, key) ? dictionary[key] : [];
    return localize(key, simplified, traditional).replace(/\{(\w+)\}/g, (placeholder, name) =>
      Object.hasOwn(values, name) ? String(values[name]) : placeholder
    );
  }

  function syncShell() {
    document.documentElement.lang = current;
    selector.value = current;
    for (const element of document.querySelectorAll("[data-i18n-text]")) {
      const text = t(element.dataset.i18nText);
      if (element.textContent !== text) element.textContent = text;
    }
    for (const element of document.querySelectorAll("[data-i18n-label]")) {
      element.setAttribute("aria-label", t(element.dataset.i18nLabel));
    }
    window.UniPathSelects.sync(selector.parentElement);
  }

  function setLocale(locale) {
    if (!Object.hasOwn(options, locale) || locale === current) return;
    current = locale;
    try {
      window.localStorage.setItem(languageKey, locale);
    } catch {
      // Keep the selected language for this session.
    }
    syncShell();
    window.dispatchEvent(new Event("unipath:locale"));
  }

  const formatters = Object.fromEntries(Object.entries(options).map(([id, tag]) => [
    id,
    {
      date: new Intl.DateTimeFormat(tag, { dateStyle: "medium" }),
      number: new Intl.NumberFormat(tag),
      percent: new Intl.NumberFormat(tag, { style: "percent", maximumFractionDigits: 0 }),
    },
  ]));

  window.UniPathI18n = {
    get locale() { return current; },
    t,
    localize,
    setLocale,
    date: value => formatters[current].date.format(value),
    number: value => formatters[current].number.format(value),
    percent: value => formatters[current].percent.format(value),
  };

  selector.addEventListener("change", () => setLocale(selector.value));
  window.UniPathSelects.mount(selector.parentElement);
  syncShell();
})();
