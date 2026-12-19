// Destination lookup shared by school search and the profile. It reads
// Admissions.countryOptions at call time, so it works for six or 200+ regions.
(() => {
  "use strict";
  const quick = ["US","GB","CA","AU","HK","SG"];
  const order = ["AS","EU","NA","SA","OC","AF","AN"];
  const continentNames = {
    AS:["Asia","亚洲","亞洲"], EU:["Europe","欧洲","歐洲"], NA:["North America","北美洲","北美洲"],
    SA:["South America","南美洲","南美洲"], OC:["Oceania","大洋洲","大洋洲"], AF:["Africa","非洲","非洲"], AN:["Antarctica","南极洲","南極洲"],
  };
  // Fallback when window.UniPathWorld.region is unavailable.
  const members = {
    AF:"AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW IO KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW",
    AS:"AE AF AM AZ BD BH BN BT CC CN CX GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE",
    EU:"AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK",
    NA:"AG AI AW BB BL BM BQ BS BZ CA CR CU CW DM DO GD GL GP GT HN HT JM KN KY LC MF MQ MS MX NI PA PM PR SV SX TC TT US VC VG VI",
    SA:"AR BO BR CL CO EC FK GF GY PE PY SR UY VE",
    OC:"AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS",
    AN:"AQ BV GS HM TF",
  };
  const fallback = new Map(Object.entries(members).flatMap(([key,list])=>list.split(" ").map(code=>[code,key])));
  // Phrases separated by "|". An exact alias such as "uk" outranks a prefix such as "Ukraine".
  const aliases = {
    US:"usa|us|america|united states of america|美國|美国", GB:"uk|britain|great britain|england|scotland|wales|northern ireland|英國|英国|英格兰",
    AE:"uae|emirates|dubai|abu dhabi|阿联酋|阿聯酋|迪拜|杜拜", KR:"korea|south korea|韩国|韓國|南韩", KP:"north korea|dprk|朝鲜|北韓",
    CN:"china|mainland china|prc|中国大陆|中國內地|内地", TW:"taiwan|台湾|臺灣|台灣", HK:"hongkong|香港", MO:"macau|macao|澳门|澳門",
    NL:"holland|荷兰|荷蘭", CZ:"czechia|czech republic|捷克", RU:"russia|俄罗斯|俄羅斯", VN:"vietnam|越南", CH:"switzerland|瑞士",
    NZ:"new zealand|纽西兰|紐西蘭|新西兰", AU:"australia|澳洲|澳大利亚", DE:"germany|德国|德國", IE:"ireland|爱尔兰|愛爾蘭",
    CI:"ivory coast|cote d ivoire|科特迪瓦|象牙海岸", TR:"turkey|turkiye|土耳其", MM:"burma|缅甸|緬甸", SZ:"swaziland|eswatini",
  };
  const fold = value => String(value ?? "").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[\s.'’()&,-]+/gu,"");
  const languages = [["en","en"],["zh-Hans","zh-Hans"],["zh-Hant","zh-Hant-HK"]];
  const displays = new Map();
  function display(tag) {
    if (!displays.has(tag)) {
      try { displays.set(tag,new Intl.DisplayNames([tag],{type:"region",fallback:"none"})); }
      catch { displays.set(tag,null); }
    }
    return displays.get(tag);
  }
  const nameCache = new Map();
  // Returns [English, Simplified, Traditional] names. Missing names stay blank.
  function names(code) {
    if (!nameCache.has(code)) {
      nameCache.set(code,languages.map(([,tag])=>{
        if (!/^[A-Z]{2}$/.test(code)) return "";
        try { return display(tag)?.of(code) || ""; } catch { return ""; }
      }));
    }
    return nameCache.get(code);
  }
  const options = () => window.Admissions?.countryOptions || {};
  const label = code => options()[code] || names(code)[0] || code;
  function englishName(code) {
    const name = names(code)[0];
    return name && name !== label(code) ? name : "";
  }
  function region(code) {
    try {
      const value = window.UniPathWorld?.region?.(code);
      if (Object.hasOwn(continentNames,value)) return value;
    } catch { /* The bundled list is the fallback. */ }
    return fallback.get(code) || "";
  }
  const searchCache = new Map();
  function haystack(code) {
    const key = code+"\u001f"+label(code);
    if (!searchCache.has(key)) searchCache.set(key,[label(code),...names(code),...(aliases[code] || "").split("|")].map(fold).filter(Boolean));
    return searchCache.get(key);
  }
  // 0 means no match. Exact names and aliases come first, then codes, prefixes and partial matches.
  function score(code, query) {
    const q = fold(query);
    if (!q) return 1;
    let partner = false;
    try { partner = window.UniPathWorld?.matches?.(code,query) === true; } catch { /* Local names still match. */ }
    const values = haystack(code);
    if (values.includes(q)) return 5;
    if (q.length <= 3 && code.toLowerCase() === q) return 4;
    if (values.some(v=>v.startsWith(q))) return 3;
    if (values.some(v=>v.includes(q))) return 2;
    return partner ? 1 : 0;
  }
  function matches(code, query) { return score(code,query) > 0; }
  function continentLabel(key) { return window.UniPathI18n.localize(...continentNames[key]); }
  // List destination codes for a picker. Listed regions come before ones without records.
  function list({query = "", continent = "", counts = {}} = {}) {
    const collator = new Intl.Collator(window.UniPathI18n.locale,{sensitivity:"base"});
    return Object.keys(options())
      .map(code=>({code,score:score(code,query),count:counts[code] || 0,region:region(code)}))
      .filter(x=>x.score && (!continent || x.region === continent))
      .sort((a,b)=>(query ? b.score-a.score : 0) || Number(b.count>0)-Number(a.count>0) || collator.compare(label(a.code),label(b.code)));
  }

  const pickers = new Map();
  const viewState = new Map();
  const view = prefix => {
    if (!viewState.has(prefix)) viewState.set(prefix,{query:"",continent:""});
    return viewState.get(prefix);
  };
  const escape = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  function optionMarkup(item, config, first) {
    const {code,count} = item;
    const pressed = config.selected.includes(code);
    const blocked = !pressed && config.full;
    const secondary = window.UniPathI18n.locale === "en" ? "" : englishName(code);
    const L = window.UniPathI18n.localize;
    const amount = count ? window.UniPathI18n.number(count) : L("Not listed yet","暂未收录","暫未收錄");
    return `<li><button type="button" class="world-option${count ? "" : " world-empty"}" ${config.attributes(code)}
      aria-pressed="${pressed}" tabindex="${first ? 0 : -1}"${blocked ? ' aria-disabled="true"' : ""}>
      <span class="world-name"><b>${escape(label(code))}</b>${secondary ? `<small lang="en">${escape(secondary)}</small>` : ""}</span>
      <span class="world-count">${escape(amount)}</span></button></li>`;
  }
  function statusText(config, items) {
    const L = window.UniPathI18n.localize;
    const listed = items.filter(x=>x.count).length;
    const status = items.length ?
      L(`${items.length} countries or regions · ${listed} with listings`,`${items.length} 个国家或地区 · ${listed} 个已有院校`,`${items.length} 個國家或地區 · ${listed} 個已有院校`) :
      L("No country or region matches. Try another spelling, or the English or Chinese name.","没有匹配的国家或地区。可换个写法，或试试中文/英文名称。","沒有相符的國家或地區。可換個寫法，或試試中文/英文名稱。");
    return status+(config.full ? " · "+config.fullNote : "");
  }
  function current(prefix) {
    const config = pickers.get(prefix)();
    const {query,continent} = view(prefix);
    return {config,query,continent,items:list({query,continent,counts:config.counts})};
  }
  function optionList({config,query,continent,items}) {
    const groups = !query && !continent ? order.map(key=>[key,items.filter(x=>x.region===key)]).concat([["",items.filter(x=>!x.region)]]).filter(([,rows])=>rows.length) : [["",items]];
    let first = true;
    return groups.map(([key,rows])=>`${key ? `<li class="world-group" aria-hidden="true">${escape(continentLabel(key))}</li>` : ""}${rows.map(item=>{
      const html = optionMarkup(item,config,first);
      first = false;
      return html;
    }).join("")}`).join("");
  }
  function picker(prefix, config) {
    pickers.set(prefix,config);
    const state = current(prefix);
    const L = window.UniPathI18n.localize;
    const present = new Set(Object.keys(options()).map(region));
    const chips = order.filter(key=>present.has(key));
    return `<div class="world-picker" data-world="${prefix}">
      <label class="field world-search"><span>${escape(state.config.searchLabel || L("Find a country or region","查找国家或地区","查找國家或地區"))}</span>
        <input type="search" data-world-search="${prefix}" autocomplete="off" maxlength="60" value="${escape(state.query)}"
          placeholder="${escape(L("e.g. Germany, Japan, 德国","如 德国、日本、Germany","如 德國、日本、Germany"))}" aria-controls="${prefix}-list" aria-describedby="${prefix}-status"></label>
      ${chips.length > 1 ? `<div class="world-continents" role="group" aria-label="${escape(L("Continent","大洲","大洲"))}">
        ${[["",L("All","全部","全部")],...chips.map(key=>[key,continentLabel(key)])].map(([key,name])=>
          `<button type="button" class="up-choice" data-world-continent="${key}" data-world-for="${prefix}" aria-pressed="${state.continent === key}">${escape(name)}</button>`).join("")}
      </div>` : ""}
      <p class="note world-status" id="${prefix}-status" role="status">${escape(statusText(state.config,state.items))}</p>
      <ul class="world-list" id="${prefix}-list" data-world-results="${prefix}" aria-label="${escape(state.config.label)}">${optionList(state)}</ul>
    </div>`;
  }
  function refresh(prefix) {
    const root = document.querySelector(`[data-world-results="${prefix}"]`);
    if (!root || !pickers.has(prefix)) return;
    const state = current(prefix);
    root.innerHTML = optionList(state);
    const status = document.getElementById(prefix+"-status");
    const text = statusText(state.config,state.items);
    if (status && status.textContent !== text) status.textContent = text;
  }
  function reset(prefix) { viewState.delete(prefix); }
  function moveFocus(list, current, step) {
    const items = [...list.querySelectorAll(".world-option")];
    if (!items.length) return;
    const index = items.indexOf(current);
    const next = step === "first" ? 0 : step === "last" ? items.length-1 : Math.max(0,Math.min(items.length-1,index+step));
    items.forEach((item,i)=>item.tabIndex = i === next ? 0 : -1);
    items[next].focus();
    items[next].scrollIntoView({block:"nearest"});
  }
  if (typeof document !== "undefined") {
    document.addEventListener("input",event=>{
      const prefix = event.target.dataset?.worldSearch;
      if (!prefix || !pickers.has(prefix)) return;
      view(prefix).query = event.target.value;
      refresh(prefix);
    });
    document.addEventListener("click",event=>{
      const button = event.target.closest?.("[data-world-continent]");
      if (!button) return;
      const prefix = button.dataset.worldFor;
      if (!pickers.has(prefix)) return;
      view(prefix).continent = button.dataset.worldContinent;
      button.closest(".world-continents").querySelectorAll("[data-world-continent]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
      refresh(prefix);
    });
    document.addEventListener("keydown",event=>{
      const search = event.target.dataset?.worldSearch;
      const option = event.target.closest?.(".world-option");
      const root = event.target.closest?.("[data-world]");
      if (!root || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      const prefix = root.dataset.world;
      const list = root.querySelector(".world-list");
      if (event.key === "Escape" && pickers.get(prefix)?.().onEscape) {
        event.preventDefault();
        event.stopPropagation();
        pickers.get(prefix)().onEscape();
        return;
      }
      if (search && event.key === "ArrowDown") { event.preventDefault(); moveFocus(list,null,"first"); return; }
      if (search && event.key === "Enter") {
        event.preventDefault();
        list.querySelector(".world-option:not([aria-disabled=true])")?.click();
        return;
      }
      if (!option) return;
      const steps = {ArrowDown:1,ArrowUp:-1,Home:"first",End:"last",PageDown:8,PageUp:-8};
      if (event.key === "ArrowUp" && list.querySelector(".world-option") === option) {
        event.preventDefault();
        root.querySelector("[data-world-search]")?.focus();
        return;
      }
      if (Object.hasOwn(steps,event.key)) { event.preventDefault(); moveFocus(list,option,steps[event.key]); }
    });
  }
  window.UniPathDestinations = {quick,order,names,label,englishName,region,matches,score,list,picker,refresh,reset,continentLabel,
    isQuick:code=>quick.includes(code)};
})();

(() => {
  "use strict";
  const {localize:L,t,number} = window.UniPathI18n;
  const F = window.UniPathFacts;
  const W = window.UniPathWorkspace;
  const catalog = window.Admissions;
  const plans = window.UniPathSchoolPlans;
  const majors = window.UniPathMajors;
  // One-off conditions on sourced campus facts, separate from the profile's habit field.
  const campusKeys = ["firstYear","housing","transit","warm","cool"];
  const intent=window.UniPathIntent;
  const {money,names,countries}=intent;
  const lifeNames = () => ({
    firstYear:L("First-year housing guarantee","新生住宿保障","新生住宿保障"),
    housing:L("School-managed housing","学校管理的住宿","學校管理的住宿"),
    transit:L("Campus transit or pass","校园交通或公交票","校園交通或交通票"),
    quiet:L("Quiet surroundings","安静的环境","安靜的環境"),
    walkable:L("Walkable campus","适合步行","適合步行"),
    clubs:L("Clubs I’m interested in","有喜欢的社团","有喜歡的社團"),
    warm:L("Annual mean ≥ 16 °C","年均温 ≥ 16 °C","年均溫 ≥ 16 °C"),
    cool:L("Annual mean ≤ 12 °C","年均温 ≤ 12 °C","年均溫 ≤ 12 °C"),
  });
  const known = (x,v) => x == null ? "unknown" : x === v ? "matched" : "different";
  // Names are normalized once per language. A large directory is never re-cleaned per request.
  const genericPlace=/^(?:the|and|for|only|any|campus|colleges?|universit(?:y|ies)|institutes?|city|schools?|school of|university of|college of|international|national|state|public|private|north|south|east|west|new|arts|engineering|computer science|computing|business|science|design|technology|education|music|law|medicine|housing|major|health|central|college town)$/i;
  let placeCache = {key:"",list:[]};
  function places() {
    const key = window.UniPathI18n.locale+"/"+catalog.schools.length;
    if (placeCache.key !== key) {
      const seen = new Set(catalog.schools.flatMap(s=>[s.city,s.shortName,s.englishName,s.name]).filter(x=>x && x.length>2));
      placeCache = {key,list:[...seen].filter(name=>!genericPlace.test(name)).map(name=>[name,W.clean(name)])};
    }
    return placeCache.list;
  }
  const topicAliases={
    "computer-science":["cs","计算机","計算機","电脑科学","電腦科學","computing"],
    "artificial-intelligence":["ai","人工智慧"],
    "human-computer-interaction":["hci","人机互动","人機交互"],
    "mathematics":["math","maths"],"business-administration":["商科","工商管理","business studies"],
    "economics":["经济","經濟"],"data-science":["資料科學"],"finance":["金融"],
    physics:["物理"],biology:["生物"],music:["音乐","音樂"],psychology:["心理"],law:["法律"]
  };
  // Prefer the longest non-overlapping names. "Mathematical economics"
  // must not be interpreted as a second request for "economics".
  function subjectsIn(text){
    const lower=W.clean(text),hits=[];
    for(const s of window.UniPathSubjects){
      for(const name of [...s.name,...(topicAliases[s.id]||[])]){
        const word=W.clean(name),i=lower.indexOf(word);
        if(!word||i<0)continue;
        if(/^[a-z]/.test(word) && (/[a-z]/.test(lower[i-1]||"")||/[a-z]/.test(lower[i+word.length]||"")))continue;
        hits.push({i,end:i+word.length,id:s.id});
      }
    }
    const picked=[];
    for(const x of hits.sort((a,b)=>(b.end-b.i)-(a.end-a.i))){
      if(picked.some(y=>y.id===x.id||x.i<y.end&&x.end>y.i))continue;
      picked.push(x);
    }
    return picked.sort((a,b)=>a.i-b.i).slice(0,4).map(x=>x.id);
  }
  function parse(text) {
    const input=text.normalize("NFKC");
    const patch=intent.explicit(input);
    if(patch.countries)patch.countries=[...new Set(patch.countries)];
    const lower = W.clean(input);
    const topics=subjectsIn(input);
    if(topics.length)patch.topic=topics[0];
    if(topics.length>1)patch.topics=topics;
    const spaced = " "+lower.replace(/[^a-z0-9]+/g," ")+" ";
    const exact = places().filter(([,name])=>{
      if (/^[a-z0-9 ]+$/i.test(name)) return spaced.includes(" "+name+" ");
      return lower.includes(name);
    }).map(([city])=>city).sort((a,b)=>b.length-a.length)[0];
    if (exact && !intent.isDestination(exact)) patch.query = exact;
    const direct=catalog.rankSchools({query:input,deferSort:true}).find(x=>x.priority>=7.5);
    if(direct){
      patch.query=input.trim();
      delete patch.topic;delete patch.topics;
      // An institution's own name can contain a field, e.g. Institute of Technology.
      delete patch.setting;delete patch.settingMust;
    }
    return patch;
  }

  // Qwen can suggest filter values. Its output has no authority to edit settings.
  function proposals(answer, local) {
    const extra = {};
    if (!answer || Array.isArray(answer) || typeof answer !== "object") return extra;
    const values = {country:Object.keys(countries),setting:Object.keys(names.setting),type:Object.keys(names.type),
      currency:money,...Object.fromEntries(campusKeys.map(key=>[key,["must","prefer"]]))};
    for (const [key,choices] of Object.entries(values)) {
      const v = answer[key];
      if ((key==="country" && local.countries) || Object.hasOwn(local,key) || (key==="housing" && Object.hasOwn(local,"firstYear"))) continue;
      if (choices.includes(v) || (v==="" && key!=="currency")) extra[key]=v;
    }
    for (const key of ["query","programQuery"]) {
      const text = answer[key];
      if (typeof text !== "string" || intent.isDestination(text) || Object.hasOwn(local,key) || (key==="programQuery" && local.topic)) continue;
      if (text.length<=80 && !/[\u0000-\u001F<>]/u.test(text) && text.trim()) extra[key]=text.trim();
    }
    if (!local.budget && Number.isInteger(answer.budget) && answer.budget>0 && answer.budget<=999999999) extra.budget=answer.budget;
    if (!local.budget && !extra.budget && !local.currency) delete extra.currency;
    return extra;
  }
  function create(ui) {
    const {btn,e,main,selectField,notify,dialog,officialLink} = ui;
    const state = () => ui.state;
    const filters = () => ui.filters;
    const pref = Object.keys(ui.criterionNames);
    const profileCampus=()=>Object.fromEntries((state().profile.campusPriorities||[]).filter(k=>campusKeys.includes(k)).map(k=>[k,"prefer"]));
    let view = "recommend", life = profileCampus(), natural = "", message = "", chanceTier = "";
    const pageSize=18;
    const pageFor={matches:0,pending:0};
    let lastSearch="";
    let budget = 0, currency = "", pending = null, previous = null, showPending = false, pendingSince = 0;
    let failed="", lastTerm="", lastSource="", revision=0;
    const icon=(name,size=18)=>window.UniPathIcons.draw(name,size);
    const selectedTopics = () => (filters().topics || []).map(majors.topic).filter(Boolean);
    let topicCache = {key:"",links:new Map()};
    function topicLinks(id) {
      const topics = filters().topics || [];
      if (!topics.length) return [];
      const key = [window.UniPathI18n.locale,...topics].join(";");
      if (topicCache.key !== key) topicCache = {key,links:new Map()};
      if (!topicCache.links.has(id)) {
        topicCache.links.set(id,selectedTopics().map(subject=>({subject,...F.evidenceForTopic(id,subject)})).filter(x=>x.example || x.record));
      }
      return topicCache.links.get(id);
    }
    function preferred(id) {
      if (selectedTopics().length) return topicLinks(id).find(v=>v.example)?.example;
      return catalog.programsFor(id,filters().major,filters().programQuery)[0];
    }
    const labelOf = key => ({major:t("Academic area"),region:t("Location"),setting:t("Campus setting"),type:t("School type"),
      budget:L("Annual budget","年度预算","年度預算"),topic:L("Subject","专业方向","專業方向"),program:t("Program or requirement"),...lifeNames()})[key] || t(ui.criterionNames[key] || key);
    function enrich(base) {
      const school = base.school;
      const criteria = base.criteria.map(c=>({...c,required:ui.required.has(c.key)}));
      const subjects = school.worldDirectory?[]:topicLinks(school.id);
      if (selectedTopics().length) {
        criteria.push({key:"topic",required:true,label:selectedTopics().map(majors.label).join(" / "),
          status:subjects.some(x=>x.example)?"matched":subjects.length?"listed":"unknown"});
      }
      const requested=filters().programQuery?.trim();
      if (requested) {
        const direct=catalog.programsFor(school.id,filters().major,requested).length;
        const prior=!direct && F.history(school.id,filters().major,requested).length;
        criteria.push({key:"program",required:true,label:requested,status:direct?"matched":prior?"listed":"unknown"});
      }
      for (const [key,level] of Object.entries(life)) {
        const fact = F.fact(state(),school.id,key);
        const status = !fact || fact.historical || fact.conflict ? "unknown" : known(fact.value,"yes");
        criteria.push({key,required:level==="must",label:labelOf(key),status,fact});
      }
      if ((budget && currency) || ui.withinBudget) {
        const app = W.forSchool(state(),school.id);
        const cost = plans.estimates(app);
        const cap = budget || app?.budget;
        const comparable = cost && cap != null && (!budget || plans.currency(school) === currency);
        criteria.push({key:"budget",required:true,label:budget ? currency+" "+number(budget) : t("Within budget"),
          status:comparable ? known(cost.total<=cap,true) : "unknown"});
      }
      let pending=false,blocked=false,matched=0,unknown=0;
      let academicScore=0,academicCount=0,lifeScore=0,lifeCount=0,fitScore=0,fitCount=0,costScore=0;
      for(const criterion of criteria){
        const {key,status,required}=criterion;
        const score=status==="matched"?1:status==="different"?-1:0;
        if(score>0)matched++;
        else if(score===0){unknown++;if(required)pending=true;}
        else if(required)blocked=true;
        if(key==="topic"||key==="major"||key==="program"){academicScore+=score;academicCount++;}
        else if(key==="budget")costScore=score;
        else if(campusKeys.includes(key)){lifeScore+=score;lifeCount++;}
        else{fitScore+=score;fitCount++;}
      }
      // Missing evidence contributes zero, never a fabricated probability.
      let score=25*academicScore/(academicCount||1)+20*costScore+15*lifeScore/(lifeCount||1)+10*fitScore/(fitCount||1);
      if(state().profile.destinations?.includes(school.country) && !filters().region)score+=5;
      if(!school.worldDirectory && state().profile.targetSubjects?.length && !filters().major && !selectedTopics().length &&
        state().profile.targetSubjects.some(id=>F.evidenceForTopic(school.id,majors.topic(id)).example))score+=8;
      const gaps = state().applications.length && W.forSchool(state(),school.id)?.gaps;
      if(gaps){
        const academic=[gaps.entry,gaps.subjects,gaps.language];
        if(academic.every(x=>x && x!=="na"))score+=10*academic.reduce((n,x)=>n+(x==="met"?1:-1),0);
      }
      const chance=!school.worldDirectory && ui.estimateChance ? ui.estimateChance(school) : null;
      if(chance && chance.tier!=="unknown"){
        score += chance.tier==="target" ? 6 : chance.tier==="likely" ? 4 : 1;
      }
      return {school,priority:base.priority,criteria,total:criteria.length,matched,unknown,pending,blocked,score,subjects,chance};
    }
    function match(id) {
      const result = catalog.rankSchools({...filters(),countries:[],country:"",query:"",programQuery:"",onlyId:id}).find(x=>x.school.id===id);
      return result && enrich(result);
    }
    // Retain one large directory plus a few smaller views. A change in sort
    // order reuses the exact same evidence objects, never a second ranking.
    const rankings=new Map();
    function rankingKey(){
      const s=state(),scope=snapshot();
      delete scope.view;
      return JSON.stringify([scope,window.UniPathI18n.locale,s.personalSchools,catalog.schools.length,view==="saved"?s.saved:0,s.life,s.activeApplication,
        s.applications.map(a=>[a.id,a.schoolId,a.archived,a.gaps,a.tuition,a.living,a.grants,a.budget]),
        s.profile.destinations,s.profile.targetSubjects,s.profile.gpa,s.profile.satScore,s.profile.actScore,s.profile.certifications,s.profile.achievements]);
    }
    function ranked(){
      const key=rankingKey();
      let cached=rankings.get(key);
      if(!cached){
        const saved=view==="saved"?new Set(state().saved):null;
        const scoped=Boolean(ui.country || filters().countries?.length || filters().query?.trim() || saved);
        const topics=selectedTopics().length;
        const items=catalog.rankSchools({...filters(),country:ui.country,onlyIds:saved,deferSort:true,includeUnknownPrograms:scoped})
          .filter(x=>!topics || scoped || !x.school.worldDirectory)
          .map(enrich).filter(x=>!topics || x.subjects.length || (scoped && x.school.worldDirectory));
        cached={items,orders:new Map()};
      }
      rankings.delete(key);
      rankings.set(key,cached);
      let weight=0;
      for(const [k,v] of [...rankings].reverse()){
        weight+=v.items.length;
        if(weight>38500 || rankings.size>5 && k===rankings.keys().next().value)rankings.delete(k);
      }
      const orderKey=view+":"+chanceTier;
      if(cached.orders.has(orderKey))return cached.orders.get(orderKey);
      const collator = new Intl.Collator(window.UniPathI18n.locale,{ignorePunctuation:true,numeric:true});
      const rows=cached.items.slice().sort((a,b)=>b.priority-a.priority || (view!=="all" && b.score-a.score) ||
        (view!=="all" && b.subjects.length-a.subjects.length) || (view!=="all" && b.matched-a.matched) ||
        (view==="recommend" && Number(!!a.school.worldDirectory)-Number(!!b.school.worldDirectory)) ||
        collator.compare(a.school.name,b.school.name) || a.school.id.localeCompare(b.school.id));
      const groups={rows,usable:[],unknown:[],excluded:[]};
      for(const row of rows){
        if(chanceTier && row.chance?.tier!==chanceTier)continue;
        (row.blocked?groups.excluded:row.pending?groups.unknown:groups.usable).push(row);
      }
      cached.orders.set(orderKey,groups);
      return groups;
    }
    function topMatches(limit=3){
      const p=state().profile;
      const hasProfile=Boolean(p.destinations?.length||p.targetSubjects?.length||p.major||p.habit||p.gpa||p.satScore||p.actScore);
      if(!hasProfile)return [];
      const base=catalog.rankSchools({...ui.defaultFilters(),deferSort:true});
      const collator=new Intl.Collator(window.UniPathI18n.locale,{ignorePunctuation:true,numeric:true});
      return base.filter(x=>!x.school.worldDirectory).map(enrich).filter(x=>!x.blocked&&!x.pending)
        .sort((a,b)=>b.score-a.score||b.matched-a.matched||collator.compare(a.school.name,b.school.name))
        .slice(0,limit);
    }
    function lifeFilters() {
      const p=state().profile;
      const savedBudget=Number(p.annualBudget);
      const canUse=savedBudget>0 && money.includes(p.currency);
      const options = {prefer:L("Prefer","偏好","偏好"),must:L("Must have","必须","必須")};
      return `<details class="up-fold up-life" id="up-life"><summary>${L("Campus facts & budget","校园资料与预算","校園資料與預算")}</summary>
        <p class="note">${L("Requirements with missing evidence are grouped separately. Housing guarantees can have conditions. Temperature uses a nearby station’s 1991–2020 average.","硬条件缺少证据时单列为待核实。住宿保障可能有附加条件。气温采用附近气象站 1991–2020 年平均值。","硬條件缺乏證據時另列為待核實。住宿保障可能有附加條件。氣溫採用附近氣象站 1991–2020 年平均值。")}</p>
        ${canUse?btn("profile-budget",L("Use my annual budget","使用档案中的年度预算","使用檔案中的年度預算")+" · "+p.currency+" "+number(savedBudget),{},"outline"):""}
        <div class="up-life-grid">
          ${Object.entries(lifeNames()).filter(([key])=>campusKeys.includes(key)).map(([key,label])=>selectField("life-"+key,label,options,life[key] || "",L("Any","不限","不限"))).join("")}
          <label class="field"><span>${L("My annual ceiling","年度总预算上限","年度總預算上限")}</span>
            <input type="number" name="search-budget" min="0" max="999999999" step="1" inputmode="numeric" value="${budget || ""}"></label>
          ${selectField("search-currency",L("Currency","币种","幣種"),Object.fromEntries(money.map(code=>[code,code])),currency,L("Choose currency","选择币种","選擇幣種"))}
        </div>
        <p class="note">${L("Uses complete personal cost estimates in the same currency. Historical tuition alone cannot establish affordability.","仅比较同币种且填完整的个人年度估算。只知道历史学费无法判断能否负担。","只比較同幣種且完整的個人年度估算。單靠歷史學費無法判斷能否負擔。")}</p>
      </details>`;
    }

    function notice(){
      return ui.searchOnline()?`<b>Qwen</b> ${L("Only your search is sent when you submit.","提交时仅发送搜索词","送出時只傳送搜尋內容")}`:L("Local search · no data sent","本地搜索，不发送数据","本機搜尋，不傳送資料");
    }
    function connection(){
      const target=main.querySelector("#query-notice");
      if(target)target.innerHTML=notice();
      if(!pending && main.querySelector("#query-action"))main.querySelector("#query-action").innerHTML=searchAction();
    }
    function naturalForm() {
      const ai=ui.canConnect;
      const hint=ai?L("A school, a city, or your whole wish list","输入校名、城市，或直接描述你的要求","輸入校名、城市，或直接描述你的要求"):L("Search the directory on this device","搜索本机院校目录","搜尋本機院校目錄");
      const sample=innerWidth<=600?L("e.g. MIT or Toronto","如 港大、东京大学","如 港大、東京大學"):L("e.g. Public universities in Canada with computer science","例如，加拿大的公立大学，想读计算机科学","例如，加拿大的公立大學，想讀電腦科學");
      return `<section class="directory-search" aria-label="${e(t("Find schools"))}">
        <form id="smart-schools" role="search" class="query-form">
          <label class="query-box" for="school-request">
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><path d="m15.5 15.5 6 6"/></svg>
            <input id="school-request" type="search" name="request" enterkeyhint="search" maxlength="250" autocomplete="off" required aria-label="${e(hint)}"
              placeholder="${e(sample)}" value="${e(natural)}" aria-describedby="query-notice finder-message">
          </label>
          <span id="query-action">${searchAction()}</span>
        </form>
        <div class="query-meta">
          <span id="query-notice">${notice()}</span>
          <span id="query-help">${e(hint)}</span>
        </div>
        <div id="finder-feedback"><span id="finder-message" role="status" aria-live="polite"></span>
          <span id="finder-tools"></span></div>
      </section>`;
    }
    function searchAction(){
      return pending ? btn("cancel-find",L("Stop","停止","停止"),{},"outline"):
        `<button class="button button-dark" type="submit">${ui.searchOnline()?L("AI search","AI 搜索","AI 搜尋"):L("Search","搜索","搜尋")}</button>`;
    }

    function appliedLabels() {
      const f=filters(), labels=[];
      if(ui.country)labels.push(catalog.countryOptions[ui.country]);
      if(f.countries?.length)labels.push(...f.countries.map(cc=>catalog.countryOptions[cc]));
      labels.push(f.query,f.programQuery,...selectedTopics().map(majors.label));
      for(const [key,list] of Object.entries({type:ui.types,setting:ui.settings,major:ui.majorNames(),region:catalog.locationsFor(ui.country)})){
        if(f[key] && list[f[key]])labels.push(t(list[f[key]]));
      }
      for(const [key,mode] of Object.entries(life))if(mode)labels.push(labelOf(key)+" · "+(mode==="must"?L("Required","必须","必須"):L("Preferred","偏好","偏好")));
      if(budget)labels.push((currency?currency+" ":"")+number(budget));
      return labels.filter(Boolean);
    }
    function selectRegions(codes){
      previous={...snapshot(),term:lastTerm};
      const f={...filters(),region:"",route:""};
      delete f.countries;
      if(codes.length>1)f.countries=codes;
      ui.country=codes.length===1?codes[0]:"";
      ui.filters=f;ui.required.delete("region");
      lastTerm=lastSource=failed=natural=message="";
      redraw();
    }
    function feedback(){
      const trigger=main.querySelector("#query-action");
      if(!trigger)return;
      const op=trigger.querySelector("button");
      if(!op || !!pending!==(op.dataset.action==="cancel-find"))trigger.innerHTML=searchAction();
      main.querySelector("#smart-schools").setAttribute("aria-busy",String(!!pending));
      const status=main.querySelector("#finder-message"), tools=main.querySelector("#finder-tools");
      status.textContent=message;
      tools.innerHTML=pending?ui.elapsed(pendingSince):failed?
        btn("retry-find",L("Retry with Qwen","用 Qwen 重试","用 Qwen 重試"),{},"outline"):
        lastTerm && ui.canConnect?btn("discuss-results",L("Discuss results","追问结果","追問結果")):"";
      const feedback=main.querySelector("#finder-feedback");
      feedback.hidden=!message&&!tools.innerHTML;
      feedback.classList.toggle("query-error",!!failed);
    }

    function activeConditions() {
      const chips = selectedTopics().map(s=>btn("remove-topic",majors.label(s)+" ×",{topic:s.id},"outline"));
      const field=filters();
      if(field.query)chips.unshift(btn("clear-search",field.query+" ×",{},"outline"));
      if(field.programQuery)chips.unshift(btn("clear-program",field.programQuery+" ×",{},"outline"));
      for(const cc of field.countries||[])chips.unshift(btn("remove-destination",catalog.countryOptions[cc]+" ×",{code:cc},"outline"));
      Object.entries(life).forEach(([key,v])=>chips.push(btn("remove-life",labelOf(key)+" · "+(v==="must"?L("Must","必须","必須"):L("Prefer","偏好","偏好"))+" ×",{key},"outline")));
      if (budget) chips.push(btn("clear-cost",(currency || L("Choose currency","请选择币种","請選擇幣種"))+" "+number(budget)+" ×",{},"outline"));
      if (previous) chips.push(btn("undo-filters",t("Undo")));
      const hasPreferences = pref.some(key=>state().profile[key]);
      const changed = pref.some(key=>(filters()[key]||"") !== (state().profile[key]||"")) ||
        Boolean(Object.keys(life).length);
      const hasFilters = chips.length || ui.country || ui.required.size || ui.withinBudget ||
        filters().query || filters().programQuery || pref.some(key=>filters()[key]);
      if (hasPreferences && (changed || ui.country || ui.required.size || filters().query || filters().programQuery || selectedTopics().length || budget)) {
        chips.push(btn("restore-filters",L("Restore my preferences","恢复我的偏好","恢復我的偏好")));
      }
      if (hasFilters) chips.push(btn("reset-filters",L("Clear all","清除筛选","清除篩選")));
      if (pref.some(key=>filters()[key] && filters()[key]!==state().profile[key])) {
        chips.push(btn("save-ranking",L("Save current ranking preferences","保存当前排序偏好","儲存目前排序偏好")));
      }
      const root = main.querySelector("#finder-filters");
      if (root) root.innerHTML=chips.join("");
    }
    function views() {
      const p=state().profile;
      const hasScore=Boolean(p.gpa?.trim()||p.satScore?.trim()||p.actScore?.trim());
      const tierButtons=hasScore?[["likely",L("Likely","较有把握","較有把握")],["target",L("Target","匹配","匹配")],["reach",L("Reach","冲刺","衝刺")]].map(([value,label])=>
        `<button class="up-choice" type="button" data-action="filter-tier" data-value="${value}" aria-pressed="${chanceTier===value}">${label}</button>`).join(""):"";
      return `<div class="up-meta">${[["recommend",L("Recommended","推荐","推薦")],["all",L("All","全部","全部")],["saved",t("Saved")]].map(([value,label])=>
        `<button class="up-choice" type="button" data-action="view-schools" data-value="${value}" aria-pressed="${view===value}">${label}${value==="saved"&&state().saved.length?" · "+number(state().saved.length):""}</button>`).join("")}${tierButtons}</div>`;
    }
    function coverage() {
      return `<details class="up-mini-note"><summary>${L("How complete is the catalog?","目录收录了哪些资料？","目錄收錄了哪些資料？")}</summary>
        <p>${L("Selected examples only. A keyword hit does not establish eligibility. Check the current official program and intake.","只收录部分示例。搜索命中不代表符合申请条件，请核对当季官网要求。","只收錄部分示例。搜尋命中不代表符合申請條件，請核對當季官網要求。")}</p>
        <p>${number(window.UniPathPrograms.length)} ${L("selected program examples. Schools without an example link to official resources.","条精选专业示例。未收录示例的院校会提供官网核对入口。","項精選課程示例。未收錄示例的院校會提供官網核對入口。")}</p>
        ${ui.worldCount() ? `<p>${number(ui.worldCount())} ${L("institutions come from a global directory with basic details only: name, location and website. Programs, costs and requirements are not recorded for them.","所院校来自全球名录，只有名称、所在地和官网等基本信息，不含专业、费用和申请要求。","所院校來自全球名錄，只有名稱、所在地及官網等基本資料，不含課程、費用及申請要求。")}</p>` : ""}
        <p>${L("The additional directories use institutional sources, including","新增名单的来源包括","新增名單的來源包括")}
          ${officialLink("Universities UK","https://www.universitiesuk.ac.uk/about-us/our-members")} ·
          ${officialLink("Universities Canada","https://univcan.ca/about-universities-canada/our-members/")} ·
          ${officialLink("Study Australia","https://www.studyaustralia.gov.au/en/plan-your-studies/list-of-australian-universities")}.</p>
        <p>${Object.keys(F.us.schools).length} ${L("US institutions","所美国院校","所美國院校")} · ${number(F.historyCount)} ${L("historical bachelor’s fields by school in 2023–24","条 2023–24 年度校级学士学科记录","條 2023–24 年度院校學士學科記錄")} · ${e(window.UniPathDirectoryEvidence?.checked || F.us.checked)} ·
          ${officialLink("IPEDS","https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx?gotoReportId=7&year=2024")}</p>
        <p>${L("Ranking gives priority to self-checked academic fit, subject, budget, campus facts and location. Unknown information gets no credit. No admission probability is computed.","推荐排序参考已自查的学业条件、专业、预算、校园条件和地点。未知项不加分，不计算个人录取率。","推薦排序參考已自查的學業條件、專業、預算、校園條件及地點。未知項不加分，不計算個人取錄率。")}</p>
      </details>`;
    }

    function pagination(group,length) {
      const total=Math.ceil(length/pageSize);
      if (total<2) return "";
      const index=pageFor[group];
      const controls=[];
      const pageLink=(page,label,aria)=>`<button type="button" data-action="directory-page" data-list="${group}" data-index="${page}"
        aria-label="${e(aria)}" ${page===index?'aria-current="page"':""}>${label}</button>`;
      if(index>0) controls.push(pageLink(index-1,"←",L("Previous page","上一页","上一頁")));
      let prior=-1;
      const indexes = new Set([0,index-1,index,index+1,total-1]);
      for(const i of [...indexes].filter(i=>i>=0 && i<total).sort((a,b)=>a-b)) {
        if(i>prior+1) controls.push('<span aria-hidden="true">…</span>');
        controls.push(pageLink(i,i+1,L("Page ","第 ","第 ")+(i+1)+L(""," 页"," 頁")));
        prior=i;
      }
      if (index<total-1) controls.push(pageLink(index+1,"→",L("Next page","下一页","下一頁")));
      return `<nav class="directory-pages" aria-label="${group==="matches"?L("School results","院校结果","院校結果"):L("To verify","待核实","待核實")}">
        <span>${number(index*pageSize+1)}–${number(Math.min((index+1)*pageSize,length))} / ${number(length)}</span>
        <div>${controls.join("")}</div></nav>`;
    }
    function results() {
      const root = main.querySelector("#school-results");
      if (!root) return;
      activeConditions();
      const savedButton=main.querySelector('[data-action="view-schools"][data-value="saved"]');
      if(savedButton)savedButton.textContent=t("Saved")+(state().saved.length?" · "+number(state().saved.length):"");
      feedback();
      const signature=JSON.stringify(snapshot());
      if (signature!==lastSearch) {
        pageFor.matches=pageFor.pending=0;
        lastSearch=signature;
      }
      const {rows,usable,unknown,excluded}=ranked();
      const count = main.querySelector("#school-count");
      count.textContent = L("Results","搜索结果","搜尋結果")+" "+number(usable.length)+
        (unknown.length?" · "+L("To verify","待核实","待核實")+" "+number(unknown.length):"");
      const draw = (data,group="matches")=>{
        pageFor[group]=Math.max(0,Math.min(pageFor[group],Math.ceil(data.length/pageSize)-1));
        const offset=pageFor[group]*pageSize;
        return `<div class="school-grid" tabindex="-1" data-results="${group}">${data.slice(offset,offset+pageSize).map(x=>ui.schoolCard(x.school,x)).join("")}</div>${pagination(group,data.length)}`;
      };
      const full = window.UniPathI18n.number(catalog.schools.length);
      const place = ui.country ? window.UniPathDestinations.label(ui.country) : "";
      const unlisted = Boolean(ui.country) && !ui.countryCount(ui.country) && !state().personalSchools?.some(s=>s.country===ui.country);
      const controls = `<div class="button-row">
        ${btn("personal-school",L("+ Add a missing school","＋ 补充院校","＋ 補充院校"),{},"outline")}
        ${filters().query ? btn("clear-search",t("Clear search")):""}
        ${filters().programQuery ? btn("clear-program",t("Clear program filter")):""}
        ${ui.withinBudget ? btn("within-budget",t("Clear budget filter")):""}
        ${view==="saved" ? btn("view-schools",t("Show all schools"),{value:"all"}):""}
        ${ui.country ? btn("choose-destination",L("Search all destinations","搜索全部地区","搜尋全部地區"),{country:""},unlisted || filters().query ? "outline" : "quiet"):""}
        ${unlisted ? btn("world-panel",L("Choose another country or region","换一个国家或地区","換一個國家或地區"),{open:"1"}) : ""}
        ${excluded.length || unknown.length ? btn("relax-must",L("Make requirements optional","改为偏好","改為偏好"),{},"outline"):""}
        ${unlisted ? "" : btn("reset-filters",L("Clear all filters","清除全部筛选","清除全部篩選"))}
      </div>`;
      const empty = unlisted ? L(`UniPath doesn’t list institutions in ${place} yet. Check the national list of recognized universities, or search other destinations.`,
          `UniPath 暂未收录${place}的院校。可查阅当地教育部门认可的大学名单，或搜索其他地区。`,`UniPath 暫未收錄${place}的院校。可查閱當地教育部門認可的大學名單，或搜尋其他地區。`) :
        view==="saved" && !state().saved.length ? t("Your shortlist is empty. Save schools to see them here.") :
        unknown.length&&(filters().programQuery || selectedTopics().length) ? L(
          "Course details are missing for these listings. Open a school below to check its official site.",
          "这些学校尚未收录对应项目。可以在下方「待核实」中打开学校官网确认。",
          "這些院校尚未收錄相應課程。可在下方「待核實」開啟學校官網確認。") :
        filters().programQuery || selectedTopics().length ? L("No confirmed match in this sample. A university may still offer the program.","当前样本没有能确认的项目。学校仍可能开设该专业。","目前樣本沒有可確認的課程。院校仍可能開設該課程。") :
        filters().query?.trim() && !excluded.length ? (place ? L(`No school or city in ${place} matches “${filters().query.trim()}”. Check the spelling or search all destinations.`,
          `${place}没有与「${filters().query.trim()}」匹配的学校或城市。请检查拼写，或搜索全部地区。`,`${place}沒有與「${filters().query.trim()}」相符的院校或城市。請檢查拼寫，或搜尋全部地區。`) :
          L(`No school or city matches “${filters().query.trim()}”. Try the English name, an abbreviation or the city.`,
          `没有与「${filters().query.trim()}」匹配的学校或城市。可试试英文名、简称或所在城市。`,`沒有與「${filters().query.trim()}」相符的院校或城市。可試試英文名、簡稱或所在城市。`)) :
        L("No confirmed match for all required conditions.","没有能确认满足全部硬条件的学校。","沒有可確認符合全部硬條件的院校。");
      const conflicts = [...new Set(excluded.flatMap(x=>x.criteria.filter(c=>c.status==="different" && c.required).map(c=>labelOf(c.key))))];
      root.innerHTML = `${excluded.length ? `<p class="note up-excluded">${L("Different from required filters","不符合硬条件","不符合硬條件")} · ${excluded.length} / ${full} · ${e(conflicts.join(" / "))}</p>`:""}
        ${usable.length ? draw(usable) : `<div class="card empty"><p>${e(empty)}</p>${controls}</div>`}
        ${unknown.length ? `<details id="up-pending" class="up-fold" ${!usable.length || showPending?"open":""}>
          <summary>${L("Needs verification","待核实","待核實")} · ${unknown.length}</summary>
          <p class="note">${L("A required condition is missing, conflicting or historical. Confirm it before you decide.","至少一个硬条件资料缺失、互相冲突或只有历史记录，请先核实。","至少一個硬條件資料缺失、互相衝突或只有歷史記錄，請先核實。")}</p>
          ${draw(unknown,"pending")}</details>` : ""}`;
      root.querySelector("#up-pending")?.addEventListener("toggle",event=>{if (event.target.isConnected) showPending=event.target.open;});
    }

    function snapshot() {
      return {country:ui.country,filters:{...filters()},life:{...life},required:[...ui.required],budget,currency,within:ui.withinBudget,view,chanceTier};
    }
    function cancel() {
      const op=pending;
      pending=null;
      if(op){op.abort();message="";feedback();}
    }
    function redraw(){
      cancel(); revision++;showPending=false;
      ui.render();
    }
    function restore(data){
      ui.filters={...data.filters}; ui.country=data.country;
      ui.required.clear();data.required.forEach(k=>ui.required.add(k));
      life={...data.life};budget=data.budget;currency=data.currency;ui.withinBudget=data.within;
      view=data.view; chanceTier=data.chanceTier||""; previous=null;failed=message=lastSource="";
      lastTerm=natural=data.term||"";redraw();
    }
    function reset() {
      cancel();rankings.clear();pageFor.matches=pageFor.pending=0;view="recommend";chanceTier="";previous=null;
      failed=natural=message=currency=lastTerm=lastSource="";budget=0;
      life=profileCampus();showPending=false;revision++;
    }
    function summary(){
      const {rows:all,usable:good,unknown:verify}=ranked();
      const visible=good.length?good:verify;
      const start=(good.length?pageFor.matches:pageFor.pending)*pageSize;
      const regions=new Map((filters().countries||[]).map(cc=>[cc,{name:catalog.countryOptions[cc],matches:0,pending:0}]));
      if(regions.size){
        for(const row of all){
          const group=regions.get(row.school.country);
          if(group && !row.blocked)group[row.pending?"pending":"matches"]++;
        }
      }
      return {count:good.length,unverified:verify.length,regions:[...regions.values()],items:visible.slice(start,start+4),
        labels:appliedLabels(),phrase:lastTerm,source:lastSource,revision,undo:!!previous};
    }
    function manual(){
      cancel();previous=null;revision++;message=failed="";
    }
    function clearPhrase(){
      manual();failed=message=natural=lastTerm=lastSource="";
      const field=main.querySelector("#school-request");if(field)field.value="";
      feedback();
    }
    function undo(id=revision){
      if(!previous||id!==revision)return false;
      restore(previous);return true;
    }
    function mergePhrase(phrase,raw){
      const local=parse(phrase);
      const facts=intent.ground(raw||{},phrase);
      const extra=proposals(facts,local);
      const patch={...extra,...local};
      const folded=phrase.normalize("NFKC").toLowerCase().trim();
      const exactPlace=local.query && W.clean(local.query)===W.clean(phrase);
      if(exactPlace){
        delete patch.programQuery;
        if(!local.country)delete patch.country;
      }
      // A bare school / city / acronym must remain searchable even when
      // the model returns an empty interpretation or is unavailable.
      if(!Object.keys(patch).length && !/^(?:hi|hello|help|你好|您好)$/i.test(folded))patch.query=phrase.trim().slice(0,80);
      if(patch.programQuery && !patch.topic){
        const topic=window.UniPathSubjects.find(s=>s.name.some(n=>W.clean(n)===W.clean(patch.programQuery)));
        if(topic){patch.topic=topic.id;delete patch.programQuery;}
      }
      if(patch.topic)delete patch.programQuery;
      if(patch.type && !/(?:prefer|ideally|if possible|最好|偏好|优先|優先|希望)[^,，.。;；]{0,18}(?:public|private|私立|公立|[国國]立|公[办辦]|民[办辦])/i.test(phrase))patch.typeMust=true;
      const addition=/\b(?:add|also include|as well|too|along with)\b|加上|也要|也想|以及|加进|加進|也看/i.test(phrase);
      const current=filters().countries||[ui.country].filter(Boolean);
      if(addition && current.length && (patch.country||patch.countries)){
        const group=[...new Set([...current,...(patch.countries||[patch.country])])];
        if(group.length>1){patch.countries=group;delete patch.country;}
      }
      return patch;
    }
    function apply(change,phrase,source,failure,fromPanel){
      const before={...snapshot(),term:lastTerm};
      const f={...filters()};
      const asksMore=/^(?:再|还|還|也|继续|繼續|改|换|換|只|仅|僅|加|去掉|去除|不要|取消|最好|偏好|只限|不[要限]|(?:add|also|and|only|remove|drop|prefer|change|switch|instead|now|make|with|without|keep|filter|limit)\b)/i.test(phrase);
      const named=typeof change.query==="string" && change.query.trim();
      const literalName=named && W.clean(named)===W.clean(phrase);
      const wantsArea=!!(change.topic||change.programQuery);
      const moves=!!(change.countries?.length || (change.country!==undefined && change.country!==ui.country));
      if((lastTerm && !asksMore && (named || moves || wantsArea) && !fromPanel) || literalName){
        // A new main search replaces the last search's inferred facets.
        f.topics=[];f.query=f.programQuery="";f.type=f.setting="";
        if(literalName){f.region="";ui.required.delete("region");f.major="";ui.required.delete("major");}
        ui.required.delete("type");ui.required.delete("setting");
        life=profileCampus();budget=0;currency="";ui.withinBudget=false;
        if(named && !change.countries && change.country===undefined){
          ui.country="";delete f.countries;f.route="";
        }
      }
      if(moves){
        f.query=f.route=f.region="";
        ui.required.delete("region");
      }
      if(change.countries?.length){
        f.countries=change.countries.filter(cc=>Object.hasOwn(catalog.countryOptions,cc));
        ui.country="";
      }else if(typeof change.country==="string" && (!change.country||Object.hasOwn(countries,change.country))){
        ui.country=change.country;delete f.countries;
      }
      if(change.clearQuery)f.query="";
      if(change.clearTopic){f.topics=[];f.major=f.programQuery="";ui.required.delete("major");}
      if(change.clearBudget){budget=0;currency="";ui.withinBudget=false;}
      for(const key of campusKeys){
        if(!["","must","prefer"].includes(change[key]))continue;
        if(change[key]){
          if(key==="cool")delete life.warm;
          if(key==="warm")delete life.cool;
          life[key]=change[key];
        }else delete life[key];
      }
      for(const key of ["type","setting"]){
        if(change[key]!==""&&!Object.hasOwn(key==="type"?ui.types:ui.settings,change[key]))continue;
        f[key]=change[key];
        if(f[key]&&change[key+"Must"])ui.required.add(key);
        else ui.required.delete(key);
      }
      if(majors.topic(change.topic)){
        const requested=change.topics || [change.topic];
        f.topics=/\b(?:add|include|also)\b|加上|也要|也想|也看|以及/i.test(phrase)?
          [...new Set([...(f.topics||[]),...requested])].slice(0,4):requested;
        f.major=f.programQuery="";ui.required.delete("major");
      }
      if(typeof change.query==="string")f.query=change.query.trim().slice(0,80);
      if(typeof change.programQuery==="string"){
        f.programQuery=change.programQuery.trim().slice(0,80);
        f.topics=[];f.major="";ui.required.delete("major");
      }
      if(Number.isInteger(change.budget)&&change.budget>0 && !change.clearBudget){
        budget=change.budget;
        currency=money.includes(change.currency)?change.currency:"";
      }
      previous=before;ui.filters=f;lastTerm=phrase;lastSource=source;
      natural=phrase;failed=failure?phrase:"";view="recommend";pageFor.matches=pageFor.pending=0;
      const notes=[];
      if(failure)notes.push(failure,L("Local results shown.","正在显示本地搜索结果。","正在顯示本機搜尋結果。"));
      if(change.quiet||change.walkable||change.clubs)notes.push(L("Check surroundings and clubs under Campus life.","请在「校园生活」核实周边环境和社团。","請在「校園生活」核實周邊環境和社團。"));
      if(budget&&!currency)notes.push(L("Choose a currency to apply the budget.","请选择币种后再按预算筛选。","請選擇幣別後再依預算篩選。"));
      message=notes.join(" ");
      redraw();
      if(budget&&!currency){
        main.querySelector("#up-life")?.setAttribute("open","");
      }
      return summary();
    }
    async function search(text,{signal,onStatus,fromPanel=false}={}){
      const phrase=String(text||"").trim().slice(0,250);
      if(!phrase){main.querySelector("#school-request")?.focus();return null;}
      cancel();
      // A conversational message entered in the directory bar must not be
      // interpreted as a set of filters. A redirected turn carries no history.
      if(!fromPanel && ui.searchOnline() && intent.conversational(phrase) &&
          intent.messageMode(phrase,{page:"schools",hasResults:!!lastTerm})==="general"){
        const accepted=ui.askWithoutPage(phrase);
        if(accepted){
          natural=lastTerm;
          const field=main.querySelector("#school-request");
          if(field)field.value=natural;
        }
        failed="";
        message=accepted?L("Opened in chat. Filters unchanged.","已转到聊天，院校筛选不变。","已轉到聊天，院校篩選不變。"):
          L("Use Ask Qwen for this message. Filters unchanged.","这句话可以发给 Qwen 聊天，院校筛选不变。","這句話可以傳給 Qwen 聊天，院校篩選不變。");
        feedback();
        return null;
      }
      const ctrl=pending=new AbortController(), key=JSON.stringify(snapshot());
      const stop=()=>{if(pending===ctrl)cancel();};
      signal?.addEventListener("abort",stop,{once:true});
      const timer=setTimeout(()=>ctrl.abort(),22000);
      const online=ui.searchOnline();
      pendingSince=Date.now();failed="";
      const startPage=ui.page();
      message=online?L("Matching schools…","正在匹配院校…","正在配對院校…"):"";
      if(!fromPanel)natural=phrase;
      feedback();onStatus?.(message);
      let answer={},failure="",source="local";
      try{
        if(signal?.aborted)throw new DOMException("Stopped","AbortError");
        if(catalog.ready===false){
          try{await catalog.ensureDirectory();}
          catch{if(pending===ctrl)cancel();throw new Error("offline");}
          if(pending!==ctrl||signal?.aborted)return null;
        }
        if(online){
          if(!ui.connected() && !await ui.prepareModel())throw new Error("offline");
          if(ctrl.signal.aborted)throw new Error("timeout");
          answer=await ui.fast("search",{request:phrase},ctrl.signal);
          source="qwen";
        }
      }catch(error){
        if(catalog.ready===false)throw error;
        if(pending===ctrl && !signal?.aborted)failure=ui.serviceError(ctrl.signal.aborted?new Error("timeout"):error);
      }finally{
        signal?.removeEventListener("abort",stop);clearTimeout(timer);
      }
      if(pending!==ctrl||signal?.aborted||ui.page()!==startPage||key!==JSON.stringify(snapshot())){
        if(pending===ctrl)cancel();
        return null;
      }
      pending=null;
      const patch=mergePhrase(phrase,answer);
      if(!Object.keys(patch).length){
        message=L("Try a school name, destination or subject.","试试输入校名、目的地或专业。","試試輸入校名、目的地或專業。");
        feedback();return null;
      }
      const result=apply(patch,phrase,source,failure,fromPanel);
      if(!fromPanel){
        const input=main.querySelector("#school-request");
        if(input && window.innerWidth>=760){input.focus({preventScroll:true});input.select();}
        const count=main.querySelector("#school-count");
        if(count && count.getBoundingClientRect().top>innerHeight*.73)count.scrollIntoView({block:"center"});
      }
      return {...result,warning:message};
    }
    function input(target){
      if(target.id!=="school-request")return false;
      cancel();natural=target.value;message=failed="";feedback();return true;
    }
    function change(target) {
      if (!target.closest("#up-life")) return false;
      previous={...snapshot(),term:lastTerm};
      if (target.name==="search-currency") currency=target.value;
      else if (target.name==="search-budget") {
        budget=Math.max(0,Math.min(999999999,Math.floor(Number(target.value)||0)));
        target.value=budget || "";
      } else {
        const key=target.name.slice(5);
        if (!campusKeys.includes(key)) return false;
        if (target.value) life[key]=target.value; else delete life[key];
      }
      cancel();revision++;results();return true;
    }
    const actions = {
      "my-destinations":b=>{
        const options=ui.validDestinations(state().profile.destinations);
        if(!options.length)return;
        const codes=b.getAttribute("aria-pressed")==="true"?[]:options;
        selectRegions(codes);
        main.querySelector('[data-action="my-destinations"]')?.focus({preventScroll:true});
      },
      "discuss-results":()=>ui.openAssistant({mode:"chat"}),
      "retry-find":()=>{if(failed)void search(failed);},
      "cancel-find":()=>{
        cancel();message=L("Stopped. Your filters are unchanged.","已停止，筛选条件未改动。","已停止，篩選條件未改動。");feedback();
        main.querySelector("#school-request")?.focus({preventScroll:true});
      },
      "remove-destination":b=>{
        previous={...snapshot(),term:lastTerm};
        const left=(filters().countries||[]).filter(cc=>cc!==b.dataset.code);
        if(left.length>1)filters().countries=left;
        else{delete filters().countries;ui.country=left[0]||"";}
        redraw();
      },
      "undo-filters":()=>undo(),
      "restore-filters":()=>restore({filters:ui.defaultFilters(),country:"",required:[],life:profileCampus(),budget:0,currency:"",within:false,view:"recommend"}),
      "reset-filters":()=>restore({filters:{query:""},country:"",required:[],life:{},budget:0,currency:"",within:false,view:"all"}),
      "save-ranking":()=>{
        for (const key of pref) state().profile[key]=filters()[key] || "";
        ui.save();activeConditions();notify(t("Profile preferences saved."));
      },
      "remove-life":b=>{previous={...snapshot(),term:lastTerm};delete life[b.dataset.key];redraw();},
      "profile-budget":()=>{
        const p=state().profile;
        if(!Number(p.annualBudget)||!money.includes(p.currency))return;
        previous={...snapshot(),term:lastTerm};budget=Number(p.annualBudget);currency=p.currency;
        ui.withinBudget=false;redraw();
        main.querySelector('[name=search-budget]')?.focus({preventScroll:true});
      },
      "clear-cost":()=>{previous={...snapshot(),term:lastTerm};budget=0;currency="";redraw();},
      "remove-topic":b=>{previous={...snapshot(),term:lastTerm};filters().topics=filters().topics.filter(k=>k!==b.dataset.topic);redraw();},
      "relax-must":()=>{
        previous={...snapshot(),term:lastTerm};ui.required.clear();ui.withinBudget=false;budget=0;
        for (const k of Object.keys(life)) life[k]="prefer";
        redraw();
      },
      "view-schools":b=>{view=b.dataset.value;redraw();},
      "filter-tier":b=>{chanceTier=chanceTier===b.dataset.value?"":b.dataset.value;pageFor.matches=pageFor.pending=0;redraw();},
      "directory-page":b=>{
        const group=b.dataset.list;
        if (!Object.hasOwn(pageFor,group)) return;
        pageFor[group]=Number(b.dataset.index);
        if (group==="pending") showPending=true;
        results();
        const target=main.querySelector(`[data-results="${group}"]`);
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:"start"});
      },
    };
    return {actions,openSaved(){reset();life={};view="saved";},
      forms:{"smart-schools":form=>{void search(form.elements.request.value);}},
      views,naturalForm,lifeFilters,coverage,selectRegions,results,preferred,topicLinks,match,labelOf,reset,input,change,cancel,lifeNames,search,summary,undo,clearPhrase,topMatches,
      hasQuery:()=>!!lastTerm,manual,connection, currentLife:()=>({...life})};
  }
  window.UniPathFinder = {create,parse,proposals,lifeNames,subjectsIn};
})();
