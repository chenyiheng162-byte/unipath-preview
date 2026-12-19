(() => {
  "use strict";
  const C=window.UniPathProfileCore;
  const {localize:L,t}=window.UniPathI18n;
  const icon=window.UniPathIcons.draw;
  const catalog=window.Admissions;
  const deferKey="unipath-profile-deferred-v1";
  const loose=v=>typeof v==="string"?v:"";
  const seasons=()=>({fall:L("Fall","秋季","秋季"),winter:L("Winter","冬季","冬季"),
    spring:L("Spring","春季","春季"),summer:L("Summer","夏季","夏季")});
  function labels(){return {
    displayName:L("Preferred name","怎么称呼你","怎樣稱呼你"),
    year:t("School year"),currentSchool:L("Current school","在读学校","就讀學校"),
    schoolLocation:L("School location","学校所在地区","學校所在地區"),
    curriculum:L("Curriculum","课程体系","課程體系"),graduationYear:L("Graduation year","毕业年份","畢業年份"),
    gpa:L("GPA or overall average","GPA 或总平均分","GPA 或總平均分"),
    satScore:"SAT",actScore:"ACT",englishTest:L("English proficiency","语言考试及成绩","語言考試及成績"),
    otherTests:L("Additional tests","其他考试","其他考試"),
    certifications:L("Certificates","证书与资格","證書與資格"),
    achievements:L("Awards & achievements","获奖与学术成果","獲獎及學術成果"),
    activities:L("Projects, roles & activities","项目、社团和活动","項目、社團和活動"),
    entryYear:L("University entry year","大学入学年份","大學入學年份"),
    entrySeason:L("Entry term","入学季","入學季"),
    annualBudget:L("Total budget per year","每年总预算","每年總預算"),
    currency:L("Currency","币种","幣別"),
    goalNotes:L("What matters to you?","你最在意什么","你最在意甚麼"),
    major:t("Preferred academic area"),subject:L("Subject","科目","科目"),
    grade:L("Subject grade","科目成绩","科目成績"),
    region:t("Preferred location"),setting:t("Campus setting"),type:t("School type"),habit:t("Study & campus habits"),
  };}
  function create(ui) {
    const {e,notify}=ui;
    const dialog=document.getElementById("student-dialog");
    let draft,step=0,first=false,importing=false,dirty=false,worldOpen=false;
    const importer=window.UniPathRecordImport.create(ui,dialog,{
      labels,profile:()=>draft,back:()=>{ importing=false;render(); },
      accept:next=>{
        draft=next;step=1;dirty=true;importing=false;render();
        const message=dialog.querySelector("#profile-message");
        message.textContent=L("Added to this form. Check the fields and save your profile.","已填入表单，请核对后保存档案。","已填入表格，請核對後儲存檔案。");
      },
    });
    const pages=()=>[
      ["user-round",L("About you","基本情况","基本情況"),L("Tell us where you are in school. Leave anything undecided blank.","先填你确定的部分，其他信息可以以后补。","先填你確定的部分，其他資料可以稍後補充。")],
      ["graduation-cap",L("Academics","成绩与经历","成績與經歷"),L("Keep the original grading scale. Skip exams you haven’t taken.","保留成绩单上的原始计分方式，未考的项目可以留空。","保留成績表上的原始計分方式，未考的項目可留空。")],
      ["target",L("Goals & budget","目标与预算","目標與預算"),L("Select one or more destinations. You can explore other choices at any time.","可选多个目的地和专业方向，以后仍能自由探索其他选项。","可選多個目的地和專業方向，以後仍能自由探索其他選項。")],
      ["school",L("Campus life","校园偏好","校園偏好"),L("These preferences help order your results. They won’t hide other schools.","这些偏好用于推荐排序，仍然可以查看其他学校。","這些偏好用於推薦排序，仍然可以查看其他院校。")],
    ];
    const option=(key,name,value)=>`<option value="${e(key)}"${value===key?" selected":""}>${e(name)}</option>`;
    const field=(key,hint="",list="",extra="")=>`<label class="pf-field">
      <span>${e(labels()[key])}</span><input name="${key}" data-pf="${key}" autocomplete="off" maxlength="${C.limits[key]||80}" placeholder="${e(hint)}"
      value="${e(loose(draft[key]))}" ${list?`list="${list}"`:""} ${extra}>${source(key)}
      </label>`;
    const longField=(key,hint,rows=2)=>`<label class="pf-field pf-wide"><span>${e(labels()[key])}</span>
      <textarea name="${key}" data-pf="${key}" maxlength="${C.limits[key]}" rows="${rows}" placeholder="${e(hint)}">${e(loose(draft[key]))}</textarea>${source(key)}</label>`;
    const select=(key,options,blank=L("Undecided","暂未确定","尚未確定"))=>`<label class="pf-field">
      <span>${e(labels()[key])}</span>
      <select name="${key}" data-pf="${key}">${blank?option("",blank,draft[key]):""}
        ${Object.entries(options).map(([k,n])=>option(k,t(n),draft[key])).join("")}
      </select>${source(key)}</label>`;
    function source(key,g=null){
      const list=(draft.recordSources||[]).filter(s=>s.key===key&&
        (g?C.clean(g.subject)===C.clean(s.subject)&&C.clean(g.term)===C.clean(s.term)&&g.score===s.value:
          C.additive.has(key)?draft[key]?.includes(s.value):draft[key]===s.value));
      const names=[...new Set(list.map(x=>x.name))];
      return names.length?`<small class="pf-source">${icon("file-check-2",14)} ${e(names.join(" · "))}</small>`:"";
    }
    function group(name,options,heading){
      return `<fieldset class="pf-picks"><legend>${e(heading)}</legend><div>
        ${Object.entries(options).map(([key,label])=>`<button type="button" class="pf-tag" aria-pressed="${draft[name].includes(key)}" data-pf-list="${name}" data-key="${key}">${icon("check",15)}${e(label)}</button>`).join("")}
      </div></fieldset>`;
    }
    const picker=(id,values)=>`<datalist id="${id}">${values.map(v=>`<option value="${e(v)}"></option>`).join("")}</datalist>`;
    function basics(){
      const year=new Date().getFullYear();
      return `${importButton(true)}
        <div class="pf-grid">
          ${field("displayName",L("Nickname or first name","昵称或名字","暱稱或名字"))}
          ${select("year",ui.years)}
          ${field("currentSchool",L("School name","学校名称","學校名稱"),"pf-schools")}
          ${field("schoolLocation",L("City or country","城市或国家","城市或國家"))}
          ${field("curriculum",L("IB, AP, A Levels…","IB、AP、A Level…","IB、AP、A Level…"),"pf-curricula")}
          ${field("graduationYear",String(year+1),"pf-grad",'inputmode="numeric" pattern="20[0-9]{2}"')}
        </div>
        ${picker("pf-schools",[...new Set([ui.state.profile.currentSchool,...ui.state.saved.map(x=>catalog.getSchool(x)?.name)].filter(Boolean))])}
        ${picker("pf-curricula",["IB Diploma","AP","A Levels","IB MYP","IB Career-related Programme","HKDSE","OSSD","BC Dogwood Diploma","Australian Curriculum","Singapore A-Level",L("Chinese National Curriculum","中国普通高中课程","中國普通高中課程"),L("US high school diploma","美国高中课程","美國高中課程")])}
        ${picker("pf-grad",Array.from({length:8},(_,n)=>String(year-1+n)))}
        <p class="pf-private">${icon("shield-check",17)}${!ui.canConnect ? L("The school edition is offline. Records stay in this browser.","校园版离线运行。资料保存在此浏览器。","校園版離線運作。資料保存在此瀏覽器。"):L("Your profile stays in this browser. Files are processed by Qwen only when you choose.","档案保存在此浏览器。只有你主动确认，才会发送资料给 Qwen。","檔案保存在此瀏覽器。只有你主動確認，才會傳送資料給 Qwen。")}</p>
        ${first?`<button type="button" data-pf-command="restore" class="pf-link">${L("Already have a UniPath backup? Restore it","已有 UniPath 备份？恢复工作区","已有 UniPath 備份？還原工作區")}</button>`:""}`;
    }
    function importButton(large=false){
      return `<button type="button" class="pf-import-trigger ${large?"pf-drop":""}" data-pf-command="import">
        <span class="pf-upload-icon">${icon("cloud-upload",24)}</span>
        <span><strong>${ui.canConnect?L("Fill from your documents with Qwen","上传多份资料，让 Qwen 帮你填写","上傳多份資料，讓 Qwen 幫你填寫"):L("Read records offline","离线读取资料","離線讀取資料")}</strong>
        <small>${ui.canConnect?L("Transcripts, test results and résumés · up to 6 files","成绩单、考试报告、简历等，支持拖入最多 6 份文件","成績表、考試報告、履歷等，可拖入最多 6 份檔案"):L("Text, Word and Excel · local suggestions","文本、Word 和 Excel · 本地建议","文字、Word 和 Excel · 本機建議")}</small></span>
        ${icon("chevron-right",19)}</button>`;
    }
    function gradeRow(g,i){
      const topic=L("Subject","科目","科目"),score=L("Grade","成绩","成績"),term=L("Term","学期","學期");
      return `<div class="pf-subject-row">
        ${[["subject",topic,L("Mathematics","数学","數學"),90],["score",score,"96 / 100",55],["term",term,L("Fall 2026","2026 秋","2026 秋"),60]].map(([k,n,h,max])=>
        `<label class="pf-field"><span>${n}</span><input autocomplete="off" data-row="${i}" data-grade="${k}" aria-label="${n} ${i+1}" maxlength="${max}" ${k==="subject"?'list="pf-subject-list"':""} placeholder="${h}" value="${e(g[k])}"></label>`).join("")}
        <button type="button" class="dash-tool" data-pf-command="remove-score" data-index="${i}" aria-label="${L("Remove grade","删除成绩","刪除成績")} ${i+1}">${icon("trash-2",17)}</button>${source("grade",g)}
      </div>`;
    }
    function academics(){
      return `${importButton()}
        <div class="pf-grid">
          ${field("gpa",L("e.g. 3.8 / 4.0 or 92%","例如 3.8 / 4.0 或 92%","例如 3.8 / 4.0 或 92%"))}
          ${field("englishTest","IELTS 7.5 / TOEFL 105","pf-english")}
          ${field("satScore",L("SAT total","SAT 总分","SAT 總分"))}
          ${field("actScore",L("ACT composite","ACT 综合分","ACT 綜合分"))}
          ${longField("otherTests",L("IB predicted grades, AP exams…","IB 预估分、AP 考试等","IB 預估分、AP 考試等"))}
        </div>
        ${picker("pf-english",["IELTS ","TOEFL iBT ","Duolingo English Test ","PTE Academic ",L("Not taken yet","尚未考试","尚未考試")])}
        <div class="pf-title-row"><h3>${L("Subject grades","各科成绩","各科成績")}</h3>
          <button class="pf-link" type="button" data-pf-command="add-score">${icon("plus",16)}${L("Add subject","添加科目","新增科目")}</button></div>
        <div id="pf-grades">${draft.subjectGrades.map(gradeRow).join("")}</div>
        ${picker("pf-subject-list",L(["English","Mathematics","Biology","Physics","Chemistry","Economics","Computer Science","History","Geography","Visual Arts","Chinese"],["英语","数学","生物","物理","化学","经济","计算机科学","历史","地理","视觉艺术","中文"],["英語","數學","生物","物理","化學","經濟","計算機科學","歷史","地理","視覺藝術","中文"]))}
        <div class="pf-grid">
          ${longField("certifications",L("Name, level and year","证书名称、等级和年份","證書名稱、等級和年份"))}
          ${longField("achievements",L("One award or achievement per line","每行一项获奖或研究成果","每行一項獎項或研究成果"))}
          ${longField("activities",L("Your role, what you did and for how long","你负责什么、做了什么、持续多久","你的角色、做過甚麼、持續多久"))}
        </div>`;
    }

    function subjectOptions(){
      const assigned=new Set(draft.targetSubjects);
      const label=s=>L(...s.name);
      return `<div class="pf-taglist">${draft.targetSubjects.map(id=>window.UniPathSubjects.find(s=>s.id===id)).filter(Boolean).map(s=>`<button type="button" class="pf-tag" data-pf-command="remove-target" data-key="${s.id}" aria-label="${L("Remove","移除","移除")} ${e(label(s))}">${icon(window.UniPathIcons.bySubject[s.id],16)}${e(label(s))}${icon("x",15)}</button>`).join("")}</div>
        <select id="pf-subject-choice" aria-label="${L("Add a major","添加意向专业","新增意向專業")}" ${assigned.size>=6?"disabled":""}>
        <option value="">${L("Choose a major · up to 6","添加意向专业，最多 6 个","新增意向專業，最多 6 個")}</option>
        ${window.UniPathSubjects.filter(v=>!assigned.has(v.id)).sort((a,b)=>Number(b.area===draft.major)-Number(a.area===draft.major)||label(a).localeCompare(label(b))).map(s=>option(s.id,label(s),"")).join("")}</select>`;
    }
    const D=window.UniPathDestinations;
    const maxDestinations=6;
    const destinationCount=()=>L(`${draft.destinations.length} of ${maxDestinations} selected`,`已选 ${draft.destinations.length} / ${maxDestinations}`,`已選 ${draft.destinations.length} / ${maxDestinations}`);
    function otherDestinations(){
      return draft.destinations.filter(code=>!D.isQuick(code)).map(code=>`<button type="button" class="pf-tag" aria-pressed="true" data-pf-list="destinations" data-key="${e(code)}"
        aria-label="${e(L("Remove ","移除","移除")+D.label(code))}">${icon("check",15)}${e(D.label(code))}${icon("x",15)}</button>`).join("");
    }
    function destinations(){
      const known=catalog.countryOptions;
      const quick=D.quick.filter(code=>Object.hasOwn(known,code));
      return `<fieldset class="pf-picks pf-destinations"><legend>${L("Where do you want to study?","目标留学地区","目標留學地區")}</legend>
        <div id="pf-dest-quick">${quick.map(key=>`<button type="button" class="pf-tag" aria-pressed="${draft.destinations.includes(key)}" data-pf-list="destinations" data-key="${key}">${icon("check",15)}${e(known[key])}</button>`).join("")}</div>
        <div id="pf-dest-other" class="pf-dest-other">${otherDestinations()}</div>
        <p class="pf-hint" id="pf-dest-count" role="status">${e(destinationCount())}</p>
        <details class="pf-world" ${worldOpen?"open":""}><summary>${icon("globe",17)}${L("Add another country or region","添加其他国家或地区","新增其他國家或地區")}</summary>
          ${D.picker("pf-world",()=>({
            selected:draft.destinations,counts:ui.countryCounts,full:draft.destinations.length>=maxDestinations,
            fullNote:L("Remove one to add another.","先移除一个才能再添加。","先移除一個才能再新增。"),
            label:L("Countries and regions","国家和地区","國家和地區"),
            attributes:code=>`data-pf-command="world-pick" data-key="${e(code)}"`,
            onEscape:()=>{const fold=dialog.querySelector(".pf-world");if(fold){fold.open=false;worldOpen=false;fold.querySelector("summary").focus();}},
          }))}
        </details>
      </fieldset>`;
    }
    function syncDestinations(focus=""){
      const other=dialog.querySelector("#pf-dest-other");
      if(other)other.innerHTML=otherDestinations();
      dialog.querySelectorAll('#pf-dest-quick [data-pf-list="destinations"]').forEach(b=>b.setAttribute("aria-pressed",String(draft.destinations.includes(b.dataset.key))));
      const count=dialog.querySelector("#pf-dest-count");
      if(count)count.textContent=destinationCount();
      D.refresh("pf-world");
      if(focus)dialog.querySelector(`.world-option[data-key="${focus}"]`)?.focus({preventScroll:true});
    }
    function toggleDestination(code){
      const list=draft.destinations;
      if(list.includes(code))list.splice(list.indexOf(code),1);
      else if(list.length>=maxDestinations){
        const message=dialog.querySelector("#profile-message");
        if(message)message.textContent=L(`Choose up to ${maxDestinations} destinations. Remove one to add another.`,`最多选择 ${maxDestinations} 个地区，请先移除一个。`,`最多選擇 ${maxDestinations} 個地區，請先移除一個。`);
        return false;
      }else list.push(code);
      dirty=true;
      return true;
    }
    function goals(){
      const year=new Date().getFullYear();
      return `<div class="pf-grid">
        ${field("entryYear",String(year+1),"pf-year-list",'inputmode="numeric" pattern="20[0-9]{2}"')}
        ${select("entrySeason",seasons())}</div>
        ${picker("pf-year-list",Array.from({length:8},(_,i)=>String(year+i)))}
        ${destinations()}
        ${select("major",ui.majorNames(),t("Undecided"))}
        <div class="pf-field"><span>${L("Majors to explore","意向专业","意向專業")}</span>
          <div id="pf-targets">${subjectOptions()}</div></div>
        <div class="pf-grid">
          ${field("annualBudget",L("Tuition and living costs","含学费和生活费","含學費和生活費"),"",'inputmode="numeric" type="number" min="1" max="999999999" step="1"')}
          ${select("currency",Object.fromEntries(C.currencies.map(c=>[c,c])),L("Choose currency","选择币种","選擇幣別"))}
        </div>
        <p class="pf-private">${L("Budget is a reference in your profile. Compare only estimates in the same currency.","预算仅作个人参考。费用比较只采用同币种的估算。","預算只作個人參考。費用比較只採用同幣別的估算。")}</p>`;
    }
    function campus(){
      const choices=window.UniPathFinder.lifeNames();
      const prefs=Object.fromEntries(["firstYear","housing","transit","warm","cool"].map(key=>[key,choices[key]]));
      return `<div class="pf-grid">${select("setting",ui.settings,t("Any setting"))}${select("type",ui.types,t("Either type"))}</div>
        <div class="pf-grid">${select("region",ui.regionChoices(draft.destinations.length===1?draft.destinations[0]:"",draft.region),t("Any location"))}${select("habit",ui.habits,t("Any habit"))}</div>
        ${group("campusPriorities",prefs,L("Campus preferences","生活偏好","生活偏好"))}
        ${longField("goalNotes",L("Study style, campus life, academic support…","学习方式、校园氛围、学术支持等","學習方式、校園氣氛、學術支援等"),3)}
        <div class="pf-summary">
          ${icon("shield-check",22)}<div><strong>${L("You control your records","资料由你掌控","資料由你掌控")}</strong>
          <p>${L("Edit your profile in Settings. Your files won’t be saved with your profile or sent with other AI requests.","以后可以在设置中修改。不会保存原文件，也不会在其他 AI 请求里附带上传的资料。","日後可於設定中修改。不會儲存原檔，也不會在其他 AI 請求中附帶上傳的資料。")}</p></div>
        </div>`;
    }
    function themeLabel(){
      return document.documentElement.dataset.theme==="dark"?
        L("Switch to light mode","切换为浅色模式","切換為淺色模式"):
        L("Switch to dark mode","切换为夜间模式","切換為夜間模式");
    }
    function themeButton(){
      if(!window.UniPathTheme)return "";
      const label=e(themeLabel());
      return `<button type="button" class="dash-tool pf-theme" data-pf-command="theme" aria-label="${label}" title="${label}">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7">
          <path class="pf-moon" d="M20 15A8.5 8.5 0 0 1 9 4a8.6 8.6 0 1 0 11 11Z"/>
          <g class="pf-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g>
        </svg>
      </button>`;
    }
    window.addEventListener("unipath:theme",()=>{
      const control=dialog.querySelector(".pf-theme");
      if(control){control.title=themeLabel();control.setAttribute("aria-label",themeLabel());}
    });
    function render(keepPosition=false){
      if(!draft)return;
      const steps=pages();
      const list=[basics,academics,goals,campus];
      const current=steps[step];
      const previousScroll=dialog.querySelector(".pf-content")?.scrollTop||0;
      dialog.classList.toggle("pf-reading",importing);
      dialog.innerHTML=`<div class="pf-layout">
        <aside class="pf-side">
          <div class="pf-brand"><span class="brand-mark" aria-hidden="true"><i></i></span>UniPath</div>
          <h2>${first?L("Set up your profile","建立申请档案","建立申請檔案"):L("Student profile","个人档案","個人檔案")}</h2>
          <nav aria-label="${L("Profile steps","建档步骤","建檔步驟")}">
            ${steps.map(([glyph,title],i)=>`<button type="button" data-pf-step="${i}" ${!importing && i===step?'aria-current="step"':""} ${importing?"disabled":""}>
              <span>${i<step&&!importing?icon("check",17):i+1}</span><b>${e(title)}</b></button>`).join("")}
          </nav>
          <div class="pf-side-bottom">${icon("shield-check",18)}${L("Saved in this browser","档案保存在此浏览器","檔案儲存於此瀏覽器")}</div>
        </aside>
        <div class="pf-main">
          <header class="pf-top">
            <span class="pf-progress-label"><span>${importing?L("Review documents","整理资料","整理資料"):L("Step ","第 ","第 ")+(step+1)+L(" of 4"," 步 / 共 4 步"," 步 / 共 4 步")}</span><span class="pf-progress-compact" aria-hidden="true">${importing?L("Files","资料","資料"):(step+1)+" / 4"}</span></span>
            <select id="pf-locale" aria-label="${t("Language")}">${[["en","English"],["zh-Hans","简体中文"],["zh-Hant","繁體中文"]].map(([k,n])=>option(k,n,window.UniPathI18n.locale)).join("")}</select>
            ${themeButton()}
            <button type="button" data-pf-command="close" class="dash-tool" aria-label="${e(t("Close"))}">${icon("x",21)}</button>
          </header>
          <div class="pf-meter" aria-hidden="true"><i style="width:${(step+1)*25}%"></i></div>
          ${importing?importer.render():`<form id="pf-form" autocomplete="off">
            <div class="pf-content">
              <div class="pf-page-title"><h2 id="pf-title" tabindex="-1">${e(current[1])}</h2>
                <p>${e(current[2])}</p></div>
              <div id="profile-message" role="status"></div>
              ${list[step]()}
            </div>
            <footer class="pf-bottom">
              <button type="button" class="pf-link" data-pf-command="${step?"back":"close"}">${step?L("Back","上一步","上一步"):first?L("Set up later","稍后填写","稍後填寫"):t("Cancel")}</button>
              <div>${step<3?`<button type="button" data-pf-command="save" class="button button-quiet">${L("Save & close","保存并退出","儲存並離開")}</button>`:""}
                <button type="submit" id="pf-next" class="button button-dark">${step<3?L("Continue","下一步","下一步"):L("Save profile","保存档案","儲存檔案")}</button></div>
            </footer>
          </form>`}
        </div>
      </div>`;
      if (!dialog.open)dialog.showModal();
      if (importing)importer.refreshCount();
      if(keepPosition)dialog.querySelector(".pf-content").scrollTop=previousScroll;
      else dialog.querySelector("#pf-title")?.focus({preventScroll:true});
    }

    function showImport(files=[]) {
      importing=true;
      importer.begin(render);
      render();
      if(files.length)void importer.add(files);
    }
    function start(at=0,welcome=false,fromFiles=false){
      if(ui.dialog.open)ui.dialog.close();
      draft=C.normalize(ui.state.profile);
      for(const k of ["subjectGrades","destinations","targetSubjects","campusPriorities","recordSources"])draft[k]=[...(draft[k]||[])];
      if(!draft.subjectGrades.length)draft.subjectGrades.push({subject:"",score:"",term:""});
      first=welcome;step=at;dirty=false;importing=false;worldOpen=false;D.reset("pf-world");
      if (fromFiles)showImport();else render();
    }
    function close(defer=true) {
      if ((dirty||importer.busy()) && !window.confirm(L("Discard changes that have not been saved?","放弃还没保存的修改吗？","放棄尚未儲存的修改嗎？")))return;
      if(first && defer)try{localStorage.setItem(deferKey,"1");}catch{}
      cleanUp();
    }
    function cleanUp(){
      importer.reset();
      if(dialog.open)dialog.close();
      draft=null;dialog.replaceChildren();importing=false;dirty=false;
    }
    function validate(){
      const form=dialog.querySelector("#pf-form");
      if(form && !form.reportValidity())return false;
      if(step===1){
        for(const [i,row] of draft.subjectGrades.entries()){
          const subject=row.subject.trim(),score=row.score.trim();
          if((!subject && !score && !row.term.trim()) || (subject && score))continue;
          const target=dialog.querySelector(`[data-row="${i}"][data-grade="${subject?"score":"subject"}"]`);
          target?.setCustomValidity(L("Add both a subject and a mark, or remove this row.","请同时填入科目和成绩，或删除这一行。","請同時填入科目和成績，或刪除此列。"));
          target?.reportValidity();return false;
        }
      }
      return true;
    }
    function save(){
      if(!validate())return;
      if(draft.annualBudget && !draft.currency){
        step=2;render();const field=dialog.querySelector("[name=currency]");
        field.setCustomValidity(L("Choose the currency of this budget.","请选择预算币种。","請選擇預算幣別。"));field.reportValidity();return;
      }
      const profile=C.normalize({...draft,setupVersion:1});
      // Any catalog region is allowed, not only the six quick destinations.
      profile.destinations=ui.validDestinations(draft.destinations);
      profile.recordSources=profile.recordSources.filter(s=>C.existing(profile,s)===s.value);
      if(profile.destinations.length===1 && profile.region && !Object.hasOwn(catalog.locationsFor(profile.destinations[0]),profile.region))profile.region="";
      const stored=ui.saveStudentProfile(profile);
      cleanUp();
      notify(stored ? L("Profile saved. Your overview is up to date.","档案已保存，概览已更新。","檔案已儲存，概覽已更新。") : L("Saved for this tab only. Download a backup before closing.","仅本次打开有效，请在关闭前下载备份。","只在此分頁有效，請在關閉前下載備份。"));
    }
    function fieldChanged(ev){
      const target=ev.target;
      if(!draft || importing)return;
      if (target.dataset.pf) {
        const key=target.dataset.pf;
        target.setCustomValidity("");
        dirty=dirty||draft[key]!==target.value;
        draft[key]=target.value;
        if(key==="major")dialog.querySelector("#pf-targets").innerHTML=subjectOptions();
        target.closest(".pf-field")?.querySelector(".pf-source")?.remove();
      }else if (target.dataset.grade) {
        const g=draft.subjectGrades[Number(target.dataset.row)];
        if (!g)return;
        g[target.dataset.grade]=target.value;
        target.closest(".pf-subject-row").querySelectorAll("input").forEach(f=>f.setCustomValidity(""));
        target.closest(".pf-subject-row").querySelector(".pf-source")?.remove();
        dirty=true;
      }
    }
    dialog.addEventListener("input",fieldChanged);
    dialog.addEventListener("toggle",event=>{
      if(!event.target.matches?.(".pf-world"))return;
      worldOpen=event.target.open;
      if(worldOpen && document.activeElement===event.target.querySelector("summary"))event.target.querySelector("[data-world-search]")?.focus({preventScroll:true});
    },true);
    dialog.addEventListener("change",ev=>{
      const target=ev.target;
      if(target.id==="pf-locale"){
        window.UniPathI18n.setLocale(target.value);
        render(true);return;
      }
      if(importing){importer.change(target);return;}
      if(target.id==="pf-subject-choice" && target.value && draft.targetSubjects.length<6){
        draft.targetSubjects.push(target.value);dirty=true;
        dialog.querySelector("#pf-targets").innerHTML=subjectOptions();
        dialog.querySelector("#pf-subject-choice").focus({preventScroll:true});
        return;
      }
      fieldChanged(ev);
    });
    dialog.addEventListener("click",event=>{
      const b=event.target.closest("button");
      if(!b||b.disabled)return;
      const {pfStep,pfList,pfCommand,key,index}=b.dataset;
      if(pfCommand==="theme"){
        const theme=window.UniPathTheme;
        theme?.set(theme.theme==="dark"?"light":"dark");
        return;
      }
      if(pfCommand==="close"){close();return;}
      if(importing){importer.click(b);return;}
      if(pfStep!=null){
        if(!validate())return;
        step=Number(pfStep);render();return;
      }
      if(pfCommand==="world-pick"){
        if(toggleDestination(key))syncDestinations(key);
        return;
      }
      if(pfList==="destinations"){
        if(toggleDestination(key))syncDestinations();
        if(!dialog.contains(b))dialog.querySelector(".pf-world summary, #pf-dest-quick .pf-tag")?.focus({preventScroll:true});
        else b.focus({preventScroll:true});
        return;
      }
      if(pfList){
        const entries=draft[pfList];
        if(entries.includes(key))entries.splice(entries.indexOf(key),1);
        else{
          if(pfList==="campusPriorities" && ["warm","cool"].includes(key)){
            const other=key==="warm"?"cool":"warm";
            if(entries.includes(other))entries.splice(entries.indexOf(other),1);
            dialog.querySelector(`[data-pf-list="campusPriorities"][data-key="${other}"]`)?.setAttribute("aria-pressed","false");
          }
          entries.push(key);
        }
        dirty=true;b.setAttribute("aria-pressed",String(entries.includes(key)));
        return;
      }
      if(pfCommand==="back"){if(validate()){step--;render();}}
      if(pfCommand==="save")save();
      if(pfCommand==="import")showImport();
      if(pfCommand==="restore"){
        close(false);
        if(!dialog.open)ui.restoreSetup();
      }
      if(pfCommand==="remove-target"){
        draft.targetSubjects=draft.targetSubjects.filter(id=>id!==key);
        dialog.querySelector("#pf-targets").innerHTML=subjectOptions();dirty=true;
      }
      if(pfCommand==="add-score" || pfCommand==="remove-score"){
        if(pfCommand==="remove-score")draft.subjectGrades.splice(Number(index),1);
        else if(draft.subjectGrades.length<90)draft.subjectGrades.push({subject:"",score:"",term:""});
        else return;
        dirty=true;
        dialog.querySelector("#pf-grades").innerHTML=draft.subjectGrades.map(gradeRow).join("");
        if(pfCommand==="add-score")dialog.querySelector('#pf-grades .pf-subject-row:last-child input')?.focus();
      }
    });
    dialog.addEventListener("submit",event=>{
      event.preventDefault();
      if(event.target.id!=="pf-form" || !validate())return;
      if(step===3)save();else {step++;render();}
    });
    dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
    dialog.addEventListener("dragover",event=>{
      if(!event.dataTransfer?.types?.includes("Files"))return;
      event.preventDefault();
      dialog.querySelector(".pf-drop")?.classList.add("dragging");
    });
    dialog.addEventListener("dragleave",()=>dialog.querySelector(".pf-drop")?.classList.remove("dragging"));
    dialog.addEventListener("drop",event=>{
      event.preventDefault();
      if(!event.dataTransfer?.files.length)return;
      if(importing)void importer.add([...event.dataTransfer.files]);
      else showImport([...event.dataTransfer.files]);
    });
    return {actions:{
      "student-profile":()=>start(),
      "profile-academics":()=>start(1),
      "profile-subject":()=>{
        start(1);
        const subject=dialog.querySelector('[data-grade="subject"]');
        subject?.focus({preventScroll:true});
        subject?.scrollIntoView({block:"center"});
      },
      "profile-import":()=>start(1,false,true),
    },welcome(){
      let defer=false;
      try{defer=localStorage.getItem(deferKey)==="1";}catch{}
      if(ui.state.profile.setupVersion!==1 && !defer)start(0,true);
    }};
  }
  window.UniPathProfile={create,labels,seasons};
})();
