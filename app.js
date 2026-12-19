(async () => {
  "use strict";

  const i18n = window.UniPathI18n;
  const { t } = i18n;
  const selects = window.UniPathSelects;
  const catalog = window.Admissions;
  const plans = window.UniPathSchoolPlans;
  // A very old cached directory bundle cannot restore a worldwide workspace.
  // Stop before touching storage, and offer an explicit retry after propagation.
  const deferred=window.UniPathDirectoryLoad;
  let cannotLoad=!catalog?.withPersonal || (!window.UniPathWorld?.catalog && !window.UniPathWorld?.deferred);
  if(!cannotLoad && deferred?.storedRecords() && !catalog.ready){
    const panel=document.querySelector("#page-content");
    panel.setAttribute("aria-busy","true");
    panel.textContent=i18n.localize("Loading your saved schools…","正在读取你保存的院校…","正在讀取你儲存的院校…");
    try{await catalog.ensureDirectory();}catch{cannotLoad=true;}
    panel.removeAttribute("aria-busy");
  }
  if(cannotLoad){
    const panel=document.querySelector("#page-content");
    const title=document.createElement("h1"), retry=document.createElement("button");
    title.textContent=i18n.localize("The school directory is still loading","院校目录尚未加载完成","院校目錄尚未載入完成");
    retry.className="button button-dark";
    retry.textContent=i18n.localize("Reload directory","重新加载目录","重新載入目錄");
    retry.addEventListener("click",()=>location.reload());
    panel.replaceChildren(title,retry);
    return;
  }
  const schoolCount = catalog.size ?? catalog.schools.length;
  const pathways=window.UniPathRoutes;
  const worldListings = catalog.worldSize ?? catalog.schools.filter(s=>s.worldDirectory).length;
  const countsByCountry = catalog.counts ?? catalog.schools.reduce((map,s)=>{
    map[s.country]=(map[s.country] || 0)+1;
    return map;
  },{});
  const directoryReady=()=>catalog.ready !== false;
  const destinations = window.UniPathDestinations;
  const listedDestinations = Object.keys(countsByCountry).length;
  // Large directories wait for a pause in typing before searching every record.
  const searchDelay = schoolCount > 5000 ? 180 : 0;
  const schoolResources = window.UniPathSchoolResources;
  const applicationGuide = window.UniPathApplicationGuide;
  const internationalPaths = window.UniPathInternationalPaths;
  const comparison = window.UniPathComparison;
  const coach = window.EssayCoach;
  const schoolEdition = document.documentElement.dataset.mode === "school";
  const isFile = window.location.protocol === "file:";
  const canConnect = !schoolEdition && Boolean(window.UniPathQwen);
  const main = document.querySelector("#page-content");
  const dialog = document.querySelector("#workspace-dialog");
  const toast = document.querySelector("#workspace-toast");
  const W = window.UniPathWorkspace;
  const storageKey = "unipath-workspace-v2";
  const backupFormat = "unipath-workspace";
  const backupVersion = 2;

  const pages = { overview: "Overview", schools: "Find schools", compare: "Compare schools", majors: "Explore majors", essay: "Essay coach", plan: "Application plan" };
  const settingNames = { urban: "Urban", suburban: "Suburban", "college-town": "College town", town:"Town", rural:"Rural" };
  const typeNames = { public: "Public", private: "Private" };
  const habitNames = catalog.habitOptions;
  const rankingFields = ["major", "region", "setting", "type", "habit"];
  const criterionNames = { major: "Academic area", region: "Location", setting: "Campus setting", type: "School type", habit: "Study & campus habits" };
  const criterionStatuses = { matched: "Matches", different: "Different", unknown: "Check program directory", listed: "Field listed · check specific program" };
  const yearNames = { "9": "Grade 9", "10": "Grade 10", "11": "Grade 11", "12": "Grade 12", other: "Other / gap year" };
  const englishNavLabels = {
    overview: '<span class="nav-label-wide">Overview</span><span class="nav-label-compact">Home</span>',
    schools: '<span class="nav-label-wide">Find </span>schools',
    majors: '<span class="nav-label-wide">Explore </span>majors',
    essay: 'Essay<span class="nav-label-wide"> coach</span>',
    plan: '<span class="nav-label-wide">Application </span>plan',
  };
  const outlinePrompts = [
    { id: "motivation", label: "What draws you to this subject?", prompt: "Start with a particular question or experience that made you curious." },
    { id: "preparation", label: "How have you prepared?", prompt: "Describe a course, project, reading, or investigation and what you learned." },
    { id: "experience", label: "What have you done outside class?", prompt: "Pick one experience and recall your role, an action you took, and what changed." },
  ];

  let storageAvailable = true;
  let lastStored=null,storageChanged=false,unsaved=false;
  let readError = false;
  let state = loadState();
  catalog.usePersonal(state.personalSchools);
  function defaultFilters() {
    return {...Object.fromEntries(rankingFields.map(key=>[key,state.profile[key] || ""])),query:"",programQuery:""};
  }
  let filters = defaultFilters();
  let destination = "";
  let worldOpen = false;
  let worldMany = false;
  let guideDestination = "";
  const requiredPreferences = new Set();
  const facts = window.UniPathFacts;
  let withinBudgetOnly = false;
  let removedTask = null;
  let essayTab = "draft";
  let planTab = "checklist";
  let hideCompleted=false;
  let localFeedback = null;
  let essayFeedbackDraft = "";
  let essayFeedbackPrompt = "";
  let activePage = "";
  let assistant=null;
  let toastTimer,toastPage="";
  let dialogContext = null;
  let deadlineFocus = "";

  function isRecord(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value));
  }

  const validDate = W.validDate;
  function textField(value, limit) {
    return typeof value === "string" ? value.slice(0, limit) : "";
  }

  function majorNames() {
    return Object.fromEntries(catalog.majors.map(major => [major.id, major.name]));
  }

  function normalizeWorkspace(value) {
    const stored = isRecord(value) ? value : {};
    const schools=window.UniPathPersonalSchools.normalize(stored.personalSchools);
    return catalog.withPersonal(schools,()=>{
      const result=normalizeKnownSchools(stored);
      if(schools.length)result.personalSchools=schools;
      return result;
    });
  }
  function normalizeKnownSchools(stored) {
    const preferences = isRecord(stored.profile) ? stored.profile : {};
    const profileOptions = { year: yearNames, major: majorNames(), region: catalog.locationOptions, setting: settingNames, type: typeNames, habit: habitNames };
    const profile = Object.fromEntries(Object.entries(profileOptions).map(([key, options]) => [
      key, typeof preferences[key] === "string" && Object.hasOwn(options, preferences[key]) ? preferences[key] : "",
    ]));
    const saved = Array.isArray(stored.saved)
      ? [...new Set(stored.saved.filter(id => typeof id === "string" && catalog.getSchool(id)))]
      : [];
    // Retain teammate-owned profile extensions on disk. Model context is allow-listed below.
    const core = window.UniPathProfileCore.normalize({...preferences, ...profile});
    if (Array.isArray(preferences.destinations)) core.destinations = validDestinations(preferences.destinations);
    return W.normalize(stored,core,saved);
  }

  // Any region in the catalog's destination list, in the student's order, up to six.
  function validDestinations(list) {
    const known = catalog.countryOptions;
    return [...new Set((Array.isArray(list) ? list : []).filter(code => typeof code === "string" && Object.hasOwn(known, code)))].slice(0, 6);
  }

  function loadState() {
    let stored;
    try {
      lastStored=window.localStorage.getItem(storageKey);
      stored = lastStored ?? window.localStorage.getItem("unipath-workspace-v1");
    } catch {
      storageAvailable = false;
    }
    try {
      if (stored == null) return normalizeWorkspace(null);
      const data = JSON.parse(stored);
      if (!isRecord(data)) throw new Error("Invalid workspace");
      if (data.version === 2 && (!Array.isArray(data.essays) || !data.essays.length || !Array.isArray(data.applications))) throw new Error("Incomplete workspace");
      return normalizeWorkspace(data);
    } catch {
      // Preserve a damaged local copy before the next save. Never overwrite it if archiving fails.
      readError = true;
      return normalizeWorkspace(null);
    }
  }

  function storageLabel() {
    if(storageChanged)return L("Another tab has changes","其他页面有更新","其他分頁有更新");
    return t(storageAvailable ? "Stored in this browser" : "Storage unavailable in this tab");
  }

  function showStorageStatus(){
    updateModelIndicator();
    const status = document.querySelector("#essay-storage");
    if(status)status.textContent=storageLabel();
    const show=storageChanged || unsaved;
    let bar=main.querySelector("#workspace-warning");
    if(!show){bar?.remove();return;}
    if(!bar){
      bar=document.createElement("section");bar.className="workspace-warning";bar.id="workspace-warning";
      bar.setAttribute("role","status");
      main.prepend(bar);
    }
    const key=[storageChanged,unsaved,i18n.locale].join("/");
    if(bar.dataset.key===key)return;
    bar.dataset.key=key;
    const title=unsaved?L("This tab has unsaved changes","本页有改动尚未保存","本頁有改動尚未儲存"):
        L("This workspace changed in another tab","另一页面更新了工作区","另一分頁更新了工作區");
    const info=storageChanged?L("Saving is paused so one tab won’t overwrite the other. Download a copy before switching versions.",
      "已暂停自动保存，避免两边互相覆盖。切换版本前可以先下载本页副本。",
      "已暫停自動儲存，避免兩邊互相覆蓋。切換版本前可先下載本頁副本。"):
      L("Browser storage is unavailable or full. Download a backup before leaving.",
        "浏览器存储不可用或空间不足。离开前请下载备份。","瀏覽器儲存不可用或空間不足。離開前請下載備份。");
    bar.innerHTML=`<div><strong>${title}</strong><p>${info}</p></div>
      <div class="button-row">
        ${button("export-workspace",L("Download this tab","下载本页副本","下載本頁副本"),{},"outline")}
        ${storageChanged?button("use-saved-tab",L("Load saved version","加载已保存的版本","載入已儲存的版本")):""}
        ${unsaved?button("save-this-tab",storageChanged?L("Keep this tab","保留本页版本","保留本頁版本"):L("Retry save","重试保存","重試儲存"),{},"dark"):""}
      </div>`;
  }

  function checkOtherTab(){
    let changed;
    try{changed=localStorage.getItem(storageKey)!==lastStored;}catch{return;}
    if(changed===storageChanged)return;
    storageChanged=changed;
    if(changed && main.getBoundingClientRect().top<0)notify(L("Another tab updated this workspace.","另一页面更新了工作区。","另一分頁更新了工作區。"));
    showStorageStatus();
  }

  function saveState() {
    try {
      const next=JSON.stringify(state),current=localStorage.getItem(storageKey);
      // Check synchronously too: a user can edit before the storage event
      // reaches this tab. Never overwrite a newer workspace in that case.
      if(current!==lastStored && current!==next){
        storageChanged=true;unsaved=true;
        showStorageStatus();
        return false;
      }
      if (readError) {
        if (current !== null) localStorage.setItem(storageKey+"-recovery-"+Date.now(),current);
        readError = false;
      }
      if(current!==next)localStorage.setItem(storageKey,next);
      lastStored=next;
      storageAvailable=true;storageChanged=false;unsaved=false;
    } catch {
      if (storageAvailable) notify(L("Couldn’t save. Download a backup before closing this tab.","本机存储失败。关闭页面前请下载备份。","本機儲存失敗。關閉分頁前請下載備份。"));
      storageAvailable=false;unsaved=true;
    }
    if(!unsaved)void planner.syncCalendar();
    showStorageStatus();
    return !unsaved;
  }

  function keepTab(){
    if(storageChanged){
      const saved=localStorage.getItem(storageKey);
      if(!window.confirm(L("Use this tab’s version? A backup of the previously saved version will download before it is replaced.",
        "要使用本页版本吗？替换前会先下载一份原先保存的工作区备份。","要使用本頁版本嗎？取代前會先下載一份原先儲存的工作區備份。")))return;
      if(saved!==null){
        try{
          const data=JSON.parse(saved);
          if(!isRecord(data))throw new Error("Invalid workspace");
          downloadFile(JSON.stringify({format:backupFormat,version:backupVersion,workspace:data})+"\n",
            "unipath-backup-previous-"+todayDate()+".json","application/json");
        }catch{
          notify(L("Couldn’t back up the other version. It is unchanged.","未能备份另一版本，未覆盖原内容。","未能備份另一版本，未覆蓋原內容。"));
          return;
        }
      }
      lastStored=saved;
    }
    if(saveState())notify(L("This tab’s work is saved.","已保存本页内容。","已儲存本頁內容。"));
  }

  function openStoredTab(){
    if(!window.confirm(L("Reload the newest saved version? Unsaved work in this tab will be lost.",
       "加载最新已保存版本？本页未保存的修改将丢失。","載入最新儲存的版本？本頁未儲存的修改將會遺失。")))return;
    unsaved=false;
    location.reload();
  }

  function escaped(value = "") {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
  }

  function translated(key, values) {
    return escaped(t(key, values));
  }

  function progressText(key, progress) {
    return t(key, { done: i18n.number(progress.done), total: i18n.number(progress.total) });
  }

  function notify(message) {
    clearTimeout(toastTimer);
    toastPage=currentPage();
    toast.textContent = message;
    toastTimer = setTimeout(() => { toast.textContent = ""; }, 3600);
  }

  let waitTimer = 0;
  // Elapsed time for a slow model reply. It is hidden from screen readers so it isn't read out every second.
  function elapsed(since) {
    if (!since) return "";
    if (!waitTimer) waitTimer = setInterval(tickWaiting, 1000);
    return `<span class="up-elapsed" data-wait-since="${Number(since)}" aria-hidden="true">${escaped(elapsedText(Number(since)))}</span>`;
  }
  function elapsedText(since) {
    const seconds = Math.floor((Date.now() - since) / 1000);
    if (seconds < 5) return "";
    return seconds + L(" s", " 秒", " 秒") + (seconds >= 20 ? " · " + L("Slow replies can take up to a minute. You can stop and try again.", "较慢的回复可能需要约一分钟，也可以停止后重试。", "較慢的回覆可能需要約一分鐘，也可以停止後重試。") : "");
  }
  function tickWaiting() {
    const items = document.querySelectorAll("[data-wait-since]");
    if (!items.length) {
      clearInterval(waitTimer);
      waitTimer = 0;
      return;
    }
    for (const item of items) {
      const text = elapsedText(Number(item.dataset.waitSince));
      if (item.textContent !== text) item.textContent = text;
    }
  }

  function optionMarkup(values, selected, blank) {
    const entries = blank ? [["", blank], ...Object.entries(values)] : Object.entries(values);
    return entries.map(([key, label]) =>
      `<option value="${escaped(key)}"${key === selected ? " selected" : ""}>${translated(label)}</option>`
    ).join("");
  }

  function selectField(name, label, values, selected, blank = "", className = "field") {
    return `<div class="${className}">
      <span data-select-label>${translated(label)}</span>
      <select name="${name}" data-site-select aria-label="${translated(label)}">${optionMarkup(values, selected, blank)}</select>
    </div>`;
  }

  function pageHeader(page, description = "") {
    return `<div class="page-head"><div><h1>${translated(pages[page])}</h1>${description ? `<p>${translated(description)}</p>` : ""}</div></div>`;
  }

  function linkButton(label, href, variant = "quiet") {
    return `<a class="button button-${variant}" href="${escaped(href)}">${translated(label)}</a>`;
  }

  function officialLink(label, url) {
    if (label === "Official admissions" && window.UniPathHomePages?.has(url)) label=L("University website","学校官网","學校官網");
    if (label === "Full program directory") label = L("University listing","学校目录","學校目錄");
    return url ? `<a class="text-link" href="${escaped(url)}" target="_blank" rel="noopener noreferrer">${translated(label)}</a>` : "";
  }

  function dateLabel(date) {
    return i18n.date(new Date(date + "T12:00:00"));
  }

  function todayDate() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
  }

  function deadline(date, today, done = false) {
    const overdue = !done && date < today;
    const label = !done && date === today
      ? t("Due today")
      : t(overdue ? "Overdue · {date}" : "Due {date}", { date: dateLabel(date) });
    return { overdue, label };
  }

  const plannedSchool = () => catalog.getSchool(W.byId(state)?.schoolId) || null;
  const plannedTasks = () => W.tasksFor(state);
  const planProgress = () => W.progress(state);
  const schoolPlan = id => W.forSchool(state,id);

  function schoolLocation(school, includeCountry = true) {
    return [
      catalog.locationLabel(school, includeCountry),
      school.type && t(typeNames[school.type]),
      school.setting && t(settingNames[school.setting]),
    ].filter(Boolean).join(" · ");
  }

  let compareReturn=null;
  function pickButton(school){
    const chosen=comparison.staged().includes(school.id);
    const label=L("Compare","对比","比較");
    return `<button type="button" class="pick-school" data-action="pick-school" data-school="${escaped(school.id)}"
      aria-label="${escaped(label+" · "+school.name)}" aria-pressed="${chosen}">
      <span aria-hidden="true"></span>${label}
    </button>`;
  }

  function updatePicks(){
    const target=main.querySelector("#compare-tray");
    if(!target)return;
    const ids=comparison.staged(),count=ids.length;
    const link=main.querySelector('.result-actions a[href="#compare"]');
    if(count>=2)link?.remove();
    else if(!link)main.querySelector(".result-actions")?.insertAdjacentHTML("afterbegin",linkButton("Compare schools","#compare","outline"));
    for(const el of main.querySelectorAll('[data-action="pick-school"]')){
      el.setAttribute("aria-pressed",String(ids.includes(el.dataset.school)));
    }
    target.hidden=!count;
    if(!count){target.replaceChildren();return;}
    const list=ids.map(id=>{
      const school=catalog.getSchool(id);
      return button("remove-pick",school.shortName+" ×",{school:id},"outline",t("Remove")+" · "+school.name);
    });
    target.innerHTML=`<div class="tray-list">
      <strong>${L("Compare","对比","比較")} ${count}/${comparison.maximum}</strong>${list.join("")}</div>
      <div class="tray-tools">
        ${count>1?linkButton("Compare schools","#compare","dark"):`<span class="note">${L("Choose one more","再选一所即可比较","再選一所即可比較")}</span>`}
        ${button("reset-picks",L("Clear","清空","清除"))}
      </div>`;
  }
  function changePick(id,origin){
    const card=origin?.closest(".school-card");
    const before=card?.getBoundingClientRect().top;
    if(!comparison.pick(id,state.saved)){
      notify(L("Compare up to three schools. Remove one to add another.","最多对比三所院校，取消一所后即可添加。","最多比較三所院校，取消一所後即可新增。"));
      return;
    }
    updatePicks();
    if(card){
      const shift=card.getBoundingClientRect().top-before;
      if(shift && scrollY>0)window.scrollBy(0,shift);
      origin.focus({preventScroll:true});
    }else{
      const target=main.querySelector("#compare-tray button")||main.querySelector('.result-actions a[href="#compare"]');
      target?.focus({preventScroll:true});
    }
  }

  function schoolCard(school, match, compact = false) {
    const country = catalog.countryOptions[school.country];
    const plan = schoolPlan(school.id);
    const targeted = filters.major || filters.topics?.length || filters.programQuery?.trim();
    const example = !compact && (targeted || school.directoryOnly) ? preferredExample(school.id) : null;
    const listing = example && facts.directory(school.id,example.title);
    const historical = !compact && !example && targeted && (match?.subjects?.find(x=>x.record)?.record || facts.history(school.id,filters.major,filters.programQuery)[0]);
    const differences = (match?.criteria ?? []).filter(item => item.status === "different");
    const unknowns = (match?.criteria ?? []).filter(item => ["unknown","listed"].includes(item.status));
    const missing = differences.length ? differences : unknowns;
    const areas = missing.map(item => finder.labelOf(item.key)).join(i18n.locale === "en" ? ", " : "、");
    const cost = plans.describeCost(school, plan);
    const saved = state.saved.includes(school.id);
    const chance = !school.worldDirectory ? estimateAdmissionChance(school, null, state.profile) : null;
    const chanceBadge = chance && chance.tier !== "unknown"
      ? `<span class="up-status chance-pill program-chance-${chance.tier}" title="${escaped(chance.detail)}">${escaped(chance.label)}</span>` : "";
    const fit = match?.total>1 ? `<span class="fit">${L("Matches","符合","符合")} ${match.matched} · ${L("Unknown","待核实","待核實")} ${match.unknown}</span>` : "";
    const confirmed = match?.criteria?.filter(c=>c.status==="matched").map(c=>
      c.key==="firstYear" && !c.fact?.mine ? L("First-year housing · check conditions","新生住宿保障 · 有条件","新生住宿保障 · 有條件") : c.label);
    const heading = compact ? "h3" : "h2";
    return `<article class="card school-card">
      <div class="school-top"><span class="school-country">${escaped(country)}</span>${compact?"":pickButton(school)}</div>
      <${heading}>${escaped(compact ? school.shortName : school.name)}</${heading}>
      ${!compact && school.directoryOnly && school.englishName && school.name!==school.englishName ? `<p class="directory-name" lang="en">${escaped(school.englishName)}</p>` : ""}
      <p class="school-location">${escaped(schoolLocation(school, false))}</p>
      ${pathways.routeLabel(school)?`<span class="up-status provider-route">${escaped(pathways.routeLabel(school))}</span>`:""}
      ${chanceBadge}
      ${plan ? `<span class="up-status">${planner.status(plan)}</span>` : ""}
      ${fit}
      ${confirmed?.length ? `<p class="up-match">✓ ${escaped(confirmed.join(" · "))}</p>` : ""}
      ${compact && plan?.program ? `<p class="card-program-name">${escaped(plan.program)}</p>` : ""}
      ${cost ? `<p class="card-cost">${escaped(cost)}</p>` : ""}
      ${!compact && missing.length ? `<p class="card-gap">${translated(differences.length ? "Different · {areas}" : "Check · {areas}", { areas })}</p>` : ""}
      ${example ? `<div class="card-program"><strong lang="en">${escaped(example.title)}</strong>
        ${listing ? `<div class="program-proof">${officialLink(L("Check listing","查看专业来源","查看課程來源"),listing.url)}
          ${W.validDate(listing.checked)?`<span>${L("Checked","核对于","核對於")} ${escaped(dateLabel(listing.checked))}</span>`:""}</div>`:`<p>${escaped(example.detail)}</p>`}</div>`
        : historical ? `<div class="card-program"><strong>${escaped(historical.label)}</strong><p>${L("2023–24 field · check current availability","2023–24 历史学科 · 核对当前招生","2023–24 歷史學科 · 核對目前招生")}</p></div>` : compact || (school.directoryOnly && !facts.timeline(school.id)) ? "" : `<p class="school-description">${escaped(school.description)}</p>`}
      ${school.personal?`<div class="up-meta"><span class="up-status">${L("Personal entry","个人补充","個人補充")}</span>${button("personal-school",t("Edit"),{school:school.id})}</div>`:""}
      ${school.worldDirectory && !school.personal && !compact && !example && !historical ? `<p class="world-note">${L("Basic listing · check programs, costs and entry rules on the official site","基本名录 · 专业、费用和申请要求请到官网核对","基本名錄 · 課程、費用及申請要求請到官網核對")}</p>` : ""}
      ${school.directoryOnly && !compact ? `<div class="directory-links">
        ${listing?.url===school.programsUrl?"":officialLink(L("Programs","专业目录","課程目錄"),school.programsUrl)}
        ${school.admissionsUrl && school.admissionsUrl!==school.programsUrl ? officialLink(school.admissionsUrl===school.website?L("Website","官网","官網"):L("Admissions","招生官网","入學官網"),school.admissionsUrl) :
          !school.admissionsUrl && school.website!==school.programsUrl ? officialLink(L("Website","官网","官網"),school.website) : ""}
      </div>` : ""}
      ${!compact && filters.major && !example && school.majorIds.includes(filters.major)
        ? `<p class="card-gap">${translated("Field listed · check specific program")}</p>` : ""}
      <div class="school-footer">
        <button type="button" class="button button-quiet" data-action="school-detail" data-school="${school.id}">${translated("View details")}</button>
        ${compact ? "" : saveButton(school.id, saved)}
      </div>
    </article>`;
  }

  function saveButton(id, saved) {
    return `<button type="button" class="button button-outline" data-action="toggle-save" data-school="${id}" aria-pressed="${saved}">${translated(saved ? "Saved" : "Save school")}</button>`;
  }

  function destinationFilter() {
    const known = catalog.countryOptions;
    // The main row always shows All and the six original destinations. Every other region is searchable below.
    const options = [["", t("All destinations")], ...destinations.quick.filter(code => Object.hasOwn(known, code)).map(code => [code, known[code]])];
    const brief = {"":L("All","全部","全部"),US:L("US","美国","美國"),GB:L("UK","英国","英國"),
      CA:L("CA","加拿大","加拿大"),AU:L("AU","澳洲","澳洲"),HK:L("HK","香港","香港"),SG:L("SG","新加坡","新加坡")};
    const regions = Object.keys(known).length;
    const preferred=validDestinations(state.profile.destinations);
    const active=filters.countries||[destination].filter(Boolean);
    const preferredActive=preferred.length===active.length&&preferred.every(cc=>active.includes(cc));
    const other = destination && !destinations.isQuick(destination) ? destination : "";
    return `<div class="destination-filter" role="group" aria-labelledby="destination-label">
      <span class="destination-label" id="destination-label">${translated("Destination")}</span>
      <div class="destination-options">
        ${options.map(([code, name]) => `<button type="button" class="destination-option" data-action="choose-destination" data-country="${code}" aria-pressed="${filters.countries?.length?filters.countries.includes(code):destination===code}" aria-label="${escaped(name)} · ${i18n.number(code?countsByCountry[code] || 0:schoolCount)}"><span class="dest-full">${escaped(name)}</span><span class="dest-short" aria-hidden="true">${escaped(brief[code]||name)}</span><span class="directory-count">${i18n.number(code?countsByCountry[code] || 0:schoolCount)}</span></button>`).join("")}
      </div>
      <div class="world-row">
        ${other ? `<span class="world-current"><span class="world-current-label">${L("Selected","已选","已選")}</span>
          <strong>${escaped(known[other])}</strong><span class="directory-count">${countsByCountry[other] ? i18n.number(countsByCountry[other]) : L("Not listed yet","暂未收录","暫未收錄")}</span>
          <button type="button" class="world-clear" data-action="choose-destination" data-country="" aria-label="${escaped(L("Clear ","取消选择","取消選擇")+known[other])}">×</button></span>` : ""}
        <button type="button" class="world-toggle" data-action="world-panel" aria-expanded="${worldOpen}" aria-controls="world-panel">
          ${window.UniPathIcons.draw("globe",17)}<span>${L("All countries & regions","全部国家和地区","全部國家和地區")}</span><span class="directory-count">${i18n.number(regions)}</span></button>
        ${preferred.length?`<button type="button" class="up-choice preferred-countries" data-action="my-destinations" aria-pressed="${preferredActive}"
          title="${escaped(preferred.map(cc=>known[cc]).join(" · "))}">${L("My destinations","我的目的地","我的目的地")} · ${preferred.length}</button>`:""}
        ${button("personal-school",L("+ Add missing school","＋ 补充院校","＋ 補充院校"),{},"quiet")}
      </div>
      ${worldOpen ? `<div class="world-panel card" id="world-panel">
        <div class="pick-regions">
          <label><input type="checkbox" id="world-many"${worldMany?" checked":""}>${L("Select multiple destinations","多选目的地","多選目的地")}</label>
          ${button("world-done",L("View results","查看结果","查看結果")+(active.length?" · "+active.length:""),{},"outline")}
        </div>
        ${worldPicker()}</div>` : ""}
    </div>`;
  }

  function worldPicker() {
    return destinations.picker("world", () => ({
      selected: filters.countries?.length?filters.countries:destination ? [destination] : [],
      counts: countsByCountry,
      label: L("Countries and regions","国家和地区","國家和地區"),
      searchLabel: L("Search countries and regions","搜索国家或地区","搜尋國家或地區"),
      attributes: code => `data-action="choose-destination" data-country="${escaped(code)}" data-from="world"`,
      onEscape: () => toggleWorld(false),
    }));
  }

  function toggleWorld(open) {
    worldOpen = open;
    worldMany=!!(open && filters.countries?.length);
    if (!open) destinations.reset("world");
    render();
    const target = open ? main.querySelector("[data-world-search]") : main.querySelector(".world-toggle");
    target?.focus({ preventScroll: !open });
  }

  function providerFilter() {
    if (!["HK","SG"].includes(destination)) return "";
    const counts=new Map(), names=new Map();
    for(const school of catalog.schools.filter(item=>item.country===destination)){
      const id=pathways.routeOf(school);
      names.set(id,pathways.routeLabel(school));
      counts.set(id,(counts.get(id)||0)+1);
    }
    const primary=["local","arts","branch","partner","top","part"].filter(key=>counts.has(key));
    const options=Object.fromEntries(primary.map(k=>[k,names.get(k)+" · "+counts.get(k)]));
    return `<div class="provider-filter">
      ${selectField("provider-route",L("Study route","办学与入读类型","辦學及入讀類型"),options,filters.route || "",L("All routes","全部类型","全部類型"))}
      <p class="note">${L("Includes teaching partners and top-up options. Check the degree issuer and entry level for each program.",
        "包含合作授课机构及学位衔接课程。请按项目核对学位颁授方和入读年级。","包括合作授課機構及學位銜接課程。請按課程核對學位頒授方及入讀年級。")}</p></div>`;
  }
  function hasBudgets() {
    return state.applications.some(plan => !plan.archived && plans.estimates(plan)?.balance != null);
  }

  let openingDirectory=null,directoryFailure=false;
  function waitForDirectory(){
    if(!openingDirectory && !directoryFailure){
      openingDirectory=catalog.ensureDirectory().catch(()=>{directoryFailure=true;}).finally(()=>{
        openingDirectory=null;
        if(currentPage()==="schools")render();
      });
    }
    const label=directoryFailure?L("Couldn’t load the full directory.","暂时无法加载完整院校目录。","暫時無法載入完整院校目錄。"):
      L("Loading the school directory…","正在加载院校目录…","正在載入院校目錄…");
    return pageHeader("schools")+`<div class="directory-loading" role="status"><p>${escaped(label)}</p>
      ${directoryFailure?button("reload-directory",L("Retry","重新加载","重新載入"),{},"outline"):'<div class="loading-tiles" aria-hidden="true"><i></i><i></i><i></i></div>'}</div>`;
  }

  function schoolsPage() {
    if(!directoryReady())return waitForDirectory();
    const total=i18n.number(schoolCount);
    const places=i18n.number(listedDestinations);
    return `<div class="up-school-title">${pageHeader("schools", L(
      total+" schools, campuses and teaching providers in "+(listedDestinations===6?"six":places)+" destinations.",
      "从 "+places+" 个留学目的地的 "+total+" 个院校及授课地点中选校。",
      "從 "+places+" 個留學目的地的 "+total+" 個院校及授課地點中選校。"))}
      ${finder.coverage()}</div>
      ${finder.naturalForm()}
      <section aria-label="${translated("School search and preferences")}" class="school-controls">
        ${destinationFilter()}
        ${providerFilter()}
        <div class="fine-tune">
          <div id="school-filters" role="search" aria-label="${translated("School search and preferences")}">
            <details class="up-advanced"><summary>${window.UniPathIcons.draw("settings-2",17)}${L("Detailed filters","精确筛选","進階篩選")}</summary>
            <div class="inline-fields">
        <label class="filter"><span>${translated("School or city")}</span><input type="search" name="query" autocomplete="off" placeholder="${L("e.g. UCL","如 港大、UCL","如 港大、UCL")}" value="${escaped(filters.query)}"></label>
        <label class="filter"><span>${translated("Program or requirement")}</span><input type="search" name="programQuery" autocomplete="off" placeholder="${L("IB, design…","IB、设计…","IB、設計…")}" value="${escaped(filters.programQuery)}"></label>
            </div>
      <form id="up-school-options" class="up-advanced-grid">
        ${selectField("major", "Academic area", majorNames(), filters.major, "Any academic area", "filter")}
        ${selectField("region", "Location", regionChoices(destination, filters.region), filters.region, "Any location", "filter")}
        ${selectField("setting", "Campus setting", settingNames, filters.setting, "Any setting", "filter")}
        ${selectField("type", "School type", typeNames, filters.type, "Any type", "filter")}
        ${selectField("habit", "Study & campus habits", habitNames, filters.habit, "Any habit", "filter")}
      </form>
      <p class="note school-preference-guide" id="school-preference-guide">${translated("Search within program examples. Preferences rank results. Tick a preference to require it.")}</p>
        </details>
          </div>
          ${finder.lifeFilters()}
          <div id="finder-filters" class="up-meta"></div>
        </div>
      </section>
      <div id="school-refinements" class="school-refinements" hidden></div>
      <div class="result-head">
        <span id="school-count" role="status" aria-atomic="true"></span>
        <div class="result-actions">
          ${hasBudgets() ? `<button type="button" class="view-saved" data-action="within-budget" aria-pressed="${withinBudgetOnly}">${translated("Within budget")}</button>` : ""}
          ${linkButton("Compare schools", "#compare", "outline")}
          ${finder.views()}
        </div>
      </div>
      <section id="compare-tray" class="compare-tray" aria-live="polite" hidden></section>
      <div id="school-results" class="school-results"></div>`;
  }

  function updateSchoolRefinements() {
    const container = document.querySelector("#school-refinements");
    if (!container) return;
    const options = { major: majorNames(), region: catalog.locationsFor(destination), setting: settingNames, type: typeNames, habit: habitNames };
    const active = rankingFields.filter(key => Object.hasOwn(options[key], filters[key]));
    container.hidden = active.length === 0;
    if (container.hidden) {
      container.innerHTML = "";
      return;
    }
    const chips = active.map(key => {
      const name = t(options[key][filters[key]]);
      const label = key === "major" ? t("{area} · sourced program", { area: name }) : name;
      return `<li class="refinement-choice">
        <label class="refinement-require">
          <input type="checkbox" data-required-preference="${key}" aria-label="${translated("Require {label}", { label })}"${requiredPreferences.has(key) ? " checked" : ""}>
          <span>${escaped(label)}</span>
        </label>
        <button type="button" class="refinement-remove" data-action="remove-preference" data-preference="${key}" aria-label="${translated("Remove {label} preference", { label })}">×</button>
      </li>`;
    });
    container.innerHTML = `<strong id="required-preferences-label">${L("Tick to require","勾选设为必需","勾選設為必需")}</strong>
      <ul class="refinement-list" aria-labelledby="required-preferences-label">${chips.join("")}</ul>
      ${active.length>1?`<div class="button-row">${button("require-all",t("Require all"))}${button("clear-preferences",t("Clear preferences"))}</div>`:""}`;
  }

  function clearRankingPreferences(fields) {
    const form = document.querySelector("#up-school-options");
    if (!form) return;
    finder.manual();
    for (const key of fields) {
      filters[key] = "";
      requiredPreferences.delete(key);
      form.elements.namedItem(key).value = "";
    }
    selects.sync(form);
    updateSchoolRefinements();
    updateSchoolResults();
    if (form.closest(".up-advanced").open) selects.focus(form.elements.namedItem(fields[0]));
    else form.closest(".up-advanced").querySelector("summary").focus({preventScroll:true});
  }

  function chooseDestination(country, fromPanel = false) {
    if (country && !Object.hasOwn(catalog.countryOptions, country)) return;
    if(fromPanel && country && worldOpen && worldMany){
      const previous=main.querySelector("#world-list")?.scrollTop||0;
      const choices=new Set(filters.countries||[destination].filter(Boolean));
      if(choices.has(country))choices.delete(country);else choices.add(country);
      finder.selectRegions([...choices]);
      const list=main.querySelector("#world-list");
      if(list)list.scrollTop=previous;
      main.querySelector(`[data-from=world][data-country="${country}"]`)?.focus({preventScroll:true});
      return;
    }
    const closing = fromPanel && worldOpen;
    if (closing) {
      worldOpen = false;
      destinations.reset("world");
    }
    if (destination !== country || closing || filters.countries?.length) {
      finder.clearPhrase();
      delete filters.countries;
      destination = country;
      filters.route="";
      if (filters.region && !Object.hasOwn(catalog.locationsFor(country), filters.region)) {
        filters.region = "";
        requiredPreferences.delete("region");
      }
      render();
    }
    const quick = main.querySelector(`.destination-option[data-country="${country}"]`);
    (quick || main.querySelector(".world-toggle"))?.focus({ preventScroll: true });
    if (fromPanel && country) notify(L("Showing ","正在显示","正在顯示")+catalog.countryOptions[country]+" · "+i18n.number(countsByCountry[country] || 0));
  }

  // A worldwide list of states and provinces is too long for one menu. Choose a destination first.
  function regionChoices(country, current = "") {
    const all = catalog.locationsFor(country);
    const base = country || Object.keys(all).length <= 160 ? all : catalog.locationsFor("US");
    if (!current || Object.hasOwn(base, current)) return base;
    // Keep a saved choice visible so opening a form never erases it.
    const label = catalog.locationOptions[current];
    return label ? {...base, [current]: label} : base;
  }

  function updateSchoolResults() { finder.results(); updatePicks(); }

  function segment(group, items, selected) {
    return `<div class="segmented" aria-label="${translated(group === "essay-tab" ? "Writing views" : "Application resources")}">
      ${items.map(([id, title]) => `<button type="button" data-action="${group}" data-value="${id}" aria-pressed="${selected === id}">${translated(title)}</button>`).join("")}
    </div>`;
  }

  function essayPage() {
    const editor = essayTab === "draft" ? `<div class="editor-form">
      <label class="field"><span>${translated("Application prompt")}</span><textarea id="essay-prompt" dir="auto" maxlength="3000" rows="2" aria-describedby="essay-language-note" placeholder="${translated("Paste or write the prompt you are answering.")}">${escaped(state.prompt)}</textarea></label>
      <div class="field draft-sheet">
        <div class="draft-actions"><label for="essay-draft">${translated("Your draft")}</label>
          <button type="button" class="button button-quiet" data-action="focus-writing" aria-haspopup="dialog"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.75"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/></svg> ${L("Focus","专注写作","專注寫作")}</button>
          <button type="button" class="button button-dark" data-action="review-essay">${translated("Review draft")}</button></div>
        <textarea id="essay-draft" dir="auto" maxlength="20000" spellcheck="true" rows="11" class="essay-area" aria-describedby="essay-language-note" placeholder="${translated("Start with a moment you remember clearly.")}">${escaped(state.draft)}</textarea></div>
      <div class="editor-metadata"><span id="essay-count"></span><span id="draft-selection" hidden></span><span id="essay-storage">${translated(storageAvailable ? "Stored in this browser" : "Storage unavailable in this tab")}</span></div>
      <div id="up-writing-hints"></div>
      <div class="button-row studio-tools">
        <button type="button" class="button button-outline" data-action="export-essay">${translated("Export text")}</button>
        <button type="button" class="button button-quiet" data-action="load-sample">${translated("Use example")}</button>
      </div>
    </div>` : `<div class="outline-fields">
      ${writing.outline(outlinePrompts).map((item,i) => `<div><label class="field"><span>${translated(item.label)}</span>
        <textarea rows="3" maxlength="2000" data-outline="${item.id}" placeholder="${translated(item.prompt)}">${escaped(state.outline[item.id] || "")}</textarea>
      </label>${writing.reorder(i)}</div>`).join("")}
      <div class="button-row"><button type="button" class="button button-dark" data-action="outline-to-draft">${translated("Add outline to draft")}</button><button type="button" class="button button-outline" data-action="export-essay">${translated("Export text")}</button></div>
    </div>`;

    return `${pageHeader("essay")}
      ${writing.library()}
      <div class="editor-grid">
        <section class="card panel">
          <div class="section-head"><h2>${translated("Writing studio")}</h2>${segment("essay-tab", [["draft", "Draft"], ["outline", "Outline"]], essayTab)}</div>
          ${essayTab==="draft"?`<div class="composition-shell"><div class="focus-frame"><div class="focus-body">${editor}</div></div></div>`:editor}
          ${writing.sourceNotes()}
          ${essayTab === "draft" && canConnect ? `<div id="up-reference">${writing.previewMarkup()}</div>` : ""}
        </section>
        <section class="card panel feedback-panel" id="writing-feedback" tabindex="-1">
          <h2>${translated("Feedback")}</h2>
          <p class="note ${canConnect?"reader-note":""}" id="essay-language-note">${canConnect ? L("Ask in your language or choose a reply language. Direct reviews default to the interface language.", "可用自己的语言提问，也能指定回复语言。直接点评默认跟随界面语言。", "可用自己的語言提問，也能指定回覆語言。直接點評預設跟隨介面語言。") : L("Built-in review supports Chinese and English drafts.", "本机快评支持中英文初稿。", "本機快評支援中英文初稿。")}</p>
          <div class="feedback-box" id="essay-feedback" aria-live="polite"></div>
          <div class="ai-tray" id="coach-${essayTab === "draft" ? "essay" : "outline"}"></div>
        </section>
      </div>`;
  }

  function feedbackMarkup(result, source, language = i18n.locale) {
    return `<p class="note"><strong>${translated(source)}</strong></p>
      <p lang="${language}">${escaped(result.summary)}</p>
      <div class="feedback-points" lang="${language}">${result.points.map(point => `<article class="feedback-point">
        <h3>${escaped(point.title)}</h3><p>${escaped(point.body)}</p></article>`).join("")}</div>
      ${result.nextStep ? `<p class="feedback-next"><strong>${translated("Next step")}</strong><br><span lang="${language}">${escaped(result.nextStep)}</span></p>` : ""}`;
  }

  function updateEssayCount() {
    writing.hints();
    const count = document.querySelector("#essay-count");
    const button = document.querySelector('[data-action="review-essay"]');
    if (count) count.textContent = t("{words} words · {characters} characters", {
      words: i18n.number(coach.wordCount(state.draft)),
      characters: i18n.number(Array.from(state.draft).length),
    });
    if (button) {
      button.disabled = !state.draft.trim() || Boolean(conversations.get("essay")?.controller);
      button.textContent = modelStatus.configured ? L("Review with Qwen", "用 Qwen 点评", "用 Qwen 點評") : L("Built-in review","本机快评","本機快評");
    }
  }

  function updateEssayFeedback() {
    const element = document.querySelector("#essay-feedback");
    if (!element) return;
    const drafting = essayTab === "draft";
    const task = drafting ? "essay" : "outline";
    const showLocal = drafting && localFeedback && essayFeedbackDraft === state.draft && essayFeedbackPrompt === state.prompt;
    element.innerHTML = showLocal ? feedbackMarkup(localFeedback, "On-device review") :
      !drafting && !canConnect ? `<p>${L("Write your notes, then add the outline to the draft for an offline review.","先写下提纲，再把提纲加入初稿，即可使用离线快评。","先寫下大綱，再將大綱加入初稿，即可使用離線快評。")}</p>` :
      modelStatus.configured || !drafting ? "" : `<p>${L("Try a short passage first. The built-in review works without a model.", "先写一小段就行。本机快评离线可用。", "先寫一小段就可以。本機快評可離線使用。")}</p>`;
    refreshCoach(task);
    updateEssayCount();
  }

  function resourceMarkup(item, url, label) {
    return `<article class="resource"><h3>${escaped(item.title)}</h3>
      <p>${escaped(item.description)}</p>
      ${officialLink(label, url)}
    </article>`;
  }

  // Dedicated guides exist for the six original destinations. Any other region gets
  // destination-neutral steps rather than US forms and data.
  function guideCountries() {
    return destinations.quick.filter(code => code === "US" || internationalPaths.get(code));
  }
  function guideMarkup() {
    const supported = guideCountries();
    const wanted = guideDestination || plannedSchool()?.country || destination || state.profile.destinations?.[0] || "US";
    const country = supported.includes(wanted) ? wanted : "other";
    const place = country === "other" && wanted !== "other" ? destinations.label(wanted) : "";
    const path = country === "other" ? null : internationalPaths.get(country);
    const sections = country === "other" ? applicationGuide.international() : path?.sections ?? applicationGuide.sections();
    const choices = {...Object.fromEntries(supported.map(code => [code, catalog.countryOptions[code] || destinations.label(code)])),
      other: place ? L("Other · ","其他 · ","其他 · ")+place : L("Other countries & regions","其他国家和地区","其他國家和地區")};
    const summary = country === "other" ? L(`General steps${place ? " for "+place : ""}. Confirm each one on official university and government sites.`,
      `${place ? place+"的" : ""}通用申请步骤。请逐项在大学和政府官网核对。`,`${place ? place+"的" : ""}通用申請步驟。請逐項在大學及政府官網核對。`) :
      path?.summary ?? t("Use this guide alongside the official requirements for your school, program, and entry term.");
    return `<section aria-labelledby="application-guide-title">
      <div class="section-head"><h2 id="application-guide-title">${translated("Application guide")}</h2></div>
      <div class="guide-destination">${selectField("guide-country", "Destination", choices, country)}</div>
      <p class="guide-intro">${escaped(summary)}</p>
      <div class="guide-grid">
        ${sections.map(section => `<article class="card panel guide-card">
          <h3>${escaped(section.title)}</h3>
          <p>${escaped(section.summary)}</p>
          <ul>${section.items.map(item => `<li>${escaped(item)}</li>`).join("")}</ul>
          ${section.links.length ? `<div class="reference-links">${section.links.map(link => officialLink(link.label, link.url)).join("")}</div>` : ""}
        </article>`).join("")}
      </div>
    </section>`;
  }

  function schoolReferenceLinks(research) {
    if (!research) return "";
    return [
      officialLink("Undergraduate programs", research.programsUrl),
      officialLink("Estimated costs", research.costsUrl),
      officialLink(research.internationalLabel || "International applicants", research.internationalUrl),
    ].join("");
  }

  function checklistMarkup() {
    const progress = planProgress();
    const today = todayDate();
    const items = progress.tasks.map((task, index) => {
      const done = state.completed[task.key] === true;
      const due = task.date ? deadline(task.date, today, done) : null;
      return `<li class="task-row ${done ? "checked" : ""}">
        <label class="task-toggle" for="plan-task-${index}">
          <input type="checkbox" id="plan-task-${index}" aria-labelledby="plan-task-title-${index}" data-task-key="${escaped(task.key)}"${planner.locked(task) ? " disabled" : ""}${done ? " checked" : ""}>
          <span class="task-info">
            <strong class="task-title" id="plan-task-title-${index}">${escaped(task.title)}</strong>
            ${task.description ? `<span class="task-description">${escaped(task.description)}</span>` : ""}
            ${due ? `<time class="task-date${due.overdue ? " error" : ""}" data-task-date="${task.date}" datetime="${task.date}">${due.label}</time>` : ""}
          </span>
        </label>
        <div class="up-task-tools">${planner.checklistLinks(task)}${officialLink("Official resource", task.url)}${planner.stepDate(task)}</div>
        ${task.custom ? `<div class="task-actions">
          <button type="button" class="edit-task" data-action="edit-task" data-task="${escaped(task.id)}" aria-label="${translated("Edit {name}", { name: task.title })}">${translated("Edit")}</button>
          <button type="button" class="remove-task" data-action="delete-task" data-task="${escaped(task.id)}" aria-label="${translated("Remove {name}", { name: task.title })}">×</button>
        </div>` : ""}
      </li>`;
    }).join("");
    return `<div class="task-summary">
      <p class="note" id="plan-progress-text">${escaped(progressText("{done} of {total} complete", progress))}</p>
      ${progress.done?`<button class="task-visibility" type="button" data-action="toggle-completed" aria-pressed="${hideCompleted}">${hideCompleted ? L("Show completed","显示已完成","顯示已完成")+" · "+progress.done : L("Hide completed","隐藏已完成","隱藏已完成")}</button>`:""}</div>
      <progress class="linear-progress" id="plan-progress" value="${progress.done}" max="${progress.total}" aria-label="${translated("Application checklist progress")}"></progress>
      <ul class="task-list" data-pending-only="${hideCompleted && progress.done>0}">${items}</ul>
      <p class="task-finished note" ${!hideCompleted||progress.done!==progress.total?"hidden":""}>${L("All preparation tasks complete.","准备事项已全部完成。","準備事項已全部完成。")}</p>
      ${removedTask?.task.scope === state.activeApplication ? `<div class="task-undo">
        <p>${translated("Removed {title}", { title: removedTask.task.title })}</p>
        <button type="button" class="button button-outline" data-action="undo-task">${translated("Undo")}</button>
      </div>` : ""}
      <form class="task-adder" id="add-task">
        <label class="field"><span>${translated("Personal task")}</span><input name="title" required maxlength="100" placeholder="${translated("Ask for a recommendation")}"></label>
        <label class="field"><span>${translated("Due date")}</span><input name="date" type="date"></label>
        <button class="button button-dark" type="submit">${translated("Add task")}</button>
      </form>${planner.submission()}`;
  }

  function aidMarkup(school) {
    if (!school) return `<p class="note section">${translated("Choose a school to see its tuition and funding options.")}</p>`;
    const path = internationalPaths.get(school.country);
    const research = schoolResources.get(school.id);
    const researchSteps = school.country === "US"
      ? catalog.aidSteps.map(item => resourceMarkup(item, item.url, "Official resource")).join("")
      : resourceMarkup({
        title: t("Compare tuition and living costs"),
        description: path?.checklist.aid ?? t("Use the university’s budget for your program and fee status."),
      }, research?.costsUrl || (!research ? school.website : ""), research?.costsUrl ? "Estimated costs" : L("University website","学校官网","學校官網"));
    const aidStep = school.aidUrl ? resourceMarkup({
      title: t("Check your school's aid page"),
      description: t("Look up the forms, scholarship process, and deadlines that apply to you."),
    }, school.aidUrl, t("{name} financial aid", { name: school.shortName })) : "";
    return `<div class="resource-list">${researchSteps}${aidStep}</div>`;
  }


  function currentPage() {
    const hash = window.location.hash.slice(1);
    return Object.hasOwn(pages, hash) ? hash : "overview";
  }

  function navigate(page) {
    if (currentPage() === page) render();
    else window.location.hash = page;
  }

  function focusAction(action, match = "") {
    const selector = `[data-action="${action}"]` + (match ? `[data-school="${match}"]` : "");
    const trigger = main.querySelector(selector);
    trigger?.focus({ preventScroll: true });
    return Boolean(trigger);
  }

  function renderKeepingTaskDraft() {
    const restore=currentPage()==="plan"?planner.preserve():null;
    const previous = main.querySelector("#add-task");
    const title = previous?.elements.title.value;
    const date = previous?.elements.date.value;
    render();
    restore?.();
    const updated = previous && main.querySelector("#add-task");
    if (!updated) return;
    updated.elements.title.value = title;
    updated.elements.date.value = date;
  }

  function render(resetFocus = false) {
    writing.exitFocus?.();
    const page = currentPage();
    const schoolLink = document.querySelector("#school-edition-link");
    if (schoolLink) {
      schoolLink.hidden = isFile || Boolean(qwen?.local);
      schoolLink.textContent = schoolEdition ? L("Save for offline use","保存离线版","儲存離線版") : L("School edition","校园版","校園版");
      schoolLink.setAttribute("href",schoolEdition && !isFile ? "school.html?download=1" : "school.html#" + page);
      if (schoolEdition) schoolLink.setAttribute("download","UniPath-School.html");
    }
    const changedPage = page !== activePage;
    if(changedPage && toastPage && toastPage!==page){clearTimeout(toastTimer);toast.textContent="";}
    if(changedPage && activePage==="schools" && page==="compare"){
      compareReturn={y:scrollY,opened:[".up-advanced","#up-life"].filter(sel=>main.querySelector(sel+"[open]"))};
    }
    const returning=changedPage && page==="schools" && activePage==="compare" && compareReturn;
    if(changedPage && activePage==="compare")compareReturn=null;
    if (changedPage && activePage === "essay") writing.discard();
    if (changedPage && activePage === "majors") majors.stop();
    if (changedPage) {
      for (const thread of conversations.values()) {
        if(thread.controller){
          thread.controller.abort();thread.controller=null;thread.stopped=true;
        }
      }
      planner.stopSchedule(); finder.cancel();
      if (worldOpen) { worldOpen = false; destinations.reset("world"); }
    }
    activePage = page;
    const builds = {
      overview: overview.dashboard,
      schools: schoolsPage,
      compare: () => comparison.render(state.saved, comparisonContext()),
      majors: majors.page,
      essay: essayPage,
      plan: () => planner.planPage(planTab),
    };
    const keepOpen=returning?returning.opened:changedPage?[]:[".up-advanced","#up-life"].filter(sel=>main.querySelector(sel+"[open]"));
    main.dataset.page=page;
    main.innerHTML = builds[page]();
    for(const sel of keepOpen)main.querySelector(sel)?.setAttribute("open","");
    selects.mount(main);
    if (page === "compare") comparison.mount(main, state.saved, comparisonContext());
    const title = t(pages[page]);
    document.title = title + " | UniPath" + (schoolEdition ? " · " + L("School edition","校园版","校園版") : "");
    document.querySelector("#topbar-page").textContent = title;
    document.querySelectorAll("[data-nav]").forEach(link => {
      const id = link.dataset.nav;
      const label = pages[id];
      link.setAttribute("aria-label", id === "overview" && i18n.locale === "en" ? "Home, overview" : t(label));
      const visibleLabel = link.lastElementChild;
      const markup = i18n.locale === "en" && englishNavLabels[id] ? englishNavLabels[id] : translated(label);
      if (visibleLabel.innerHTML !== markup) visibleLabel.innerHTML = markup;
      if (id === page || (id === "schools" && page === "compare")) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (page === "schools" && directoryReady()) {
      updateSchoolRefinements();
      updateSchoolResults();
    }
    if (page === "majors") majors.update();
    if (page === "essay") {
      updateEssayCount();
      updateEssayFeedback();
    }
    if (changedPage && resetFocus) {
      window.scrollTo(0, returning?returning.y:0);
      if(returning)main.querySelector('.result-actions a[href="#compare"],#compare-tray a[href="#compare"]')?.focus({preventScroll:true});
      else main.focus({ preventScroll: true });
    }
    if (page === "plan" && deadlineFocus) {
      const target = main.querySelector(`.task-row:has([data-task-key="${deadlineFocus}"]:disabled) button, [data-task-key="${deadlineFocus}"]:enabled, [data-task="${deadlineFocus}"]`) || main.querySelector(`[data-task-key="${deadlineFocus}"]`);
      target?.scrollIntoView({block:"center"});
      target?.focus({preventScroll:true});
      deadlineFocus = "";
    }
    if(storageChanged || unsaved)showStorageStatus();
    assistant?.refresh();
  }

  function dialogHeader(title) {
    return `<div class="dialog-head"><h2 id="dialog-title">${escaped(title)}</h2><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${translated("Close")}">×</button></div>`;
  }

  function schoolTools() {
    if (!schoolEdition && (isFile || qwen?.local)) return "";
    const open = L("Open school edition","打开校园版","開啟校園版");
    const download = L("Download offline edition","下载离线版","下載離線版");
    const text = L(
      "The school edition includes the catalog, essay review and checklists. It runs without a model or external resources. Only opening an official link takes you to another site.",
      "校园版内置院校资料、文书快评和申请清单，无需连接模型或加载外部资源。只有点击官网链接才会前往其他网站。",
      "校園版內置院校資料、文書快評和申請清單，無需連接模型或載入外部資源。只有點擊官網連結才會前往其他網站。");
    const saveNote = L(
      "The downloaded page starts with a separate workspace. Use the backup controls below to move your work. Save a backup before closing a local file.",
      "下载的页面使用独立工作区。要带走已有内容，请在下方备份并导入。关闭本地文件前建议先备份。",
      "下載的頁面使用獨立工作區。要帶走已有內容，請在下方備份並匯入。關閉本機檔案前建議先備份。");
    return `<section class="workspace-backup" aria-labelledby="school-edition-title">
      <h3 id="school-edition-title">${L("School edition","校园版","校園版")}</h3>
      <p class="note">${text}</p>
      ${isFile ? "" : `<div class="button-row">
        ${schoolEdition ? "" : `<a class="button button-outline" href="school.html#${currentPage()}">${open}</a>`}
        <a class="button button-dark" href="${isFile?"school.html":"school.html?download=1"}" download="UniPath-School.html">${download}</a>
      </div>`}
      <p class="note">${saveNote}</p>
    </section>`;
  }

  function showProfile() {
    const profile = state.profile;
    dialogContext = { type: "profile" };
    dialog.innerHTML = `${dialogHeader(t("Workspace settings"))}
      <div class="pf-settings">
        <div><h3>${L("Student profile","个人档案","個人檔案")}</h3>
          <p class="note">${L("Update your school, grades, goals or campus preferences.","修改学校、成绩、申请目标和校园偏好。","修改學校、成績、申請目標及校園偏好。")}</p></div>
        <div class="button-row">${button("student-profile",L("Edit profile","编辑档案","編輯檔案"),{},"dark")}
          ${button("profile-import",L("Import documents","导入资料","匯入資料"),{},"outline")}</div>
      </div>
      ${schoolTools()}
      ${canConnect ? `<section class="workspace-backup" aria-labelledby="model-title">
        <h3 id="model-title">Qwen</h3>
        <div id="coach-settings">${settingsMarkup()}</div>
      </section>` : ""}
      <section class="workspace-backup" aria-labelledby="backup-title">
        <h3 id="backup-title">${translated("Back up your workspace")}</h3>
        <p class="note">${translated("Your shortlist, tasks, preferences, and drafts stay in this browser. Download a backup to move them to another browser or device.")}</p>
        <p class="note">${lastBackup() ? L("Last backup from this browser: ","此浏览器上次备份：","此瀏覽器上次備份：")+escaped(dateLabel(lastBackup())) : L("No backup downloaded from this browser yet.","此浏览器尚未下载过备份。","此瀏覽器尚未下載過備份。")}</p>
        <button class="button button-outline" type="button" data-action="export-workspace">${translated("Download backup")}</button>
        <form id="restore-workspace">
          <label class="field"><span>${translated("Restore from a UniPath backup")}</span><input name="backup" type="file" accept=".json,application/json" required></label>
          <p class="note">${translated("Restoring replaces the workspace in this browser.")}</p>
          <p class="note error" id="backup-error" role="alert" hidden></p>
          <button class="button button-outline" type="submit">${translated("Restore backup")}</button>
        </form>
      </section>`;
    selects.mount(dialog);
    dialog.showModal();
  }

  function showTaskEditor(id) {
    const task = state.tasks.find(item => item.id === id);
    if (!task) return;
    dialogContext = { type: "task", id };
    dialog.innerHTML = `${dialogHeader(t("Edit personal task"))}
      <form id="edit-task">
        <div class="form-grid">
          <label class="field"><span>${translated("Task")}</span><input name="title" value="${escaped(task.title)}" maxlength="100" required></label>
          <label class="field"><span>${translated("Due date")}</span><input name="date" type="date" value="${task.date}"></label>
        </div>
        <div class="button-row"><button class="button button-dark" type="submit">${translated("Save task")}</button></div>
      </form>`;
    dialog.showModal();
  }

  function comparisonContext() {
    return {
      plan:schoolPlan,date:dateLabel,example:preferredExample,
      chance:school=>{
        if(school.worldDirectory)return "";
        const c=estimateAdmissionChance(school,null,state.profile);
        return c.tier==="unknown"?"":c.label;
      },
      habit:state.profile.habit?t(habitNames[state.profile.habit]):"",
      habitMatch:school=>{
        if(!state.profile.habit)return "";
        const row=catalog.rankSchools({habit:state.profile.habit,onlyId:school.id,deferSort:true})[0];
        const hit=row?.criteria.find(c=>c.key==="habit")?.status;
        return hit==="matched"?L("Matches","符合","符合"):L("Different","未匹配","未相符");
      },
      targeted:Boolean(filters.major||filters.topics?.length||filters.programQuery),
      saveButton:id=>saveButton(id,state.saved.includes(id)),
      planSummary: school => planner.allSummaries(school)+details.assessment(school,finder.match(school.id),true),
      coach: canConnect ? () => coachPanel("compare") : null,
      programMarkup: school => {
        const plan = schoolPlan(school.id);
        const programs = catalog.programsFor(school.id);
        const chosen = programs.find(item => item.title === plan?.program);
        const example = plan?.program ? chosen : preferredExample(school.id);
        if (!example) return "";
        return `<section class="compare-example">
          <h3>${translated(chosen ? "My program" : "Program example")}</h3>
          ${programMarkup(example)}
        </section>`;
      },
    };
  }

  const programMarkup = example => details.program(example);
  function preferredExample(id) {
    return finder.preferred(id);
  }

  function estimateAdmissionChance(school, program, profile = state.profile) {
    const satMatch = String(profile.satScore || "").match(/\b(1[0-6]\d{2}|[4-9]\d{2})\b/);
    const actSource = `${profile.actScore || ""} ${profile.satScore || ""}`;
    const actMatch = actSource.match(/\b([1-3]\d)\b/);
    const satFromAct = actMatch ? Math.round(Number(actMatch[1]) * 44) : null;
    const sat = satMatch && satFromAct != null ? Math.max(Number(satMatch[1]), satFromAct) : satMatch ? Number(satMatch[1]) : satFromAct;
    const gpaMatch = String(profile.gpa || "").match(/(\d+(?:\.\d+)?)/);
    const rawGpa = gpaMatch ? Number(gpaMatch[1]) : null;
    const gpa4 = rawGpa == null ? null : rawGpa <= 4.3 ? rawGpa : rawGpa <= 5 ? (rawGpa / 5) * 4 : (rawGpa / 100) * 4;

    if (sat == null && gpa4 == null) {
      return {
        tier: "unknown",
        label: L("Add SAT/GPA in Profile","补充考试成绩或 GPA","補充考試成績或 GPA"),
        detail: L("Add grades to see a rough estimate.","填写成绩后查看粗略估算。","填寫成績後查看粗略估算。"),
      };
    }

    const factsText = (school.facts || []).map(f => `${f.label || ""} ${f.value || ""}`).join(" ");
    const rateMatch = factsText.match(/(\d{1,2}(?:\.\d+)?)\s*%/);
    const acceptanceRate = rateMatch ? Number(rateMatch[1]) : 35;

    let score = 0;
    if (sat != null) {
      if (sat >= 1500) score += 3;
      else if (sat >= 1380) score += 2;
      else if (sat >= 1220) score += 1;
    }
    if (gpa4 != null) {
      if (gpa4 >= 3.85) score += 3;
      else if (gpa4 >= 3.5) score += 2;
      else if (gpa4 >= 3.1) score += 1;
    }
    if (profile.certifications?.trim()) score += 0.5;
    if (profile.achievements?.trim()) score += 0.5;
    if (sat == null || gpa4 == null) score *= 1.5;

    const selectivity = acceptanceRate < 15 ? 5.5 : acceptanceRate < 35 ? 3.8 : 2.2;
    const diff = score - selectivity;
    const detail = L("Rough school-level estimate. Check the program’s entry requirements separately.",
      "仅为学校层面的粗略估算，请另行核对专业要求。","僅為院校層面的粗略估算，請另行核對課程要求。");
    if (diff >= 1.2) return { tier:"likely", label:L("Likely","较有把握","較有把握"), detail };
    if (diff >= -0.8) return { tier:"target", label:L("Target","匹配","匹配"), detail };
    return { tier:"reach", label:L("Reach","冲刺","衝刺"), detail };
  }

  function schoolPrograms(school) {
    const examples = school.examples || catalog.programsFor(school.id);
    if (!examples.length) return "";
    const preferred = preferredExample(school.id);
    const names = majorNames();
    const sorted = examples.sort((a, b) => Number(b.title === preferred?.title) - Number(a.title === preferred?.title));
    return `<section class="school-programs" aria-labelledby="programs-heading">
      <h3 id="programs-heading">${translated("Program examples")}</h3>
      ${sorted.map(example => {
        const chance = estimateAdmissionChance(school, example, state.profile);
        return `<article class="program-row">
          <span class="program-area">${escaped(names[example.majorId])}</span>
          ${programMarkup(example)}
          <div class="program-chance program-chance-${chance.tier}">
            <span class="chance-badge">${escaped(chance.label)}</span>
            <span class="chance-detail">${escaped(chance.detail)}</span>
          </div>
          <button type="button" class="button button-quiet" data-action="edit-school-plan" data-school="${school.id}" data-program="${escaped(example.title)}">${translated("Choose this program")}</button>
        </article>`;
      }).join("")}
      ${officialLink("Full program directory", schoolResources.get(school.id)?.programsUrl)}
    </section>`;
  }

  function showSchool(id,tab) { details.show(id,tab); }

  function toggleSchool(id) {
    const school = catalog.getSchool(id);
    if (!school) return;
    const present = state.saved.includes(id);
    if(present&&currentPage()==="compare")comparison.retain(id,state.saved);
    state.saved = present ? state.saved.filter(item => item !== id) : [...state.saved, id];
    saveState();
    if (currentPage() === "schools") updateSchoolResults();
    else render();
    if (dialogContext?.type === "school" && dialog.open) {
      showSchool(id,dialogContext.tab);
      dialog.querySelector('[data-action="toggle-save"]')?.focus();
    } else if (!focusAction("toggle-save", id)) {
      focusAction("view-schools");
    }
    if(!main.querySelector(`[data-action="toggle-save"][data-school="${id}"]`))notify(t(present ? "{name} removed from shortlist." : "{name} saved to shortlist.", { name: school.shortName }));
  }

  const L = i18n.localize;
  const qwen = window.UniPathQwen;
  const replyPreference = "unipath-reply-language-v1";
  let replyLanguage = "auto";
  if (canConnect) {
    try {
      const stored = window.localStorage.getItem(replyPreference);
      if (Object.hasOwn(qwen.languages, stored)) replyLanguage = stored;
    } catch { /* A language choice also works in memory. */ }
  }

  function languageOptions() {
    const label = L("Auto · question language","自动 · 跟随提问","自動 · 跟隨提問");
    const options = {auto:label,...qwen.languages};
    return Object.entries(options).map(([key,name]) =>
      `<option value="${key}" lang="${key === "auto" ? i18n.locale : key}"${replyLanguage === key ? " selected" : ""}>${escaped(name)}</option>`).join("");
  }

  function coachOptions(task,thread) {
    const title = L("Reply language","回复语言","回覆語言");
    const locked = thread.controller ? " disabled" : "";
    const segment = task === "essay" && state.draft.trim() ?
      thread.passage ? `<div class="coach-passage"><q dir="auto">${escaped(thread.passage.slice(0,110))}${thread.passage.length > 110 ? "…" : ""}</q>
        <button type="button" class="button button-quiet" data-action="clear-passage"${locked}>${L("Remove selection","取消选段","取消選段")}</button></div>` :
        `<button type="button" class="button button-quiet attach-passage" data-action="use-passage"${locked}>${L("Focus on selected text","重点读选中的文字","重點讀選取的文字")}</button>` : "";
    return `<details class="coach-tuning" ${thread.detailed || replyLanguage!=="auto"?"open":""}>
      <summary>${window.UniPathIcons.draw("languages",16)}${L("Reply language & detail","回复语言与详略","回覆語言及詳略")}</summary>
      <div class="coach-options">
        <div class="field"><span data-select-label>${title}</span>
          <select data-site-select data-reply-language="${task}" aria-label="${title}"${locked}>${languageOptions()}</select></div>
        <button class="button button-outline coach-depth" type="button" data-action="coach-depth"
          data-task="${task}" aria-pressed="${Boolean(thread.detailed)}"${locked}>${L("More detail","详细分析","詳細分析")}</button>
      </div></details>${segment}`;
  }

  function choosePassage(clear) {
    const thread = conversations.get("essay");
    const draft = document.querySelector("#essay-draft");
    if (!thread || !draft || thread.controller) return;
    const start = draft.selectionStart || 0;
    const passage = clear ? "" : draft.value.slice(start,draft.selectionEnd || 0).trim();
    if (!clear && !passage) {
      draft.focus();
      notify(L("Select a sentence in your draft first.","先在初稿里选中想讨论的句子。","先在初稿選取想討論的句子。"));
      return;
    }
    if (passage.length > 2400) {
      notify(L("Select up to 2,400 characters at a time.","一次最多选择 2,400 个字符。","一次最多選取 2,400 個字元。"));
      return;
    }
    thread.passage = passage;
    thread.passageStart = clear ? 0 : draft.value.indexOf(passage,start);
    refreshCoach("essay");
    document.querySelector('[data-coach-question="essay"]')?.focus({preventScroll:true});
  }

  let modelStatus = { configured: false, checking: false, model: "", error: "" };
  const conversations = new Map();
  let previousReview = null;
  let readingMode = "reader";
  const coachCopy = {
    essay: ["Read my draft", "读读我的初稿", "讀讀我的初稿"],
    outline: ["Find the thread in my notes", "帮我找出提纲的主线", "幫我找出大綱的主線"],
    school: ["Should I keep this school?", "这所学校值得留在清单里吗？", "這所院校值得保留嗎？"],
    compare: ["Help me weigh these schools", "帮我权衡这几所学校", "幫我比較這幾所院校"],
    plan: ["What should I do first?", "今天先做哪一件？", "今天先做哪一件？"],
    activities: ["Design a project I can try", "帮我想个能动手做的项目", "幫我想個能動手做的項目"],
    aid: ["Check my funding gaps", "看看我的费用还差多少", "看看我的費用還差多少"],
    majors: ["Which subjects should I try?", "我适合先试哪些专业？", "我適合先試哪些學科？"],
  };
  const coachScope = {
    essay: ["Draft, prompt, limit, grade, subject, linked programs and checked memories", "原稿、题目、字数、年级、学科、关联项目和勾选的素材", "原稿、題目、字數、年級、學科、連結課程及勾選的素材"],
    outline: ["Outline, prompt, limit, grade, subject, linked programs and checked memories", "提纲、题目、字数、年级、学科、关联项目和勾选的素材", "大綱、題目、字數、年級、學科、連結課程及勾選的素材"],
    majors: ["Interests, school year and subjects", "兴趣、年级和学科方向", "興趣、年級和學科方向"],
    plan: ["Checklist, dates, program, document status, self-checks and preferences", "当前清单、日期、目标项目、材料状态、自查和偏好", "目前清單、日期、目標課程、文件狀態、自查及偏好"],
    activities: ["Interests, school year and activity ideas", "兴趣、年级和活动方向", "興趣、年級和活動方向"],
    aid: ["Selected school, target program and your cost estimates", "所选学校、目标专业和个人费用估算", "所選院校、目標課程和個人費用估算"],
    school: ["School, programs, filters, self-checks, budget and dates", "本校资料、项目、筛选、自查、预算和日期", "本校資料、課程、篩選、自查、預算及日期"],
    compare: ["Selected schools, courses, preferences, self-checks, budgets and dates", "所选学校、课程、偏好、自查、预算和日期", "所選院校、課程、偏好、自查、預算和日期"],
  };
  const focusModes = {
    reader: ["First impression","第一印象","第一印象"],
    voice: ["My voice","像我自己吗","像我自己嗎"],
    fit: ["Prompt fit","有没有跑题","有沒有離題"],
    revision: ["Compare drafts","对比上一稿","比較上一稿"],
  };

  function modelContext(preferences = state.profile) {
    const major = catalog.majors.find(item => item.id === preferences.major);
    return {
      grade: yearNames[state.profile.year] || undefined,
      major: major?.name,
      preferredRegion: catalog.locationOptions[preferences.region] || undefined,
      campus: settingNames[preferences.setting], type: typeNames[preferences.type],
      interests: state.interests.trim() || undefined,
    };
  }

  function schoolEvidence(school, task) {
    // Avoid sending free-text plan notes, student research links or upload contents.
    const plan = (["plan","aid"].includes(task) ? W.byId(state) : schoolPlan(school.id)) || {};
    const details = {school:school.name, location:schoolLocation(school), chosenProgram:plan.program || undefined};
    if (task !== "aid") {
      details.personalDeadline = plan.due || undefined;
      if (plan.official) details.recordedSchoolDeadline = {date:plan.official.date,timeZone:plan.official.timezone,checked:plan.official.checked};
      details.studentSelfChecks = plan.gaps;
    }
    const route=pathways.routeLabel(school);
    if(route) {
      details.route=route;
      details.routeNote=pathways.pathAdvice(school);
      const issuer=school.awards?.[plan.program];
      if(typeof issuer==="string")details.degreeIssuer=issuer;
    }
    const chosen = facts.course(school.id,plan.program);
    if (chosen && task!=="aid") details.publishedExample = {
      title:chosen.title, route:chosen.route, cycle:chosen.cycle || undefined, requirement:L(...chosen.requirement), checked:chosen.checked,
    };
    if (task === "plan") return {...details, documentStatus:plan.materials, submitted:W.isSubmitted(state,plan.id), archived:plan.archived};
    details.annualEstimate = {
      currency: plans.currency(school), tuition:plan.tuition, living:plan.living,
      grants:plan.grants, budget:plan.budget, calculated:plans.estimates(plan),
    };
    if (task === "aid") return details;
    const evidence = schoolResources.get(school.id);
    const examples = catalog.programsFor(school.id);
    const highlighted = task === "school" ? finder.preferred(school.id) : null;
    const titles = new Set([plan.program,highlighted?.title]);
    const records = examples.slice().sort((a,b)=>Number(titles.has(b.title))-Number(titles.has(a.title)));
    return {...details, campus:settingNames[school.setting],schoolType:typeNames[school.type],
      schoolNote:evidence?.note || school.description,
      programExamples:records.slice(0,6).map(({title,detail}) => ({title,detail})),
      fields:school.majorIds.map(key => majorNames()[key]).filter(Boolean),
    };
  }

  function coachingMaterial(task) {
    const profile = modelContext();
    if (task === "essay") return {draft:state.draft, prompt:state.prompt, ...writing.material(),
      grade:profile.grade, major:profile.major};
    if (task === "outline") return {outline:state.outline, prompt:state.prompt, ...writing.material(),
      grade:profile.grade, major:profile.major};
    if (task === "majors") return {grade:profile.grade,...majors.modelData()};
    if (task === "activities") return {grade:profile.grade, interests:state.interests, major:majorNames()[planner.activity()],
      ideas:catalog.activityIdeas(planner.activity()).map(item => item.title)};
    if (task === "compare") return {profile, schools:comparison.current(state.saved).map(school => schoolEvidence(school,task))};
    if (task === "school") {
      const school = dialogContext?.type === "school" && catalog.getSchool(dialogContext.id);
      if (!school) return null;
      const match = finder.match(school.id);
      const preferences = match?.criteria.map(({key,label,status,required,fact})=>({
        key, label, status, required, conditional:key === "firstYear" && !fact?.mine,
        evidence:fact?.conflict ? "conflicting" : fact?.mine ? "student self-check" : fact?.historical ? "historical" : fact?.cycle,
      }));
      return {profile:modelContext(filters), school:schoolEvidence(school,task), preferences};
    }
    const school = plannedSchool();
    const selected = school ? schoolEvidence(school,task) : null;
    if (task === "aid") return {school:selected};
    const tasks = plannedTasks();
    const undone = tasks.filter(item => !state.completed[item.key]).sort((a,b) => (a.date || "9999").localeCompare(b.date || "9999"));
    return {today:todayDate(), profile, school:selected,
      completed:tasks.filter(item => state.completed[item.key]).slice(0,20).map(item => item.title),
      unfinished:undone.slice(0,32).map(item => ({title:item.title,personalDeadline:item.date || undefined})),
      totalUnfinished:undone.length};
  }

  function changedDraft() {
    return previousReview && previousReview.prompt === state.prompt && previousReview.draft !== state.draft && state.draft.trim();
  }

  function conversation(task, material) {
    if (task === "essay" && readingMode === "revision" && !changedDraft() &&
        (!conversations.get(task)?.turns.length || !conversations.get(task)?.baseline || previousReview?.draft !== state.draft)) readingMode = "reader";
    // Stable identifiers keep a change of display language separate from a change of subject.
    const scope = task === "essay" ? [state.activeEssay,state.prompt,state.draft,readingMode,material?.selectedMemories] :
      task === "outline" ? [state.activeEssay,state.prompt,state.outline,material?.selectedMemories] :
      task === "majors" ? material : task === "activities" ? [state.interests,planner.activity()] :
      task === "compare" ? comparison.current(state.saved).map(school => [school.id,schoolPlan(school.id)]) :
      task === "school" ? [dialogContext?.id,filters,material?.preferences,schoolPlan(dialogContext?.id)] :
      [state.activeApplication,W.byId(state),material?.today,
        task === "plan" && plannedTasks().map(item => [item.key,item.date,item.custom && item.title,Boolean(state.completed[item.key])])];
    const signature = JSON.stringify([scope,state.profile,state.interests]);
    let thread = conversations.get(task);
    if (thread?.signature !== signature) {
      const typed = ["essay","outline","majors"].includes(task) && !thread?.turns.length && !thread?.controller ? thread?.input || "" : "";
      thread?.controller?.abort();
      thread = {signature, turns:[], input:typed, error:"", controller:null, detailed:thread?.detailed || false};
      conversations.set(task, thread);
    }
    return thread;
  }

  function resetCoaching() {
    assistant?.reset();
    conversations.forEach(thread => thread.controller?.abort());
    conversations.clear();
    previousReview = null;
    readingMode = "reader";
  }

  function serviceNotice(){
    return L("UniPath sends only the material listed for the selected task to its Qwen server. Remove identifying details. Up to 8 requests per minute and 80 per 24 hours, including up to 3 deep requests per minute and 24 per day. Shared limits also apply.",
      "仅在你主动调用时，当前任务列出的资料才会发送到 UniPath 的 Qwen 服务器。请先隐去身份信息。每分钟最多 8 次，24 小时最多 80 次，其中深度请求每分钟最多 3 次、24 小时最多 24 次。另有共享限额。",
      "僅在你主動呼叫時，目前任務列出的資料才會傳送至 UniPath 的 Qwen 伺服器。請先隱去身分資訊。每分鐘最多 8 次，24 小時最多 80 次，其中深度請求每分鐘最多 3 次、24 小時最多 24 次。另有共用限額。");
  }
  function connectionError(code,retry=0) {
    if (code==="limited") {
      const seconds=Math.max(1,Math.ceil(Number(retry)||60));
      const time=seconds<60?seconds+L(" seconds"," 秒"," 秒"):Math.ceil(seconds/60)+L(" minutes"," 分钟"," 分鐘");
      return L("Qwen limit reached. Retry in "+time+". Local tools still work.","已达 Qwen 限额，"+time+"后可重试。本地功能仍可用。","已達 Qwen 限額，"+time+"後可重試。本機功能仍可使用。");
    }
    if (code==="invalid") return L("This input could not be processed. Try a shorter selection.","请缩短内容或选择较短的段落后重试。","請縮短內容或選擇較短段落後重試。");
    if (code==="session") return L("Allow site cookies to use Qwen. The other tools work offline.","请允许本站会话 Cookie 后使用 Qwen。其他功能可离线使用。","請允許本站工作階段 Cookie 後使用 Qwen。其他功能可離線使用。");
    if (code === "effort") return L("This server rejected High thinking. Check your model server’s reasoning settings.", "模型服务不接受 High 推理，请检查服务端的思考模式设置。", "模型服務不接受 High 推理，請檢查伺服器的思考模式設定。");
    if (code === "language") return L("The reply came back in another language. Choose a reply language and retry.", "模型没有按指定语言回复，请选定回复语言再试。", "模型未有使用指定語言，請選定回覆語言再試。");
    if (code === "model") return L("The server is running, but the requested Qwen model isn't loaded. Load it and try again.", "服务已启动，尚未找到指定的 Qwen 模型。加载后请重试。", "服務已啟動，尚未找到指定的 Qwen 模型。載入後請重試。");
    if (code === "busy") return L("Qwen is busy. Try again in a moment.", "Qwen 正忙，请稍后再试。", "Qwen 正忙，請稍後再試。");
    if (code === "timeout") return L("Qwen took too long to reply. Nothing was changed. Try again, or send a shorter passage.", "Qwen 回复超时，内容未改动。可以重试，或改发较短的段落。", "Qwen 回覆逾時，內容未改動。可以重試，或改為傳送較短的段落。");
    if (code === "unverified") return L("I couldn't verify an amount or an admission claim in the reply. Check your plan and ask again.", "回复中的金额或录取判断缺少依据，已拦下。请核对计划后再问。", "回覆中的金額或取錄判斷缺乏依據，已攔下。請核對計劃後再問。");
    if (code === "quote") return L("I couldn't verify the quote in this draft. Try again or run the built-in review.", "这次引用与原稿对不上，已拦下。可以重试或使用本机快评。", "這次引用與原稿對不上，已攔下。可以重試或使用本機快評。");
    if (code === "incomplete") return L("The reply was incomplete. Your question is still here. Try again.", "回复不完整，问题已保留，可以重试。", "回覆不完整，問題已保留，可以重試。");
    if (qwen?.hosted) return L("Qwen is temporarily unavailable. Your work is still here.","Qwen 暂时不可用，当前内容已保留。","Qwen 暫時無法使用，目前內容已保留。");
    return qwen.local ? L("Start your Qwen service, then check again.", "请先启动 Qwen 服务，再重新连接。", "請先啟動 Qwen 服務，再重新連線。") :
      L("Check that Qwen is running on this device and the browser allows local network access. You can also use the Python edition.", "请检查本机 Qwen 是否开启、浏览器是否允许本地网络访问。也可以使用 Python 本地版。", "請檢查本機 Qwen 是否開啟、瀏覽器是否允許本機網絡存取。也可以使用 Python 本機版。");
  }

  function modelConnectionMarkup(task) {
    const waiting = modelStatus.checking;
    const label = waiting ? L("Connecting…","连接中…","連線中…") : modelStatus.error ?
      L("Try again","重新连接","重新連線") : qwen.hosted ? L("Use Qwen","启用 Qwen","啟用 Qwen") : L("Connect my Qwen","连接本机 Qwen","連接本機 Qwen");
    const hint = qwen.hosted ? serviceNotice() : task === "settings" || modelStatus.error ?
      L("Uses the Qwen service on this computer. Only a question you send and its relevant material go to the model.", "使用这台电脑的 Qwen。只有主动提问才会发送问题和相关资料。", "使用這台電腦的 Qwen。只有主動提問才會傳送問題和相關資料。") :
      L("With local Qwen you can ask follow-up questions.", "连上这台电脑的 Qwen 后，可以继续追问。", "連上這台電腦的 Qwen 後，可以繼續追問。");
    return `<div class="coach-connect">
      ${task && task !== "settings" ? `<strong>${L(...coachCopy[task])}</strong>` : ""}
      <p class="note">${hint}</p>
      ${!qwen.hosted && !qwen.local && (task === "settings" || modelStatus.error) ? "<code>"+escaped(qwen.connectionInfo)+"</code>" : ""}
      ${modelStatus.error ? `<p class="error" role="status">${connectionError(modelStatus.error)}</p>` : ""}
      <button type="button" class="button button-outline" data-action="check-model"${waiting ? " disabled" : ""}>${label}</button>
    </div>`;
  }

  function settingsMarkup() {
    return modelStatus.configured ? `<div class="coach-connect"><p class="note">${escaped(modelStatus.model)} · ${qwen.hosted ? serviceNotice() : L("Connected on this device","本机已连接","本機已連接")}</p>
      <button class="button button-outline" type="button" data-action="disconnect-model">${L("Disconnect and clear chat","断开并清空对话","中斷連線並清除對話")}</button></div>` : modelConnectionMarkup("settings");
  }

  function updateModelIndicator() {
    const indicator = document.querySelector("#model-indicator");
    indicator.dataset.state = storageChanged||!storageAvailable ? "unavailable" : modelStatus.configured ? "ready" : modelStatus.checking ? "checking" : "idle";
    const label = storageChanged?storageLabel():!storageAvailable ? "Browser storage unavailable" : modelStatus.configured ? (qwen?.hosted ? L("Qwen · UniPath","Qwen · 网站提供","Qwen · 網站提供") : "Local Qwen connected") : modelStatus.checking ? "Checking Qwen" :
      storageAvailable ? "Saved in this browser" : "Browser storage unavailable";
    indicator.lastElementChild.textContent = schoolEdition && storageAvailable && !storageChanged
      ? (isFile ? L("School edition · Offline","校园版 · 离线","校園版 · 離線") : L("School edition","校园版","校園版"))
      : t(label);
    indicator.title = (modelStatus.model || indicator.lastElementChild.textContent);
  }

  function updateConnectionPanels() {
    updateModelIndicator();
    assistant?.refresh();
    if(currentPage()==="schools")finder.connection();
    if(currentPage()==="majors")majors.connection();
    const settings = document.querySelector("#coach-settings");
    if (settings) settings.innerHTML = settingsMarkup();
    if (currentPage() === "essay") updateEssayFeedback();
    for (const task of ["school","compare","plan","activities","aid","majors"]) refreshCoach(task);
  }

  function rememberModel(enabled) {
    try {
      window.sessionStorage.setItem("unipath-model-tab", enabled ? "connected" : "disconnected");
    } catch { /* Storage is optional. Never store the chat or model credentials. */ }
  }

  function reconnectModel() {
    let choice;
    try { choice = window.sessionStorage.getItem("unipath-model-tab"); } catch { /* optional */ }
    return choice === "connected" || ((qwen.local || qwen.hosted) && choice !== "disconnected");
  }

  let connecting=null;
  function checkModel(){
    if(!canConnect)return;
    if(!connecting)connecting=connectModel().finally(()=>{connecting=null;});
    return connecting;
  }
  async function connectModel() {
    modelStatus = {configured:false, checking:true, model:"", error:""};
    updateConnectionPanels();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const model = await qwen.connect(ctrl.signal);
      modelStatus = {configured:true, checking:false, model, error:""};
      rememberModel(true);
      if (!qwen.hosted) notify(t("Local Qwen connected"));
    } catch (error) {
      modelStatus = {configured:false, checking:false, model:"", error:error.message || "offline"};
    } finally {
      clearTimeout(timer);
      updateConnectionPanels();
    }
  }
  function coachReply(turn, index) {
    return `<article class="coach-turn">
      <div class="coach-said" dir="auto">${escaped(turn.question)}</div>
      <div class="coach-reply" lang="${escaped(turn.locale)}" dir="${turn.locale === "ar" ? "rtl" : "auto"}">
        ${turn.quote&&!turn.text.includes(turn.quote)?`<blockquote dir="auto" class="coach-citation">${escaped(turn.quote)}</blockquote>`:""}
        ${turn.text.split(/\n+/).map(part => `<p>${escaped(part)}</p>`).join("")}
        <div class="coach-reply-actions">
          ${navigator.clipboard?.writeText?button("copy-coach",L("Copy reply","复制回答","複製回覆"),{index}):""}
          ${turn.quote ? `<button class="coach-quote" data-action="find-quote" data-index="${index}" type="button">${L("Show in draft","定位原句","定位原句")}</button>` : ""}
        </div>
      </div>
    </article>`;
  }

  function effortLabel(task,thread) {
    return qwen.needsDepth(task,thread.detailed,thread.input,!thread.input.trim())
      ? L("Deep review","深度分析","深度分析") : L("Quick reply","快速回答","快速回答");
  }

  function coachingPrompts(task) {
    return ({
      essay:[L("Where could I be more specific?","哪里可以写得更具体？","哪裏可以寫得更具體？"),L("Ask me one question about my experience.","问我一个能挖掘真实经历的问题。","問我一個能探索真實經歷的問題。")],
      outline:[L("Which scene should I open with?","哪个场景适合开头？","哪個場景適合開頭？")],
      school:[L("Which requirement should I check first?","最需要先核实哪条要求？","最需要先核實哪項要求？"),L("What could change your recommendation?","什么情况会改变建议？","甚麼情況會改變建議？")],
      majors:[L("What could I try in an hour?","一小时内可以试做什么？","一小時內可以試做甚麼？"),L("Which course might I find hardest?","我可能觉得哪门课最难？","我可能覺得哪門課最難？")],
      compare:[L("Which costs are still missing?","哪些费用还没有算进去？","哪些費用還沒有算進去？")],
      plan:[L("What could block another task?","哪件事可能耽误后续进度？","哪件事可能延誤後續進度？")],
      activities:[L("How could I show what I learned?","怎么呈现我的收获？","怎樣呈現我的收穫？")],
      aid:[L("What should I ask the aid office?","该向资助办公室问什么？","該向資助辦公室問甚麼？")],
    })[task] || [];
  }

  function coachMarkup(task) {
    const material = coachingMaterial(task);
    if (!material || (task === "compare" && material.schools.length < 2)) {
      conversations.get(task)?.controller?.abort();
      conversations.delete(task);
      return "";
    }
    if (!modelStatus.configured) return modelConnectionMarkup(task);
    const thread = conversation(task,material);
    const busy = Boolean(thread.controller);
    const started = thread.turns.length > 0;
    const modeButtons = task === "essay" ? `<div class="coach-modes" role="group" aria-label="${L("Reading focus","点评重点","點評重點")}">
      ${Object.entries(focusModes).filter(([key]) => (key !== "revision" || changedDraft() || (started && key === readingMode))).map(([key,labels]) =>
        `<button type="button" data-action="reading-mode" data-value="${key}" aria-pressed="${key === readingMode}">${L(...labels)}</button>`).join("")}</div>` : "";
    const hint = task === "essay" ? L("Which part still sounds generic?", "哪一句读起来最像套话？", "哪一句讀起來最像套話？") : L(...coachCopy[task]);
    const canSend = task !== "essay" || Boolean(state.draft.trim() || thread.input.trim());
    return `<div class="coach-chat">
      <div class="coach-heading"><strong>Qwen</strong><span class="coach-thinking" title="${L("Requested reasoning effort","请求的推理强度","要求的推理強度")}">${effortLabel(task,thread)}</span>${started ? `<button class="button button-quiet" type="button" data-action="clear-coach" data-task="${task}">${L("Start over","重新聊","重新聊")}</button>` : ""}</div>
      ${modeButtons}
      ${task==="essay" && !started && changedDraft() && previousReview?.feedback?
        `<details class="coach-previous"><summary>${L("Feedback on your previous draft","查看修改前的点评","查看修改前的評語")}</summary>
        <p dir="auto" lang="${escaped(previousReview.locale)}">${escaped(previousReview.feedback)}</p></details>`:""}
      ${coachOptions(task,thread)}
      ${started && thread.turns.length > 1 ? `<details class="coach-history"><summary>${L("Earlier messages","前面的对话","之前的對話")} (${thread.turns.length-1})</summary>${thread.turns.slice(0,-1).map(coachReply).join("")}</details>` : ""}
      <div class="coach-answer" aria-live="polite">
        ${started ? coachReply(thread.turns.at(-1),thread.turns.length-1) : ""}
        ${busy ? `<p class="coach-working"><span role="status">${L("Qwen is thinking and checking the details…","Qwen 正在思考并核对细节…","Qwen 正在思考並核對細節…")}</span> ${elapsed(thread.started)}</p>` : ""}
        ${thread.error ? `<p class="error" role="status">${connectionError(thread.error,thread.retry)}</p>` : ""}
        ${thread.stopped && !busy && !thread.error ? `<p class="note" role="status">${L("Stopped. Nothing new was saved and your question is still here.","已停止。没有保存新内容，你的问题仍保留。","已停止。沒有儲存新內容，你的問題仍保留。")}</p>` : ""}
      </div>
      ${!busy && (started || task!=="essay" || state.draft.trim()) ? `<div class="up-meta up-prompts">
        ${coachingPrompts(task).filter(q=>q!==thread.turns.at(-1)?.question).map(q=>button("prompt-coach",q,{task,prompt:q},"quiet",L("Ask Qwen · ","问 Qwen · ","問 Qwen · ")+q)).join("")}
        ${started && ["plan","activities","aid"].includes(task) ? button("task-from-coach",L("Turn advice into a task","把建议转为待办","把建議轉為待辦"),{task},"outline"):""}
      </div>` : ""}
      <label class="field"><span>${started ? L("Follow up","接着问","繼續問") : L("What should I focus on?","想让我重点看什么？","想我重點看甚麼？")}</span>
        <textarea rows="2" dir="auto" aria-keyshortcuts="Enter Control+Enter Meta+Enter" data-coach-question="${task}" maxlength="800" placeholder="${escaped(started ? L("Add a detail or ask another question…","补充当时的细节，或继续问…","補充當時的細節，或繼續問…") : hint)}"${busy ? " readonly" : ""}>${escaped(thread.input)}</textarea>
      </label>
      <div class="button-row">
        ${busy ? `<button type="button" class="button button-outline" data-action="stop-coach" data-task="${task}">${L("Stop","停止","停止")}</button>`
          : `<button type="button" class="button button-dark" data-action="ask-coach" data-task="${task}"${canSend ? "" : " disabled"}>${thread.error ? L("Try again","重试","重試") : started ? L("Ask a follow-up","继续追问","繼續追問") : task === "essay" ? L("Ask Qwen","问 Qwen","問 Qwen") : L(...coachCopy[task])}</button>`}
        ${task === "essay" && !busy ? `<button type="button" data-action="quick-review" class="button button-quiet"${canSend ? "" : " disabled"}>${L("Built-in review","本机快评","本機快評")}</button>` : ""}
      </div>
      ${qwen.hosted ? `<details class="up-mini-note"><summary>${L("Privacy & limits","隐私和限额","私隱與限額")}</summary><p>${serviceNotice()}</p></details>` : ""}
      <p class="note coach-scope">${qwen.hosted ? L("Sent to UniPath’s Qwen server · ","发送到 UniPath 的 Qwen 服务器 · ","傳送至 UniPath 的 Qwen 伺服器 · "):L("Shared on send · ","发送时使用 · ","傳送時使用 · ")}${L(...coachScope[task])}${task === "essay" && readingMode === "revision" ? L(" and previous draft","及上一稿","及上一稿") : ""}${started ? L(" and recent turns","及近期对话","及近期對話") : ""}</p>
      ${["aid","compare","school","plan"].includes(task) ? `<p class="note coach-scope">${L("Check requirements, costs and dates on the official pages.", "要求、费用和日期请以学校官网为准。", "要求、費用和日期請以院校官網為準。")}</p>` : ""}
    </div>`;
  }

  function coachPanel(task) {
    if (!canConnect) return "";
    return `<div class="ai-tray" id="coach-${task}">${coachMarkup(task)}</div>`;
  }

  function refreshCoach(task) {
    if (!canConnect) return;
    const target = document.querySelector("#coach-" + task);
    if (target) {
      const expanded=target.querySelector(".coach-tuning")?.open;
      const historyOpen=target.querySelector(".coach-history")?.open;
      const earlierOpen=target.querySelector(".coach-previous")?.open;
      target.innerHTML = coachMarkup(task);
      if (expanded!==undefined && target.querySelector(".coach-tuning"))target.querySelector(".coach-tuning").open=expanded;
      if(historyOpen)target.querySelector(".coach-history")?.setAttribute("open","");
      if(earlierOpen)target.querySelector(".coach-previous")?.setAttribute("open","");
      selects.mount(target);
    }
  }

  function refreshResponse(task) {
    if (task === "essay" && currentPage() === "essay" && essayTab === "draft") updateEssayFeedback();
    else refreshCoach(task);
  }

  function stopCoach(task) {
    const thread = conversations.get(task);
    if (thread) {
      thread.controller?.abort();
      thread.controller = null;
      thread.stopped = true;
      refreshResponse(task);
      document.querySelector(`[data-coach-question="${task}"]`)?.focus({preventScroll:true});
    }
  }

  function clearCoach(task) {
    conversations.get(task)?.controller?.abort();
    conversations.delete(task);
    if (task === "essay") {
      previousReview = null;
      readingMode = "reader";
      localFeedback = null;
    }
    refreshResponse(task);
  }

  function findQuote(index) {
    const turn = conversations.get("essay")?.turns[index];
    const quote = turn?.quote;
    const area = document.querySelector("#essay-draft");
    const start=turn?.passageStart || 0, exact=start+turn?.quoteStart;
    const offset = quote && area ? Number.isInteger(exact) && exact>=start && area.value.slice(exact,exact+quote.length)===quote ?
      exact : area.value.indexOf(quote,start) : -1;
    if (offset < 0) return;
    area.focus();
    area.setSelectionRange(offset, offset + quote.length);
  }

  function quickReview() {
    if (!state.draft.trim()) return;
    localFeedback = coach.review(state.draft, state.prompt);
    essayFeedbackDraft = state.draft;
    essayFeedbackPrompt = state.prompt;
    updateEssayFeedback();
  }

  async function requestAI(task, fresh = false) {
    if (!modelStatus.configured || !Object.hasOwn(coachCopy,task)) return;
    const context = coachingMaterial(task);
    if (!context || (task === "compare" && context.schools.length < 2)) return;
    const thread = conversation(task,context);
    if (thread.controller) return;
    const typed = thread.input.trim();
    if (task === "essay" && !state.draft.trim() && !typed) return;
    if (!fresh && thread.turns.length && !typed) {
      document.querySelector(`[data-coach-question="${task}"]`)?.focus();
      notify(L("Type a follow-up first.","先写下你想追问的内容。","先寫下你想追問的內容。"));
      return;
    }
    if (task === "outline" && !Object.values(state.outline).some(item => item.trim()) && !typed) {
      document.querySelector("[data-outline]")?.focus();
      notify(L("Add a memory to your outline first.","先在提纲里写一件你记得的事。","先在大綱裏寫一件你記得的事。"));
      return;
    }
    const history = fresh && !typed ? [] : thread.turns;
    const question = typed || (task === "essay" ? L(...focusModes[readingMode]) : L(...coachCopy[task]));
    if (task === "essay") localFeedback = null;
    const ctrl = new AbortController();
    thread.controller = ctrl;
    thread.started = Date.now();
    thread.error = "";
    thread.stopped = false;
    const previous = task === "essay" && readingMode === "revision" ? (thread.baseline || previousReview?.draft || "") : "";
    if (previous) thread.baseline = previous;
    const timer = setTimeout(() => ctrl.abort(), qwen.hosted ? 98000 : 610000);
    refreshResponse(task);
    const current = () => thread.controller === ctrl && conversations.get(task) === thread;
    const panel=document.querySelector("#coach-"+task);
    panel?.querySelector('[data-action="stop-coach"]')?.focus({preventScroll:true});
    try {
      const answer = await qwen.answer({task,context,question,locale:i18n.locale,history,
        choice:replyLanguage, preset:!typed, detailed:thread.detailed, passage:thread.passage,
        focus:task === "essay" ? readingMode : "", previous},ctrl.signal);
      if (!current() || ctrl.signal.aborted) return;
      thread.turns = [...history,{question,passageStart:thread.passageStart,...answer}].slice(-8);
      thread.input = "";
      if (task === "essay" && context.draft.trim()) previousReview = {draft:context.draft,prompt:context.prompt,feedback:answer.text,locale:answer.locale};
    } catch (error) {
      if (current()) thread.retry = error.retry || 0;
      if (current()) thread.error = ctrl.signal.aborted ? "timeout" :
        error instanceof SyntaxError ? "incomplete" : error.message || "offline";
    } finally {
      clearTimeout(timer);
      if (current()) {
        const stillHere=panel?.contains(document.activeElement);
        thread.controller = null;
        refreshResponse(task);
        if(stillHere){
          panel.querySelector("[data-coach-question]")?.focus({preventScroll:true});
          const answer=panel.querySelector(".coach-answer");
          const box=answer?.getBoundingClientRect();
          if(box && (box.top<64 || box.top>innerHeight*.78))answer.scrollIntoView({block:"start"});
        }
      }
    }
  }

  function exportEssay() {
    const parts = [];
    const essay = W.currentEssay(state);
    if (state.prompt.trim()) parts.push(t("APPLICATION PROMPT") + "\n" + state.prompt.trim());
    if (state.draft.trim()) parts.push(t("DRAFT") + "\n" + state.draft.trim());
    const outline = writing.outline(outlinePrompts).filter(item => state.outline[item.id]?.trim());
    if (outline.length) parts.push(t("OUTLINE") + "\n" + outline.map(item => t(item.label) + "\n" + state.outline[item.id].trim()).join("\n\n"));
    if (!parts.length) {
      notify(t("Add a draft or outline before exporting."));
      return;
    }
    // A short header identifies the essay without adding profile details.
    const title = writing.name(essay);
    const count = essay.unit === "chars" ? Array.from(state.draft).length : coach.wordCount(state.draft);
    const unit = essay.unit === "chars" ? L("characters","字符","字元") : L("words","词","詞");
    const header = [title, count + (essay.limit ? " / " + essay.limit : "") + " " + unit,
      ...essay.links.map(id => W.appName(W.byId(state, id))).filter(Boolean)].join("\n");
    const slug = title.normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "essay";
    downloadFile(header + "\n\n" + parts.join("\n\n") + "\n", "unipath-" + slug + ".txt", "text/plain;charset=utf-8");
    notify(t("Essay text exported."));
  }

  function downloadFile(content, filename, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportWorkspace() {
    const backup = { format: backupFormat, version: backupVersion, workspace: state };
    downloadFile(JSON.stringify(backup, null, 2) + "\n", "unipath-backup-" + todayDate() + ".json", "application/json");
    try { if(!unsaved&&!storageChanged)window.localStorage.setItem(backupKey, todayDate()); } catch { /* The reminder is optional. */ }
    notify(t("Workspace backup downloaded."));
    if (currentPage() === "overview" && !dialog.open) render();
  }

  // Remind only when there is work worth keeping and no recent download from this browser.
  const backupKey = "unipath-last-backup-v1";
  const snoozeKey = "unipath-backup-snooze-v1";
  function stored(key) {
    try { return window.localStorage.getItem(key) || ""; } catch { return ""; }
  }
  function lastBackup() {
    const value = stored(backupKey);
    return validDate(value) ? value : "";
  }
  function backupDue() {
    const work = state.applications.length > 0 || state.saved.length >= 3 ||
      state.essays.some(item => item.draft.trim().length > 200 || item.versions.length > 0);
    if (!work || !storageAvailable) return false;
    const snoozed = stored(snoozeKey);
    if (validDate(snoozed) && snoozed > todayDate()) return false;
    const last = lastBackup();
    return !last || (Date.parse(todayDate()) - Date.parse(last)) / 86400000 > 30;
  }

  async function restoreWorkspace(form) {
    const file = form.elements.backup.files[0];
    const submit = form.querySelector('button[type="submit"]');
    const error = form.querySelector("#backup-error");
    error.hidden = true;
    submit.disabled = true;
    let backup,restored;
    try {
      if (!file || file.size > 6 * 1024 * 1024) throw new Error("Invalid file size");
      backup = JSON.parse(await file.text());
      if (backup?.format !== backupFormat || ![1,backupVersion].includes(backup.version) || !isRecord(backup.workspace) ||
          !isRecord(backup.workspace.profile) || !Array.isArray(backup.workspace.tasks) || !Array.isArray(backup.workspace.saved)) {
        throw new Error("Invalid backup");
      }
      if(!directoryReady() && deferred?.needsRecords(JSON.stringify(backup.workspace))){
        try{await catalog.ensureDirectory();}
        catch{
          error.textContent=L("Connect to load the saved schools, then retry. Your workspace was not changed.","请联网加载备份中的院校后重试，当前工作区未改动。","請連線載入備份中的院校後重試，目前的工作區未變更。");
          error.hidden=false;submit.disabled=false;return;
        }
      }
      restored = normalizeWorkspace(backup.workspace);
      if(backup.workspace.personalSchools!==undefined &&
        (!Array.isArray(backup.workspace.personalSchools) || backup.workspace.personalSchools.length!==(restored.personalSchools?.length||0)))
        throw new Error("Incomplete personal school records");
      if (!W.completeImport(backup.workspace,restored,backup.version)) throw new Error("Incomplete backup");
    } catch {
      error.textContent = t("Choose a valid UniPath backup JSON file (up to 6 MB).");
      error.hidden = false;
      submit.disabled = false;
      return;
    }
    if (!dialog.open || !dialog.contains(form)) return;
    const preview = [
      t("Your shortlist")+" · "+restored.saved.length,
      ...(restored.personalSchools?.length?[L("My school entries","我补充的院校","我補充的院校")+" · "+restored.personalSchools.length]:[]),
      t("Application plan")+" · "+restored.applications.length,
      L("Essays","文书","文書")+" · "+restored.essays.length,
      L("Personal tasks","个人任务","個人任務")+" · "+restored.tasks.length,
    ].join("\n");
    if (!window.confirm(preview+"\n\n"+t("Replace this browser’s UniPath workspace with the selected backup?"))) {
      submit.disabled = false;
      return;
    }
    resetCoaching();
    planner.reset();
    writing.reset(true);
    state = restored;
    comparison.reset();compareReturn=null;
    catalog.usePersonal(state.personalSchools);
    majors.reset();
    filters = defaultFilters();
    destination = "";
    guideDestination = "";
    requiredPreferences.clear();
    finder.reset();
    withinBudgetOnly = false;
    removedTask = null;
    localFeedback = null;
    saveState();
    dialog.close();
    render();
    notify(t(storageAvailable ? "Workspace restored." : "Workspace restored for this tab. Browser storage is unavailable."));
  }

  function outlineToDraft() {
    const sentences = writing.outline(outlinePrompts).map(item => (state.outline[item.id] || "").trim()).filter(Boolean);
    if (!sentences.length) {
      notify(t("Add an outline note first."));
      return;
    }
    const updatedDraft = [state.draft.trim(), ...sentences].filter(Boolean).join("\n\n");
    if (updatedDraft.length > 20000) {
      notify(L("This would exceed 20,000 characters.","会超过 20,000 字符。","會超過 20,000 字元。"));
      return;
    }
    W.checkpoint(W.currentEssay(state));
    writing.changed();
    state.draft = updatedDraft;
    saveState();
    essayTab = "draft";
    render();
    document.querySelector("#essay-draft")?.focus();
  }

  function button(action, label, values = {}, variant = "quiet", aria = "") {
    const attrs = Object.entries(values).filter(([,v]) => v != null).map(([key,v]) => ` data-${key}="${escaped(v)}"`).join("");
    return `<button type="button" class="button button-${variant}" data-action="${action}"${attrs}${aria ? ` aria-label="${escaped(aria)}"` : ""}>${escaped(label)}</button>`;
  }

  function openDialog(context, title, html) {
    dialogContext = context;
    dialog.innerHTML = dialogHeader(title) + html;
    selects.mount(dialog);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector(".dialog-close")?.focus({preventScroll:true});
  }

  const ui = {
    get state(){ return state; }, get context(){ return dialogContext; },
    years:yearNames,seasons:window.UniPathProfile.seasons,
    countryCount:code => countsByCountry[code] || 0, countryCounts:countsByCountry, worldCount:() => worldListings,
    elapsed, validDestinations, regionChoices, site:school => school?.admissionsUrl || school?.website || "",
    backupDue, lastBackup,
    snoozeBackup(){
      const later = new Date(Date.parse(todayDate()) + 14 * 86400000).toISOString().slice(0, 10);
      try { window.localStorage.setItem(snoozeKey, later); } catch { /* optional */ }
    },
    openAssistant:opts=>assistant?.open(opts),
    askWithoutPage:text=>assistant?.fromSearchBar(text) || false,
    searchOnline:()=>canConnect&&(modelStatus.configured||(qwen.hosted&&reconnectModel())),
    async prepareModel(){
      if(!canConnect)return false;
      if(!modelStatus.configured)await checkModel();
      return modelStatus.configured;
    },
    savedSchools(){
      if(!state.saved.length){navigate("schools");return;}
      filters={query:"",programQuery:""};destination="";requiredPreferences.clear();withinBudgetOnly=false;
      finder.openSaved();navigate("schools");
    },
    restoreSetup(){
      showProfile();
      const upload=dialog.querySelector('#restore-workspace input');
      upload?.focus();upload?.scrollIntoView({block:"center"});
    },
    saveStudentProfile(next){
      assistant?.reset();
      state.profile=next;
      filters=defaultFilters();requiredPreferences.clear();destination="";
      withinBudgetOnly=false;finder.reset();majors.reset();
      const stored=saveState();render();return stored;
    },
    main, dialog, e:escaped, btn:button, link:linkButton, officialLink, selectField, dateLabel, todayDate, deadline, notify,
    open:openDialog, showSchool, schoolPrograms, saveButton, routeInfo:(school,title)=>details.routeInfo(school,title), location:schoolLocation, evidence:app=>details.source(app), save:saveState, render, renderKeeping:renderKeepingTaskDraft, page:currentPage, go:navigate,
    currentPlanTab:()=>planTab,
    plan(tab,task){ planTab = tab; guideDestination = ""; deadlineFocus = task || ""; },
    afterBudget(){ if (!hasBudgets()) withinBudgetOnly = false; },
    checklist:checklistMarkup, header:pageHeader, segment, guide:guideMarkup, majorNames, resource:resourceMarkup,
    aid:aidMarkup, schoolLinks:schoolReferenceLinks, coach:coachPanel, schoolCard, download:downloadFile,
    essayName:item => writing.name(item),
    startingProjects:()=>majors.startingProjects(),
    openWriting:id=>writing.actions["plan-essay"]({dataset:{application:id}}),
    refresh:refreshCoach, settings:settingNames, types:typeNames, habits:habitNames,
    estimateChance:school=>estimateAdmissionChance(school,null,state.profile),
    recommendedSchools:(limit=3)=>finder.topMatches(limit),
    get filters(){ return filters; }, set filters(next){ filters=next; }, defaultFilters, criterionNames,
    get country(){ return destination; }, set country(value){destination=value;},
    get withinBudget(){return withinBudgetOnly;}, set withinBudget(value){ withinBudgetOnly=value; }, required:requiredPreferences,
    explore(ids){
      if (dialog.open) dialog.close();
      filters = {...defaultFilters(),major:"", topics:ids};
      destination = ""; requiredPreferences.clear(); withinBudgetOnly = false; finder.reset();
      navigate("schools");
    },
    canConnect, connected:()=>modelStatus.configured, hosted:Boolean(qwen?.hosted),
    serviceError:err=>connectionError(err?.message,err?.retry),
    connectHelp(){ notify(L("Connect Qwen to continue.","请先连接 Qwen。","請先連接 Qwen。")); showProfile(); dialog.querySelector('[data-action="check-model"]')?.focus(); },
    fast:(task,context,signal,emit) => qwen.fast({task,context,choice:replyLanguage,locale:i18n.locale},signal,emit),
    resetEssay(){
      for (const key of ["essay","outline"]) {
        conversations.get(key)?.controller?.abort();
        conversations.delete(key);
      }
      previousReview = localFeedback = null;
      readingMode = "reader";
      essayTab = "draft";
    },
    invalidateWriting(){ previousReview = null; updateEssayFeedback(); },
    compareDraft(draft){
      this.resetEssay();
      previousReview = {draft,prompt:state.prompt};
      readingMode = "revision";
      render();
      requestAI("essay",true);
    },
  };
  const planner = window.UniPathPlanner.create(ui);
  const writing = window.UniPathWriting.create(ui,planner);
  const majors = window.UniPathMajors.create(ui);
  const finder = window.UniPathFinder.create(ui);
  const details = window.UniPathDetails.create(ui,planner,finder);
  const overview=window.UniPathOverview.create(ui,planner);
  const student=window.UniPathProfile.create(ui);
  const personal=window.UniPathPersonalSchools.create(ui);
  const extraForms = { ...personal.forms,...planner.forms, ...writing.forms, ...majors.forms, ...finder.forms, ...details.forms };

  const actions = {
    ...overview.actions,...student.actions,...personal.actions,
    profile: showProfile,
    "toggle-completed": b=>{
      hideCompleted=!hideCompleted;
      renderKeepingTaskDraft();
      main.querySelector('[data-action="toggle-completed"]')?.focus({preventScroll:true});
    },
    "close-dialog": () => dialog.close(),
    "school-detail": button => showSchool(button.dataset.school),
    "toggle-save": button => toggleSchool(button.dataset.school),
    "pick-school":b=>changePick(b.dataset.school,b),
    "remove-pick":b=>changePick(b.dataset.school,b),
    "reset-picks":()=>{comparison.reset();updatePicks();main.querySelector('.result-actions a[href="#compare"]')?.focus();},
    "export-workspace": exportWorkspace,
    "save-this-tab":keepTab,
    "use-saved-tab":openStoredTab,
    "backup-now": () => {
      exportWorkspace();
      main.querySelector(".dash-welcome .button")?.focus({preventScroll:true});
    },
    "edit-task": button => showTaskEditor(button.dataset.task),
    ...planner.actions,
    "choose-destination": button => chooseDestination(button.dataset.country, button.dataset.from === "world"),
    "guide-for": button => {
      if (dialog.open) dialog.close();
      planTab = "guide";
      guideDestination = Object.hasOwn(catalog.countryOptions, button.dataset.country) ? button.dataset.country : "";
      navigate("plan");
    },
    "world-done":()=>{
      toggleWorld(false);
      main.querySelector("#school-count")?.scrollIntoView({block:"nearest"});
    },
    "reload-directory":()=>{directoryFailure=false;render();},
    "world-panel": button => {
      if (currentPage() !== "schools") return;
      toggleWorld(button.dataset.open === "1" ? true : !worldOpen);
      if (worldOpen) main.querySelector("#world-panel")?.scrollIntoView({block:"nearest"});
    },
    "clear-search": () => {
      filters.query = "";
      finder.clearPhrase();
      const input = document.querySelector("#school-filters [name=query]");
      input.value = "";
      updateSchoolResults();
      (input.closest("details")?.open?input:main.querySelector("#school-request"))?.focus({preventScroll:true});
    },
    "remove-preference": button => {
      const key = button.dataset.preference;
      if (rankingFields.includes(key)) clearRankingPreferences([key]);
    },
    "clear-preferences": () => clearRankingPreferences(rankingFields),
    "clear-program": () => {
      filters.programQuery = "";
      finder.clearPhrase();
      const input = main.querySelector('[name="programQuery"]');
      input.value = "";
      updateSchoolRefinements();
      updateSchoolResults();
      (input.closest("details")?.open?input:main.querySelector("#school-request"))?.focus({preventScroll:true});
    },
    "within-budget": () => {
      finder.manual();
      withinBudgetOnly = !withinBudgetOnly;
      const toggle = main.querySelector('[data-action="within-budget"]');
      toggle.setAttribute("aria-pressed", String(withinBudgetOnly));
      updateSchoolResults();
      toggle.focus({ preventScroll: true });
    },
    "require-all": () => {
      finder.manual();
      for (const key of rankingFields) {
        if (filters[key]) requiredPreferences.add(key);
      }
      updateSchoolRefinements();
      updateSchoolResults();
      focusAction("require-all");
    },
    "relax-requirements": () => {
      finder.manual();
      requiredPreferences.clear();
      updateSchoolRefinements();
      updateSchoolResults();
      main.querySelector("[data-required-preference]")?.focus();
    },
    ...finder.actions, ...details.actions,
    "essay-tab": button => {
      writing.discard();
      essayTab = button.dataset.value;
      render();
      main.querySelector(`[data-action="essay-tab"][data-value="${essayTab}"]`).focus();
    },
    "plan-tab": button => {
      planTab = button.dataset.value;
      render();
      main.querySelector(`[data-action="plan-tab"][data-value="${planTab}"]`).focus();
    },
    "review-essay": () => {
      if(modelStatus.configured)void requestAI("essay",true);
      else quickReview();
      const panel=document.getElementById("writing-feedback");
      if(panel && panel.getBoundingClientRect().top>innerHeight*.48){
        panel.focus({preventScroll:true});
        panel.scrollIntoView({block:"start"});
      }
    },
    "quick-review": quickReview,
    "ask-coach": button => requestAI(button.dataset.task),
    "prompt-coach": b => {
      const area = document.querySelector(`[data-coach-question="${b.dataset.task}"]`);
      if (!area) return;
      const suffix = b.dataset.prompt;
      const sendNow=!area.value.trim();
      if (!area.value.endsWith(suffix)) area.value = [area.value.trim(),suffix].filter(Boolean).join(" ").slice(0,area.maxLength);
      area.dispatchEvent(new Event("input",{bubbles:true}));
      if(sendNow)void requestAI(b.dataset.task);
      else area.focus();
    },
    "copy-coach": async b=>{
      const task=b.closest(".ai-tray")?.id.slice(6);
      const turn=conversations.get(task)?.turns[Number(b.dataset.index)];
      if(!turn)return;
      try{
        await navigator.clipboard.writeText([turn.quote&&!turn.text.includes(turn.quote)?turn.quote:"",turn.text].filter(Boolean).join("\n\n"));
        b.textContent=L("Copied","已复制","已複製");
        setTimeout(()=>{if(b.isConnected)b.textContent=L("Copy reply","复制回答","複製回覆");},1800);
      }catch{notify(L("Select the reply to copy it.","选中回答文字即可复制。","選取回覆文字即可複製。"));}
    },
    "task-from-coach": b => {
      const last = conversations.get(b.dataset.task)?.turns.at(-1)?.text;
      if (!last) return;
      const selected = window.getSelection()?.toString()?.trim();
      const title = (selected && last.includes(selected) ? selected : last.trim().split(/\n|[。！？]|[.!?]\s/).filter(Boolean).at(-1) || last).trim().slice(0,100);
      planner.suggestions([{title,origin:"coach-"+b.dataset.task+"-"+W.clean(title)}]);
    },
    "stop-coach": button => stopCoach(button.dataset.task),
    "clear-coach": button => clearCoach(button.dataset.task),
    "find-quote": button => findQuote(Number(button.dataset.index)),
    "use-passage": () => choosePassage(false),
    "clear-passage": () => choosePassage(true),
    "coach-depth": button => {
      const thread = conversations.get(button.dataset.task);
      if (!thread || thread.controller) return;
      thread.detailed = !thread.detailed;
      refreshCoach(button.dataset.task);
    },
    "reading-mode": button => {
      if (!Object.hasOwn(focusModes,button.dataset.value) || readingMode === button.dataset.value) return;
      const last = conversations.get("essay");
      readingMode = button.dataset.value;
      const thread = conversation("essay",coachingMaterial("essay"));
      thread.input = last?.input || "";
      thread.passage = last?.passage;
      thread.passageStart = last?.passageStart;
      updateEssayFeedback();
      main.querySelector(`[data-action="reading-mode"][data-value="${readingMode}"]`)?.focus({preventScroll:true});
    },
    "disconnect-model": () => {
      planner.stopSchedule(); finder.cancel();majors.stop();
      rememberModel(false);
      writing.discard(); writing.updatePreview();
      resetCoaching();
      modelStatus = {configured:false,checking:false,model:"",error:""};
      updateConnectionPanels();
    },
    ...writing.actions, ...majors.actions,
    "outline-to-draft": outlineToDraft,
    "export-essay": exportEssay,
    "check-model": checkModel,
    "delete-task": button => {
      const index = state.tasks.findIndex(task => task.id === button.dataset.task);
      if (index < 0) return;
      const task = state.tasks[index];
      removedTask = { task, index, completed: state.completed[task.id] === true };
      state.tasks.splice(index, 1);
      delete state.completed[task.id];
      saveState();
      renderKeepingTaskDraft();
      main.querySelector('[data-action="undo-task"]')?.focus();
      notify(t("Personal task removed."));
    },
    "undo-task": () => {
      if (!removedTask) return;
      const { task, index, completed } = removedTask;
      removedTask = null;
      state.tasks.splice(index, 0, task);
      if (completed) state.completed[task.id] = true;
      saveState();
      renderKeepingTaskDraft();
      main.querySelector(`[data-action="edit-task"][data-task="${task.id}"]`)?.focus();
      notify(t("Personal task restored."));
    },
  };

  document.addEventListener("click", event => {
    if (event.target.closest(".skip-link")) {
      event.preventDefault();
      main.focus();
      return;
    }
    const button = event.target.closest("[data-action]");
    if (button) {
      actions[button.dataset.action]?.(button);
      return;
    }
    const card = event.target.closest(".school-card");
    if (card && !event.defaultPrevented && !event.target.closest("a, button, label, input")) {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !card.contains(selection.anchorNode)) {
        card.querySelector('[data-action="school-detail"]')?.click();
      }
      return;
    }
  });

  dialog.addEventListener("close", () => { if (!dialog.open) dialogContext = null; });

  let searchTimer = 0;
  function updateDiscoveryInput(target) {
    if (target.matches("#school-filters input")) {
      if (filters[target.name] === target.value) return;
      finder.clearPhrase();
      filters[target.name] = target.value;
      clearTimeout(searchTimer);
      if (searchDelay && target.value.trim()) searchTimer = setTimeout(() => { if (currentPage() === "schools") updateSchoolResults(); }, searchDelay);
      else updateSchoolResults();
    } else majors.input(target);
  }

  document.addEventListener("keydown", event => {
    if(event.isComposing || event.keyCode===229)return;
    if(event.key==="Escape" && event.target.id==="school-request" && event.target.closest('form')?.getAttribute("aria-busy")==="true"){
      event.preventDefault();finder.actions["cancel-find"]();return;
    }
    if (event.key !== "Enter" || event.shiftKey || event.altKey) return;
    if(event.target?.dataset?.coachQuestion && !(event.ctrlKey || event.metaKey) && window.matchMedia("(pointer: coarse)").matches)return;
    const task = event.target?.dataset?.coachQuestion;
    if (!task) return;
    event.preventDefault();
    requestAI(task);
  });

  document.addEventListener("compositionend", ({ target }) => updateDiscoveryInput(target));

  document.addEventListener("input", ({ target, isComposing }) => {
    if (writing.input(target) || finder.input(target) || details.input(target)) return;
    if (target.matches("#school-filters input") || target.id === "major-interests") {
      if (!isComposing) updateDiscoveryInput(target);
    } else if (target.matches("#school-plan-form input[type=number]")) {
      const school = catalog.getSchool(dialogContext.id);
      const form = target.closest("form");
      const draft = plans.normalize(Object.fromEntries(new FormData(form)), validDate);
      form.querySelector("#cost-estimate").textContent = plans.describeCost(school, draft) || t("Enter tuition and living costs to estimate your annual cost.");
    } else if (target.id === "essay-draft" || target.id === "essay-prompt") {
      const field = target.id === "essay-draft" ? "draft" : "prompt";
      writing.changed();
      state[field] = target.value;
      if (field === "prompt") {
        previousReview = null;
        readingMode = "reader";
      }
      updateEssayFeedback();
      saveState();
    } else if (target.hasAttribute("data-outline")) {
      writing.changed();
      state.outline = { ...state.outline, [target.dataset.outline]: target.value };
      refreshCoach("outline");
      saveState();
    } else if (target.hasAttribute("data-coach-question")) {
      const thread = conversations.get(target.dataset.coachQuestion);
      if (thread) {
        thread.input = target.value;
        const badge = target.closest(".coach-chat")?.querySelector(".coach-thinking");
        if (badge) badge.textContent = effortLabel(target.dataset.coachQuestion,thread);
        if (target.dataset.coachQuestion === "essay") {
          const ask = document.querySelector('[data-action="ask-coach"][data-task="essay"]');
          if (ask) ask.disabled = !state.draft.trim() && !thread.input.trim();
        }
      }
    }
  });

  document.addEventListener("change", ({ target }) => {
    if (planner.change(target) || writing.change(target) || majors.change(target) || finder.change(target)) return;
    if (target.hasAttribute("data-reply-language")) {
      if (target.value !== "auto" && !Object.hasOwn(qwen.languages,target.value)) return;
      replyLanguage = target.value;
      try { window.localStorage.setItem(replyPreference,replyLanguage); } catch { /* optional */ }
      for (const control of document.querySelectorAll("select[data-reply-language]")) {
        control.value = replyLanguage;
        selects.sync(control);
      }
    } else if(target.name==="compare-school"){
      assistant?.refresh();
    } else if (target.id==="world-many") {
      worldMany=target.checked;
    } else if (target.name==="provider-route") {
      finder.manual();
      filters.route=target.value;
      updateSchoolResults();
    } else if (target.matches("#school-filters select")) {
      finder.manual();
      filters[target.name] = target.value;
      if (!target.value) requiredPreferences.delete(target.name);
      updateSchoolRefinements();
      updateSchoolResults();
    } else if (target.matches("#school-refinements input[data-required-preference]")) {
      const field = target.dataset.requiredPreference;
      if (!rankingFields.includes(field) || !filters[field]) return;
      finder.manual();
      if (target.checked) requiredPreferences.add(field);
      else requiredPreferences.delete(field);
      updateSchoolResults();
    } else if (target.name === "guide-country") {
      if (target.value !== "other" && !guideCountries().includes(target.value)) return;
      guideDestination = target.value;
      render();
      selects.focus(main.querySelector('[name="guide-country"]'), { preventScroll: true });
    } else if (target.hasAttribute("data-task-key")) {
      state.completed = { ...state.completed, [target.dataset.taskKey]: target.checked };
      const key = target.dataset.taskKey;
      renderKeepingTaskDraft();
      main.querySelector(`[data-task-key="${key}"]`)?.focus({preventScroll:true});
      saveState();
    }
  });

  document.addEventListener("submit", event => {
    const form = event.target;
    if (form.id === "up-school-options") {
      event.preventDefault();
      return;
    }
    if (Object.hasOwn(extraForms,form.id)) {
      event.preventDefault();
      extraForms[form.id](form);
    } else if (form.id === "restore-workspace") {
      event.preventDefault();
      void restoreWorkspace(form);
    } else if (form.id === "add-task" || form.id === "edit-task") {
      event.preventDefault();
      const data = new FormData(form);
      const title = textField(data.get("title"),100).trim();
      if (!title) {
        form.elements.title.focus();
        return;
      }
      const date = validDate(data.get("date")) ? data.get("date") : "";
      const editing = form.id === "edit-task";
      const id = editing ? dialogContext?.id : "custom:" + (window.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2));
      if (editing) {
        state.tasks = state.tasks.map(task => task.id === id ? { ...task, title, date } : task);
        dialog.close();
      } else state.tasks = [...state.tasks, { id, title, date, scope: state.activeApplication }];
      saveState();
      render();
      if (editing) main.querySelector(`[data-action="edit-task"][data-task="${id}"]`)?.focus();
      else document.querySelector("#add-task [name=title]")?.focus();
      notify(t(editing ? "Personal task updated." : "Personal task added."));
    }
  });

  window.addEventListener("storage",event=>{
    if(event.key===storageKey||event.key===null)checkOtherTab();
  });
  window.addEventListener("pageshow",checkOtherTab);
  window.addEventListener("beforeunload",event=>{
    if(unsaved){event.preventDefault();event.returnValue=true;}
  });
  const schoolsLink=document.querySelector('[data-nav="schools"]');
  function prefetchSchools(){
    if(!directoryReady())void catalog.ensureDirectory().then(()=>{directoryFailure=false;}).catch(()=>{});
  }
  schoolsLink?.addEventListener("pointerenter",prefetchSchools,{once:true});
  schoolsLink?.addEventListener("focus",prefetchSchools,{once:true});
  window.addEventListener("hashchange", () => render(true));
  window.addEventListener("unipath:locale", () => {
    writing.discard();
    finder.cancel();majors.stop();
    for (const thread of conversations.values()) {
      thread.controller?.abort();
      thread.controller = null;
      thread.error = "";
    }
    if (localFeedback && essayFeedbackDraft === state.draft && essayFeedbackPrompt === state.prompt) {
      localFeedback = coach.review(state.draft, state.prompt);
    }
    renderKeepingTaskDraft();
    updateModelIndicator();
  });
  render();
  if(canConnect && window.UniPathAssistantBridge && window.UniPathAssistant){
    assistant=window.UniPathAssistantBridge.create(ui,{
      finder,majors,material:coachingMaterial,
      answer:(request,signal,emit)=>qwen.answer({...request,locale:i18n.locale,choice:replyLanguage},signal,emit),
      reconnect:async()=>{await checkModel();return modelStatus.configured;},
      writerTab:()=>essayTab,review:()=>actions["review-essay"](),
      status:()=>modelStatus.checking?t("Checking Qwen"):modelStatus.error?connectionError(modelStatus.error):"",
    });
  }
  if (readError) notify(L("The saved workspace couldn’t be read. Restore a backup in settings.","本地记录无法读取，请在设置中恢复备份。","本機記錄無法讀取，請在設定中還原備份。"));

  if(!readError)student.welcome();
  if (canConnect && reconnectModel()) checkModel();
  else updateModelIndicator();
})();
