// Persistent data and cross-page rules. IDs, never translated titles, join records.
(() => {
  "use strict";
  const catalog = window.Admissions;
  const plans = window.UniPathSchoolPlans;
  const { t, localize: L } = window.UniPathI18n;
  const general = "general";
  const outlines = ["motivation", "preparation", "experience"];
  const materials = ["transcript", "recommendation", "tests", "certificate", "portfolio", "translation"];
  const lifeKeys = ["housing", "firstYear", "transit", "quiet", "warm", "cool", "walkable", "clubs"];
  const idFor = prefix => prefix + "-" + (window.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2));
  const entries = x => Array.isArray(x) ? x : [];
  const text = (x, limit = 100) => typeof x === "string" ? x.slice(0, limit) : "";
  const clean = x => text(x, 500).normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const unique = x => [...new Set(x)];
  const validId = id => typeof id === "string" && /^[a-z][a-z0-9-]{1,100}$/i.test(id);
  const validDate = value => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  };
  function safeUrl(value) {
    try {
      const url = new URL(text(value, 1000));
      return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch { return ""; }
  }
  function zone(value) {
    if (!text(value, 64) || value.length > 64) return "";
    try { return new Intl.DateTimeFormat("en", {timeZone:value}).resolvedOptions().timeZone; }
    catch { return ""; }
  }
  function official(raw) {
    const date = validDate(raw?.date) ? raw.date : "";
    const source = safeUrl(raw?.source);
    const timezone = zone(raw?.timezone);
    return date && source && timezone ? {date, source, timezone, checked:validDate(raw.checked) ? raw.checked : ""} : null;
  }
  function conditionMap(raw, keys, options) {
    return Object.fromEntries(keys.filter(key => options.includes(raw?.[key])).map(key => [key, raw[key]]));
  }
  function application(schoolId, raw = {}, id = idFor("app")) {
    return {
      id, schoolId, program:"", due:"", note:"", ...plans.normalize(raw, validDate),
      cycle:text(raw.cycle, 60).trim(), round:text(raw.round, 60).trim(),
      applicant:text(raw.applicant, 80).trim(), curriculum:text(raw.curriculum, 60).trim(),
      official:official(raw.official), archived:raw.archived === true,
      stepDates:Object.fromEntries(["requirements","start","records","essay","aid"].filter(key => validDate(raw.stepDates?.[key])).map(key => [key,raw.stepDates[key]])),
      materials:conditionMap(raw.materials, materials, ["needed", "ready", "sent", "waived"]),
      gaps:conditionMap(raw.gaps, ["entry","subjects","language","work","writing","funding"], ["met","gap","na"]),
      requirements:text(raw.requirements, 1500), requirementsUrl:safeUrl(raw.requirementsUrl),
      checked:validDate(raw.checked) ? raw.checked : "",
    };
  }
  const applicationKey = app => [app.schoolId,app.program,app.cycle,app.round].map(clean).join("\u001f");
  function content(raw = {}) {
    const order = unique([...entries(raw.order).filter(key => outlines.includes(key)), ...outlines]);
    return {
      prompt:text(raw.prompt, 3000), draft:text(raw.draft, 20000), order,
      outline:Object.fromEntries(outlines.map(key => [key, text(raw.outline?.[key], 2000)])),
      limit:Number.isInteger(raw.limit) && raw.limit > 0 && raw.limit <= 20000 ? raw.limit : 0,
      unit:raw.unit === "chars" ? "chars" : "words",
    };
  }
  function essay(raw = {}, id = idFor("essay")) {
    return {
      id, ...content(raw), title:text(raw.title, 120).trim(),
      kind:raw.kind === "supplement" ? "supplement" : "main",
      links:unique(entries(raw.links).filter(validId)), done:raw.done === true && !!text(raw.draft,20000).trim(),
      versions:entries(raw.versions).filter(v => v && typeof v.draft === "string").map(v => ({
        ...content(v), time:Number.isSafeInteger(v.time) && v.time > 0 && v.time < 8640000000000000 ? v.time : 0,
      })),
      source:safeUrl(raw.source), notes:text(raw.notes, 2500),
    };
  }
  function checkpoint(item) {
    const value = content(item);
    const last = item.versions.at(-1);
    if (last && JSON.stringify(content(last)) === JSON.stringify(value)) return false;
    item.versions.push({ ...value, time:Date.now() });
    return true;
  }
  const currentEssay = s => s.essays.find(item => item.id === s.activeEssay) || s.essays[0];
  const byId = (s, id = s.activeApplication) => s.applications.find(a => a.id === id);
  function forSchool(s, id) {
    const all = s.applications.filter(a => a.schoolId === id && !a.archived);
    return all.find(a => a.id === s.activeApplication) || all[0];
  }
  function appName(a, short = false) {
    if (!a) return t("General checklist");
    return [catalog.getSchool(a.schoolId)?.shortName, a.program, ...short ? [] : [a.cycle, a.round],
      a.archived && L("Archived","已归档","已歸檔")].filter(Boolean).join(" · ");
  }
  const isSubmitted = (s, id) => !!s.completed[id + ":submit"];
  const linked = (s, id) => s.essays.filter(e => e.links.includes(id));
  function syncWriting(s, scopes) {
    for (const id of unique(scopes)) {
      const items = linked(s, id);
      if (items.length && items.every(e => e.done)) s.completed[id + ":essay"] = true;
      else delete s.completed[id + ":essay"];
    }
  }
  function syncMaterials(s, app) {
    const flags = Object.values(app.materials);
    if (flags.length && !flags.includes("needed")) s.completed[app.id + ":records"] = true;
    else delete s.completed[app.id + ":records"];
  }
  function normalize(raw, profile, saved) {
    const apps = new Map();
    const legacy = !Array.isArray(raw.applications);
    const ids = new Map([[general,general]]);
    if (legacy) {
      const old = raw.schoolPlans || {};
      const schools = unique([raw.planSchool, ...Object.keys(old), ...entries(raw.tasks).map(x => x?.scope),
        ...Object.keys(raw.completed || {}).filter(k => raw.completed[k] === true).map(k => k.split(":")[0])]);
      for (const id of schools) {
        if (typeof id !== "string" || !catalog.getSchool(id)) continue;
        const a = application(id, old[id] || {});
        apps.set(a.id,a);
        ids.set(id,a.id);
      }
    } else {
      for (const a of raw.applications) {
        if (!validId(a?.id) || !a.id.startsWith("app-") || apps.has(a.id) || typeof a.schoolId !== "string" || !catalog.getSchool(a.schoolId)) continue;
        apps.set(a.id, application(a.schoolId, a, a.id));
        ids.set(a.id,a.id);
      }
    }
    const tasks = new Map(), completed = {};
    for (const task of entries(raw.tasks)) {
      if (!task || typeof task.id !== "string" || !/^custom:[a-z\d-]{1,100}$/i.test(task.id) || tasks.has(task.id)) continue;
      const scope = ids.get(task.scope);
      const title = text(task.title).trim();
      if (!scope || !title) continue;
      tasks.set(task.id,{ id:task.id, title, scope, date:validDate(task.date) ? task.date : "", origin:text(task.origin,180) });
      if (raw.completed?.[task.id] === true) completed[task.id] = true;
    }
    const stepKeys = catalog.applicationSteps("").map(step => step.id);
    for (const [before, after] of ids) {
      for (const step of stepKeys) if (raw.completed?.[before+":"+step] === true) completed[after+":"+step] = true;
    }
    const essays = new Map();
    for (const e of entries(raw.essays)) {
      if (!validId(e?.id) || !e.id.startsWith("essay-") || essays.has(e.id)) continue;
      const item = essay(e, e.id);
      item.links = item.links.filter(id => apps.has(id));
      essays.set(item.id, item);
    }
    if (!essays.size) {
      const item = essay({ draft:raw.draft, prompt:raw.prompt, outline:raw.outline });
      essays.set(item.id,item);
    }
    const life = {};
    for (const [schoolId, values] of Object.entries(raw.life || {})) {
      if (!catalog.getSchool(schoolId)) continue;
      life[schoolId] = {};
      for (const key of lifeKeys) {
        const data = values?.[key];
        const url = safeUrl(data?.url);
        if (url && ["yes","no"].includes(data.value)) life[schoolId][key] = {
          value:data.value, url, note:text(data.note,200), date:validDate(data.date) ? data.date : "",
        };
      }
    }
    const customMajors = new Map();
    for (const item of entries(raw.customMajors)) {
      if (validId(item?.id) && item.id.startsWith("mix-") && text(item.name, 80).trim()) {
        customMajors.set(item.id, {id:item.id, name:text(item.name, 80), topics:unique(entries(item.topics).filter(validId)).slice(0,4), note:text(item.note,400)});
      }
    }
    const state = {
      version:2, profile, saved:saved ?? unique(entries(raw.saved).filter(id => typeof id === "string" && catalog.getSchool(id))),
      applications:[...apps.values()], activeApplication:ids.get(legacy ? raw.planSchool : raw.activeApplication) || general,
      tasks:[...tasks.values()], completed, life,
      essays:[...essays.values()], activeEssay:essays.has(raw.activeEssay) ? raw.activeEssay : essays.keys().next().value,
      interests:text(raw.interests,200), quiz:unique(entries(raw.quiz).filter(validId)).slice(0,20),
      customMajors:[...customMajors.values()], savedMajors:unique(entries(raw.savedMajors).filter(validId)),
      readyMaterials:unique(entries(raw.readyMaterials).filter(key => materials.includes(key))),
    };
    for (const key of ["draft","prompt","outline"]) {
      Object.defineProperty(state,key,{ get(){ return currentEssay(this)[key]; }, set(v){ currentEssay(this)[key] = v; } });
    }
    syncWriting(state, state.essays.flatMap(e => e.links));
    for (const app of state.applications) if (Object.keys(app.materials).length) syncMaterials(state,app);
    return state;
  }
  // File import is strict about losing content. Normal browser reads stay tolerant
  // so a release that adds an optional field does not invalidate older records.
  function completeImport(raw, result, version) {
    if (!raw || !raw.profile || Array.isArray(raw.profile) || typeof raw.profile !== "object" ||
        !Array.isArray(raw.tasks) || !Array.isArray(raw.saved) ||
        raw.tasks.length !== result.tasks.length || raw.saved.length !== result.saved.length) return false;
    if (version === 1) return !raw.applications && !raw.essays &&
      (raw.draft === undefined || result.draft === raw.draft) && (raw.prompt === undefined || result.prompt === raw.prompt);
    if (version !== 2 || raw.version !== 2 || !Array.isArray(raw.applications) || !Array.isArray(raw.essays) ||
        !raw.essays.length || raw.applications.length !== result.applications.length ||
        raw.essays.length !== result.essays.length || raw.activeApplication !== result.activeApplication ||
        raw.activeEssay !== result.activeEssay) return false;
    for (const [i,item] of raw.essays.entries()) {
      const next = result.essays[i];
      if (!item || !Array.isArray(item.links) || item.links.length !== next.links.length ||
          !Array.isArray(item.versions) || item.versions.length !== next.versions.length ||
          item.prompt !== next.prompt || item.draft !== next.draft ||
          item.versions.some((v,j)=>v.draft !== next.versions[j].draft)) return false;
    }
    return raw.applications.every((app,i)=>{
      const next = result.applications[i];
      return app.id === next.id && (!app.official || next.official?.date === app.official.date)
        && (!app.due || next.due === app.due);
    });
  }

  function tasksFor(s, scope = s.activeApplication) {
    const app = byId(s, scope);
    const steps = catalog.applicationSteps(app?.schoolId || "").map(step => ({
      ...step, scope, key:scope + ":" + step.id, date:step.id === "submit" ? app?.due : app?.stepDates?.[step.id],
    }));
    const custom = s.tasks.filter(task => task.scope === scope).map(task => ({...task, key:task.id, custom:true}));
    return [...steps.filter(step => step.id !== "submit"), ...custom, ...steps.filter(step => step.id === "submit")];
  }
  function progress(s, id = s.activeApplication) {
    const tasks = tasksFor(s, id).filter(task => task.id !== "submit" || id === general);
    const done = tasks.filter(task => s.completed[task.key]).length;
    return { tasks, done, total:tasks.length, ratio:done === tasks.length ? 100 : Math.min(99,Math.round(100 * done / (tasks.length || 1))) };
  }
  function dates(s) {
    const open = s.applications.filter(a => !a.archived && !isSubmitted(s,a.id));
    const scopes = new Set([general,...open.map(a => a.id)]);
    const list = s.tasks.filter(task => scopes.has(task.scope) && task.date && !s.completed[task.id]).map(task => ({ ...task, key:task.id }));
    for (const a of open) {
      for (const step of tasksFor(s,a.id)) {
        if (!step.custom && step.id !== "submit" && step.date && !s.completed[step.key]) list.push({ ...step, id:step.key });
      }
      const base = {scope:a.id, key:a.id+":submit"};
      if (a.due) list.push({ ...base, id:base.key, date:a.due, title:L("My submission target","个人提交目标","個人提交目標") });
      if (a.official) list.push({ ...base, id:a.id+":official", date:a.official.date, official:a.official,
        title:L("School deadline you recorded","你记录的校方截止日","你記錄的校方截止日") });
    }
    return list.sort((a,b) => a.date.localeCompare(b.date) || Number(!!b.official)-Number(!!a.official));
  }
  function addTask(s, scope, title, date, origin = "") {
    title = text(title).trim();
    if (!title || (scope !== general && !byId(s,scope))) return null;
    if (s.tasks.some(x => x.scope === scope && ((origin && x.origin === origin) || clean(x.title) === clean(title)))) return null;
    const task = {id:"custom:"+idFor("task"), scope, title, date:validDate(date) ? date : "", origin:text(origin,180)};
    s.tasks.push(task);
    return task;
  }
  window.UniPathWorkspace = { general, materials, lifeKeys, safeUrl, validDate, zone, application, applicationKey,
    content, essay, checkpoint, currentEssay, byId, forSchool, appName, isSubmitted, linked, syncWriting, syncMaterials,
    normalize, completeImport, tasksFor, progress, dates, addTask, idFor, clean };
})();
