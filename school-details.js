(() => {
  "use strict";
  const catalog = window.Admissions;
  const plans = window.UniPathSchoolPlans;
  const W = window.UniPathWorkspace;
  const F = window.UniPathFacts;
  const {t,localize:L,number,percent} = window.UniPathI18n;
  const resources = id => window.UniPathSchoolResources.get(id);
  const checked = () => L("Checked","核对日期","核對日期");
  const unknown = () => L("To verify","待核实","待核實");
  function create(ui,planner,finder) {
    const {btn,e,dialog,selectField,officialLink,notify,main} = ui;
    const state = () => ui.state;
    const headings = () => ({
      summary:L("Overview","概况","概況"), courses:L("Programs","项目","課程"),
      entry:L("Requirements","要求","要求"), costs:L("Costs & aid","费用与奖助","費用與資助"),
      campus:L("Campus life","校园生活","校園生活"), fit:L("My fit","个人分析","個人分析"),
    });
    function status(url) {
      if (!url) return "";
      const value = F.status(url);
      const labels = {reached:L("Link reached","链接可访问","連結可存取"),redirect:L("Link redirects","链接跳转","連結轉址"),
        missing:L("Page not found","未找到该页面","找不到該頁面"),check:L("Access unconfirmed","未确认链接可用","未確認連結可用")};
      return `<span class="up-source">${e(labels[value] || L("Link unchecked","链接未检查","連結未檢查"))}${value ? " · "+e(F.linkDate) : ""}</span>`;
    }
    function stats(school) {
      const us = F.timeline(school.id);
      if (us?.rate == null) return "";
      return `<div class="up-callout">
        <h3>${L("Institution-wide history","学校整体历史数据","院校整體歷史數據")}</h3>
        ${us.rate != null ? `<p><b>${number(Math.round(us.rate*10000)/100)}%</b> · ${L("Fall 2024 admission rate","2024 秋季录取率","2024 秋季取錄率")}</p>`:""}
        <p class="note">${L("All first-time undergraduate applicants in this institutional record. A program’s rate and your individual likelihood are unknown.","统计对象是该校记录中的首次本科申请者。无法据此推算项目录取率或你的个人概率。","統計對象為該校記錄中的首次本科申請者。無法據此推算課程取錄率或你的個人機率。")}</p>
        <p class="note">${e(us.institution)} · ${officialLink("College Scorecard",F.scorecard(school.id))} · ${us.scoreChecked || F.us.checked}</p>
      </div>`;
    }
    function costs(school) {
      const history=F.timeline(school.id);
      const record=history && [history.in,history.out,history.roomBoard].some(v=>v!=null) ? history : null;
      const cost=record && [ [L("In-state tuition & fees","州内学杂费","州內學雜費"),record.in],
        [L("Out-of-state tuition & fees","州外学杂费","州外學雜費"),record.out],
        [L("On-campus room & board","校内食宿","校內食宿"),record.roomBoard] ];
      return `${record ? `<h3>${L("Historical annual amounts","历史年度费用","歷史年度費用")} · 2024–25</h3>
        <dl class="up-facts">${cost.map(([label,amount])=>`<div><dt>${label}</dt><dd>${amount == null ? unknown() : "USD "+number(amount)}</dd></div>`).join("")}</dl>
        <p class="note">${L("Published undergraduate costs. These figures exclude some expenses and may differ for international students. Use the school’s fee calculator for your year.","本科公布的分项费用，未含全部开支，国际生费用可能不同。请查阅当季官网。","本科公布的分項費用，未含全部開支，國際生費用可能不同。請查閱當季官網。")}
          ${officialLink("College Scorecard",F.scorecard(school.id))} · ${record.unit} · ${record.scoreChecked || F.us.checked}</p>` : `<p class="note">${L("Current costs depend on your program and fee status. Confirm them with the university.","请根据具体项目和收费身份核对费用。","請按具體課程及收費身份核對費用。")}</p>`}
        <div class="reference-links">${officialLink("Estimated costs",resources(school.id)?.costsUrl)}${officialLink("Financial aid",school.aidUrl)}
          ${!resources(school.id)?.costsUrl && !school.aidUrl ? officialLink(L("University website","学校官网","學校官網"),ui.site(school)) : ""}</div>
        <h3>${L("Personal estimates","个人估算","個人估算")}${plans.currency(school) ? " · "+plans.currency(school) : ""}</h3>${planner.allSummaries(school)}`;
    }
    // Directory-only records carry a name, place and website. Say what is missing instead of filling it in.
    function gaps(school) {
      if (!school.directoryOnly || catalog.programsFor(school.id).length || F.timeline(school.id)) return "";
      const missing = [L("program list","专业目录","課程目錄"),L("tuition","学费","學費"),L("entry requirements","申请要求","申請要求"),
        ...(!school.type ? [L("public or private","公立或私立","公立或私立")] : []),...(!school.setting ? [L("campus setting","校园环境","校園環境")] : [])];
      return `<div class="up-callout world-gaps"><strong>${L("Not recorded in UniPath yet","UniPath 暂未收录","UniPath 暫未收錄")}</strong>
        <p>${e(missing.join(L(", ","、","、")))}</p>
        <p class="note">${L("Check these on the official site before adding a program to your plan.","加入申请计划前，请先在官网核对这些信息。","加入申請計劃前，請先在官網核對這些資料。")} ${officialLink(L("University website","学校官网","學校官網"),ui.site(school))}</p></div>`;
    }

    function campus(school) {
      const id = school.id;
      const labels = finder.lifeNames();
      return `<h3>${headings().campus}</h3><p class="note">${L("Add a source to record your own research. Conflicting records remain unresolved until you review them.","可用来源链接补充自己的调查结果。若与现有资料冲突，系统会标为待核实。","可用來源連結補充自己的調查結果。若與現有資料衝突，系統會標為待核實。")}</p>
      ${W.lifeKeys.map(k=>{
        const fact=F.fact(state(),id,k);
        const support=fact?.conflict;
        const value=fact?.historical ? L("Historical only","只有历史记录","只有歷史記錄") :
          support?L("Sources differ","来源冲突","來源衝突"):!fact ? unknown() : fact.value==="yes"? L("Yes","是","是") : L("No","否","否");
        return `<div class="up-item up-campus"><div class="up-between"><strong>${labels[k]}</strong><span class="up-status">${value}</span></div>
          ${fact ? `<p>${e(fact.note)}</p><p class="note">${e(fact.cycle || "")} ${officialLink(fact.mine?L("Your source","个人来源","個人來源"):L("Source","查看来源","查看來源"),fact.url)}
          · ${e(fact.date)} ${support ? officialLink(L("Other source","其他来源","其他來源"),support.url) : ""}</p>` : ""}
          <div>${btn("life-record",fact?.mine?t("Edit"):L("Record a check","记录核对结果","記錄核對結果"),{key:k,school:id})}</div>
        </div>`;
      }).join("")}`;
    }
    function editLife(b) {
      const {key,school:id}=b.dataset;
      const mine=state().life[id]?.[key];
      const labels=finder.lifeNames();
      ui.open({type:"life",id,key},labels[key],`<form id="up-life-record" class="up-stack">
        <p>${e(catalog.getSchool(id).name)}</p>
        ${selectField("value",L("Your finding","核对结果","核對結果"),{yes:L("Yes","是","是"),no:L("No","否","否")},mine?.value || "yes")}
        <label class="field"><span>${L("Source URL","来源网址","來源網址")}</span><input name="url" type="url" required pattern="https://.+" maxlength="1000" value="${e(mine?.url)}" placeholder="https://"></label>
        <label class="field"><span>${L("Conditions or evidence","适用条件或依据","適用條件或依據")}</span><textarea rows="3" maxlength="200" name="note" required>${e(mine?.note)}</textarea></label>
        <div class="button-row"><button type="submit" class="button button-dark">${L("Save check","保存核对结果","儲存核對結果")}</button>
          ${mine?btn("remove-check",L("Clear my record","清除我的记录","清除我的記錄")):""}
          ${btn("school-tab",t("Cancel"),{school:id,tab:"campus"})}</div></form>`);
    }
    function saveLife(form) {
      const {key,id} = ui.context;
      if (!W.lifeKeys.includes(key) || !catalog.getSchool(id)) return;
      const data= form && Object.fromEntries(new FormData(form));
      const values=state().life[id] ||= {};
      if (data) {
        const url = W.safeUrl(data.url);
        if (!url || !data.note.trim()) {notify(L("Check your source and note.","请核对来源与备注。","請核對來源及備註。"));return;}
        values[key] = {url,value:data.value,note:data.note,date:ui.todayDate()};
      } else delete values[key];
      ui.save();
      if (ui.page()==="schools") finder.results();
      show(id,"campus");
    }
    function schoolRequirements(id) {
      const rule=F.schoolRule(id);
      if (!rule) return "";
      return `<div class="up-callout up-first-year">
        <strong>${L("University-wide · first year","全校要求 · 本科新生","全校要求 · 本科新生")}</strong>
        <p>${e(rule.note)}</p><p class="note">${officialLink("Official admissions",rule.url)}
        ${rule.otherSource?officialLink(L("Test policy","考试政策","考試政策"),rule.otherSource):""} · ${checked()} ${rule.date}</p>
      </div>`;
    }
    function eligibility(school) {
      const apps=state().applications.filter(a=>a.schoolId===school.id);
      const writing=F.writing(school.id);
      return `<h3>${L("Check your readiness","申请条件与差距","申請條件及差距")}</h3>
        <p class="note">${L("Choose a program and confirm the intake, applicant category and qualification. You can mark evidence, gaps and unknowns in the plan.","选定项目后，请在计划中按入学季、申请人类别和课程体系逐项自查已满足、差距和未知项。","選定課程後，請在計劃中按入學季、申請人類別及課程體系逐項自查已符合、差距和未知項。")}</p>
        ${apps.map(a=>{
          const flags=Object.values(a.gaps);
          return `<div class="up-item"><b>${e(W.appName(a))}</b>
            <p>${L("Met","已满足","已符合")} ${flags.filter(x=>x==="met").length} · ${L("Gaps","差距","差距")} ${flags.filter(x=>x==="gap").length} · ${unknown()} ${Object.keys(planner.requirements()).length-flags.length}</p>
            ${btn("check-application",L("Check requirements","自查要求","自查要求"),{application:a.id},"outline")}</div>`;
        }).join("")}
        ${schoolRequirements(school.id)}
        ${writing?`<div class="up-callout"><p>${e(writing.detail)}</p>${officialLink(L("Check writing prompts","核对文书原题","核對文書原題"),writing.source)}</div>`:""}
        ${stats(school)}
        ${window.UniPathInternationalPaths.get(school.country) || school.country==="US" ? "" : `<div class="up-entry"><b>${L("Checks for international applicants","国际申请者需核对","國際申請者須核對")}</b>
          <ul class="up-checks">${window.UniPathApplicationGuide.international().slice(0,2).flatMap(section=>section.items.slice(0,2)).map(item=>`<li>${e(item)}</li>`).join("")}</ul>
          ${btn("guide-for",L("Open the general guide","查看通用申请指南","查看通用申請指南"),{country:school.country})}</div>`}
        <div class="button-row">${btn("school-tab",headings().courses,{school:school.id,tab:"courses"},"outline")}${officialLink(school.admissionsUrl?"Official admissions":L("University website","学校官网","學校官網"),ui.site(school))}</div>`;
    }
    function courseSource(record,application) {
      if (!record) return `<p class="note">${L("No verified entry table here. Check subjects, grades, language, testing and the deadline on the program site.","暂无核实的要求表。请核对科目、成绩、语言、考试和截止日。","暫無已核實的要求表。請核對科目、成績、語言、考試及截止日。")}</p>`;
      const date=record.deadline;
      const different=application && date && application.official && date.date!==application.official.date;
      const routeMismatch=application?.curriculum && !record.route.toLowerCase().includes(application.curriculum.toLowerCase());
      const yearMismatch=application?.cycle && record.cycle && !application.cycle.includes(record.cycle);
      return `<div class="up-entry">
        <b>${L("Selected entry requirements","部分入学条件","部分入學條件")}</b>
        <p class="note">${record.cycle || L("Check entry year","请核对入学年份","請核對入學年份")} · ${e(record.route)} · ${L("Undergraduate","本科","本科")}</p>
        ${yearMismatch||routeMismatch?`<p class="error">${L("This may be a different intake or route.","该资料可能与所选入学季或课程体系不同。","該資料可能與所選入學季或課程體系不同。")}</p>`:""}
        <p>${e(L(...record.requirement))}</p>
        ${date?`<p>${L("Published deadline","官网截止日","官網截止日")} · ${ui.dateLabel(date.date)} ${date.time} · ${date.timezone}</p>`:""}
        ${different?`<p class="error">${L("The date you recorded differs. Verify the round before changing it.","与你记录的日期不同，请核对轮次后再修改。","與你記錄的日期不同，請核對輪次後再修改。")}</p>`:""}
        <p class="note">${officialLink(L("Course source","项目官网","課程官網"),record.source)} · ${checked()} ${record.checked}</p>
      </div>`;
    }

    function routeInfo(school,title){
      const label=window.UniPathRoutes.routeLabel(school);
      if(!label)return "";
      const detail=window.UniPathRoutes.pathAdvice(school);
      const issuer=title && (Object.hasOwn(school.awards||{},title) ? school.awards[title] : school.route==="local" ? school.name : "");
      return `<div class="provider-details"><span class="up-status provider-route">${e(label)}</span>
        ${issuer?`<p><strong>${L("Degree awarded by","学位颁授方","學位頒授方")}</strong> · ${e(issuer)}</p>`:""}
        ${detail?`<p class="note">${e(detail)}</p>`:""}</div>`;
    }
    function directoryInfo(id,title,showGuide=true) {
      const listing=F.directory(id,title);
      if (!listing) return "";
      const limit = id==="sdsu" ? L("Upper-division transfer list. Check first-year availability separately.","来自高年级转学专业表。新生招生情况请另行核对。","來自高年級轉學專業表。新生招生情況請另行核對。") :
        L("Confirm the degree title, intake and when you can declare the major. The field guide describes the subject generally.","请核对正式学位名称、入学季和选专业时间。学科简介为通用介绍。","請核對正式學位名稱、入學季及選主修時間。學科簡介為通用介紹。");
      return `<div class="up-entry"><p>${officialLink(L("University listing","学校目录","學校目錄"),listing.url)} · ${e(listing.scope || catalog.getSchool(id).shortName)} · ${listing.checked}</p>
        <p class="note">${limit}</p>${showGuide ? btn("topic-detail",L("See this subject guide","查看学科指南","檢視學科指南"),{topic:listing.id}):""}</div>`;
    }
    function program(example) {
      const note=F.course(example.schoolId,example.title);
      return `<div class="program-example">
        <a class="text-link" href="${e(example.url)}" target="_blank" rel="noopener noreferrer" lang="en">${e(example.title)}</a>
        <p>${e(example.detail)}</p>${routeInfo(catalog.getSchool(example.schoolId),example.title)}${status(example.url)}
        <details class="up-fold"><summary>${L("Entry details & source","要求与来源","要求及來源")}</summary>${schoolRequirements(example.schoolId)}${directoryInfo(example.schoolId,example.title)}${courseSource(note)}</details>
      </div>`;
    }
    function programs(school,query="") {
      const examples=catalog.programsFor(school.id,"",query);
      const past=F.history(school.id,"",query);
      const info=F.timeline(school.id);
      const pastTop=finder.topicLinks(school.id).find(x=>x.record)?.record?.code || F.history(school.id,ui.filters.major,ui.filters.programQuery)[0]?.code;
      past.sort((a,b)=>Number(b.code===pastTop)-Number(a.code===pastTop));
      return `<p class="note">${examples.length} ${L("selected examples","条项目示例","項課程示例")} · ${L("Confirm availability, allowed combinations and the actual application name on the official site.","请上官网确认当季招生、志愿组合限制和实际报名名称。","請到官網確認當季招生、志願組合限制及實際報名名稱。")}</p>
        ${ui.schoolPrograms({...school,examples})}
        ${!examples.length?`<p class="up-callout">${L("No matching example in this sample. Check the university directory and add the program by its official name.","当前样本未覆盖。请查学校目录，再按官网名称手动添加项目。","目前樣本未涵蓋。請查院校目錄，再按官網名稱手動新增課程。")}</p>`:""}
        ${past.length?`<details class="up-fold" ${!examples.length?"open":""}><summary>${L("Historical bachelor’s fields","历史学士学位领域","歷史學士學位領域")} · ${past.length}</summary>
          <p class="note">${L("IPEDS 2023–24 first-major completions. These are field labels. Current degree titles and availability need verification.","IPEDS 2023–24 学年第一主修授位记录。以下是学科分类，当前学位名称与招生情况需另查。","IPEDS 2023–24 學年第一主修授位記錄。以下為學科分類，目前學位名稱及招生情況需另查。")}</p>
          ${officialLink("IPEDS · "+info.unit,F.nav(school.id,"#programs"))}
          <ul class="up-history">${past.map(v=>`<li><span>${e(v.label)}</span><small>CIP ${v.code}</small></li>`).join("")}</ul>
        </details>`:""}
        <div class="button-row">${examples.length ? "" : officialLink(window.UniPathDirectories?.schools[school.id] ? L("University listing","学校目录","學校目錄") : "Full program directory",resources(school.id)?.programsUrl)}
        ${officialLink(L("University website","学校官网","學校官網"),school.website || info?.website)}
        ${btn("edit-school-plan",L("Enter a program","手动添加项目","手動新增課程"),{school:school.id},"outline")}</div>`;
    }

    function assessment(school,match,short=false) {
      const {criteria=[]}=match || {};
      const confirmed=criteria.filter(c=>c.status==="matched");
      const issue=criteria.find(c=>c.required && c.status==="different") ||
        criteria.find(c=>c.required && c.status!=="matched") || criteria.find(c=>c.status!=="matched");
      const example=finder.preferred(school.id);
      const area=confirmed.map(c=>c.label).join(" · ");
      const title = issue?.required && issue.status==="different" ? L("Reconsider this option","建议重新考虑","建議重新考慮") :
        issue?.required ? L("Keep for verification","建议暂留，先核实","建議暫留，先核實") :
        confirmed.length ? L("Worth a closer look","值得进一步了解","值得進一步了解") : L("Choose a priority first","先确定最重要的条件","先確定最重要的條件");
      const reason=area || example?.title || L("No confirmed preference yet","暂无确认匹配的偏好","暫無確認符合的偏好");
      const concern=issue ? finder.labelOf(issue.key)+" · "+(issue.status==="different"?t("Different"):unknown()) :
        L("Exact program and total cost still need a final check.","仍需核对具体项目与全年费用。","仍需核對具體課程及全年費用。");
      const tab=W.lifeKeys.includes(issue?.key) ? "campus" : issue?.key==="budget" ? "costs" : "courses";
      return `<div class="up-callout up-assessment"><strong>${title}</strong>
        <p>${L("Evidence","依据","依據")} · ${e(reason)}</p><p>${L("Consider","顾虑","顧慮")} · ${e(concern)}</p>
        ${short ? "" : btn("school-tab",L("Check next","下一步核对","下一步核對")+" · "+headings()[tab],{tab,school:school.id},"outline")}</div>`;
    }
    function fit(school,match) {
      const statuses={matched:t("Matches"),different:t("Different"),unknown:unknown(),listed:L("Related field only","仅相关领域","僅相關領域")};
      return `<h3>${L("Should I keep this school?","这所学校值得留吗？","這所學校值得保留嗎？")}</h3>
        ${assessment(school,match)}
        <dl class="up-facts">${match.criteria.map(item=>`<div><dt>${e(finder.labelOf(item.key))}${item.required?" · "+L("Required","必须","必須"):""}
        ${item.label!==finder.labelOf(item.key) ? `<small>${e(item.label)}</small>` : ""}</dt><dd>${statuses[item.status]}
        ${officialLink(L("Source","来源","來源"),item.fact?.url)}</dd></div>`).join("")}</dl>
        <p class="note">${L("Based on current search conditions and your plans. Fit does not tell you how likely admission is.","依据当前搜索条件与个人计划。适配度不能用于预测录取。","依據目前搜尋條件及個人計劃。適配度不能用作預測取錄。")}</p>${ui.coach("school")}`;
    }
    function about(school,match) {
      const id=school.id;
      const research=resources(id);
      const names=ui.majorNames();
      const profile=F.timeline(id);
      const programs=catalog.programsFor(id);
      const example=finder.preferred(id);
      const topics=finder.topicLinks(id);
      return `${school.personal?`<div class="up-between"><span class="up-status">${L("Personal entry · verify independently","个人补充 · 请自行核实","個人補充 · 請自行核實")}</span>${btn("personal-school",L("Edit entry","修改院校","修改院校"),{school:id},"outline")}</div>`:""}
        ${research?.note || school.description ? `<p class="dialog-copy">${e(research?.note || school.description)}</p>` : ""}
        ${research?.note ? officialLink("Source for this note",research.noteUrl) : school.worldDirectory ? officialLink(L("Directory source","名录来源","名錄來源"),school.noteUrl) : ""}
        ${gaps(school)}
        ${school.majorIds.length ? `<div class="chips">${school.majorIds.map(k=>`<span class="chip">${e(names[k])}</span>`).join("")}</div>` : ""}
        ${school.application?`<p class="note">${t("Application platform")} · ${e(school.application)}</p>`:""}
        ${topics.length ? `<p class="up-match">${e(topics.map(x=>window.UniPathMajors.label(x.subject)+" · "+(x.example?.title || L("Historical field","历史学科","歷史學科")+" "+x.record.label)).join(" / "))}</p>`:""}
        ${assessment(school,match)}
        <section class="school-programs"><div class="up-between"><h3>${programs.length ? t("Program examples")+" · "+programs.length : headings().courses}</h3>
          ${btn("school-tab",L("View all →","查看全部 →","查看全部 →"),{tab:"courses",school:id})}</div>
          ${example ? `${program(example)}${btn("edit-school-plan",t("Choose this program"),{school:id,program:example.title},"outline")}` :
            `<p class="note">${L("Confirm a current program title and intake at the university before adding it.","先在官网确认项目名称和入学年份，再加入计划。","先在官網確認課程名稱及入學年份，再加入計劃。")}</p>
            <div class="reference-links">${officialLink(research?.programsUrl || school.programsUrl ? L("Find a program","查找专业","查找課程") : L("University website","学校官网","學校官網"),research?.programsUrl || school.programsUrl || school.website || school.admissionsUrl)}
              ${btn("edit-school-plan",L("Enter a program","填写项目名称","填寫課程名稱"),{school:id},"outline")}</div>`}
          ${profile ? `<p class="note">${profile.fields.length} ${L("historical fields","个历史授位领域","個歷史授位領域")} · IPEDS 2023–24</p>`:""}
        </section>
        ${state().applications.some(a=>a.schoolId===id)?planner.allSummaries(school):""}
        <section class="school-research"><h3>${t("Research this school")}</h3>
          <div class="reference-links">${officialLink("Official admissions",school.admissionsUrl)}${ui.schoolLinks(research)}${officialLink("Financial aid",school.aidUrl)}
            ${officialLink(L("University website","学校官网","學校官網"),school.website===school.admissionsUrl ? "" : school.website || profile?.website)}
            ${officialLink("IPEDS",F.nav(id))}</div>${status(school.admissionsUrl || school.website)}
        </section>`;
    }
    function show(id,tab="summary") {
      const school=catalog.getSchool(id);
      if (!school) return;
      const match=finder.match(id);
      const views={
        summary:()=>about(school,match),
        courses:()=>`<label class="field"><span>${t("Program or requirement")}</span><input type="search" id="program-find" placeholder="${e(t("IB, architecture, portfolio"))}"></label>
          <div id="up-programs">${programs(school)}</div>`,
        entry:()=>eligibility(school),
        costs:()=>costs(school),
        campus:()=>campus(school),
        fit:()=>fit(school,match),
      };
      if (!Object.hasOwn(views,tab)) tab="summary";
      const app=W.forSchool(state(),id);
      ui.open({type:"school",id,tab},school.name,`
        ${school.englishName && school.englishName!==school.name ? `<p class="note" lang="en">${e(school.englishName)}</p>`:""}
        <p class="dialog-copy">${e(ui.location(school))}</p>
        <div class="button-row">${ui.saveButton(id,state().saved.includes(id))}
          ${app ? btn("open-application",t("Open checklist"),{application:app.id},"dark") :
            btn("edit-school-plan",L("Add to plan","加入计划","加入計劃"),{school:id},"dark")}</div>
        ${routeInfo(school)}
        <div class="up-detail-tabs">${Object.entries(headings()).map(([key,title])=>
          `<button class="up-choice" type="button" data-action="school-tab" data-school="${id}" data-tab="${key}" aria-pressed="${tab===key}">${title}</button>`).join("")}</div>
        <div class="up-detail-body">${views[tab]()}</div>`);
      if (tab!=="summary") dialog.querySelector(`[data-tab="${tab}"]`)?.focus({preventScroll:true});
    }
    function input(field) {
      if (field.id!=="program-find" || ui.context?.type!=="school") return false;
      dialog.querySelector("#up-programs").innerHTML=programs(catalog.getSchool(ui.context.id),field.value);
      return true;
    }
    const actions = {
      "school-tab":b=>show(b.dataset.school,b.dataset.tab),
      "check-application":b=>planner.openApplication(b.dataset.application,null,"gaps"),
      "life-record":editLife, "remove-check":()=>saveLife(null),
    };
    return {show,routeInfo,actions,input,forms:{"up-life-record":saveLife},program,assessment,
      source:app=>schoolRequirements(app.schoolId)+directoryInfo(app.schoolId,app.program,false)+courseSource(F.course(app.schoolId,app.program),app)};
  }
  window.UniPathDetails = {create};
})();
