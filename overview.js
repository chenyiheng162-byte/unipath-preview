// Student overview. Uses the existing `ui` interface from app.js and the planner
// returned by UniPathPlanner.create (label, agenda, due, status, nextAction, deadlineRow).
// No new app.js calls are required.
(() => {
  "use strict";
  const W=window.UniPathWorkspace;
  const {t,localize:L,percent,number}=window.UniPathI18n;
  const icon=window.UniPathIcons.draw;
  const viewSetting="unipath-hide-scores";
  const text=v=>typeof v==="string"?v.trim():"";
  const ratioOf=(done,total)=>total===done && total?100:Math.min(99,Math.round(done*100/Math.max(1,total)));
  const shownApplications=4, shownDates=4;
  let hidden=false, expanded=false;
  try{hidden=localStorage.getItem(viewSetting)==="1";}catch{}
  function summarize(s){
    const applications=s.applications.filter(a=>!a.archived);
    const submitted=applications.filter(a=>W.isSubmitted(s,a.id));
    const general=s.tasks.some(x=>x.scope===W.general)||Object.keys(s.completed).some(k=>k.startsWith("general:") && s.completed[k]);
    const groups=applications.map(app=>({app,summary:W.progress(s,app.id)}));
    if(!applications.length || general)groups.push({app:null,summary:W.progress(s,W.general)});
    const total=groups.reduce((count,g)=>count+g.summary.total,0);
    const done=groups.reduce((count,g)=>count+g.summary.done,0);
    const essays=s.essays.filter(v=>v.title||v.prompt||v.draft||v.links.length||Object.values(v.outline).some(Boolean));
    // Preparation still in progress. Submitted applications are reported on their own
    // rather than counting their unticked steps against the student.
    const preparing=groups.filter(g=>!g.app || !W.isSubmitted(s,g.app.id));
    const prepDone=preparing.reduce((count,g)=>count+g.summary.done,0);
    const prepTotal=preparing.reduce((count,g)=>count+g.summary.total,0);
    return {groups,applications,submitted,essays,total,done,ratio:ratioOf(done,total),
      preparing,prep:{done:prepDone,total:prepTotal,ratio:ratioOf(prepDone,prepTotal)}};
  }
  function create(ui,planner) {
    const {btn,e,link}=ui;
    function title(glyph,label,tools="",id=""){
      return `<div class="dash-heading"><h2${id?` id="${id}"`:""}>${icon(glyph,21)}${e(label)}</h2>${tools}</div>`;
    }
    function action(name,glyph,label){
      return `<button type="button" class="dash-tool" data-action="${name}" title="${e(label)}" aria-label="${e(label)}">${icon(glyph,18)}</button>`;
    }
    function metric(value,label,action,attrs=""){
      return `<button class="dash-stat" type="button" data-action="${action}" ${attrs}>
        <b>${number(value)}</b><span>${e(label)}</span></button>`;
    }
    // One row per checklist: preparing ones with the nearest date first, then
    // undated ones, then submitted. A click opens that checklist at its next step.
    function applicationRows(s,summary,dates){
      const items=summary.groups.map(({app,summary:p})=>{
        const id=app?.id||W.general;
        const sent=!!app && W.isSubmitted(s,app.id);
        const next=sent?null:dates.find(d=>d.scope===id);
        const open=p.tasks.find(task=>!s.completed[task.key]);
        return {app,p,id,sent,next,task:next?.key || open?.key || (app?app.id+":submit":"")};
      });
      const rank=x=>x.sent?2:x.next?0:1;
      items.sort((a,b)=>rank(a)-rank(b) || (a.next && b.next ? a.next.date.localeCompare(b.next.date) : 0));
      const rows=(expanded?items:items.slice(0,shownApplications)).map(({app,p,id,sent,next,task})=>{
        const due=next && planner.due(next);
        return `<button type="button" class="dash-application${sent?" is-sent":""}" data-action="open-application" data-application="${id}"${task?` data-task="${e(task)}"`:""}>
          <span class="dash-app-text"><strong>${e(planner.label(app))}</strong>
            <small class="dash-app-meta">${app?`<span>${planner.status(app)}</span>`:""}${next?`<span class="dash-app-due${due.overdue?" error":""}">${e(next.title)} · ${e(due.label)}</span>`:""}</small></span>
          ${sent?`<span class="dash-app-done">${icon("check",15)}${L("Submitted","已递交","已遞交")}</span>`:
            `<span class="dash-app-count"><progress value="${p.done}" max="${p.total}" aria-hidden="true"></progress><b>${number(p.done)}/${number(p.total)}</b></span>`}
        </button>`;
      }).join("");
      const more=items.length>shownApplications?`<button type="button" class="dash-more" data-action="overview-more" aria-expanded="${expanded}">${expanded?
        L("Show fewer","收起","收起"):L("Show all","显示全部","顯示全部")+" · "+number(items.length)}</button>`:"";
      return `<div class="dash-items dash-apps">${rows}</div>${more}`;
    }
    function progress(s,summary,dates){
      const {applications,submitted,essays,prep}=summary;
      const finished=essays.filter(v=>v.done).length;
      const allSent=applications.length>0 && !prep.total;
      const ratio=allSent?100:prep.ratio;
      const name=allSent?L("All applications submitted","申请已全部递交","申請已全部遞交"):
        applications.length?L("Preparation tasks","准备事项","準備事項"):t("General checklist");
      const preparing=applications.length-submitted.length;
      const sublabel=!applications.length?L("Start with the general checklist","从通用清单开始","從通用清單開始"):
        [preparing?L(number(preparing)+" in preparation","准备中 "+number(preparing)+" 份","準備中 "+number(preparing)+" 份"):"",
          submitted.length?L(number(submitted.length)+" submitted","已递交 "+number(submitted.length)+" 份","已遞交 "+number(submitted.length)+" 份"):""]
          .filter(Boolean).join(" · ")+L(". Submission is confirmed separately.","。递交需另行确认。","。遞交須另行確認。");
      const ring=allSent?`role="img" aria-label="${e(name)}"`:
        `role="progressbar" aria-label="${e(name)}" aria-valuemin="0" aria-valuenow="${prep.done}" aria-valuemax="${prep.total}" aria-valuetext="${e(number(prep.done)+" / "+number(prep.total))}"`;
      return `<section class="card dash-panel dash-progress" aria-labelledby="overview-progress-title">
        ${title("chart-no-axes-combined",t("Application progress"),btn("overview-plan",t("Open checklist")),"overview-progress-title")}
        <div class="dash-prep">
          <div class="dash-ring" ${ring}>
            <svg viewBox="0 0 112 112" aria-hidden="true">
              <circle cx="56" cy="56" r="48" fill="none" stroke="#e1eeea" stroke-width="10"/>
              ${ratio?`<circle cx="56" cy="56" r="48" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" transform="rotate(-90 56 56)" pathLength="100" stroke-dasharray="${ratio} 100"/>`:""}
            </svg>
            <b>${allSent?icon("check",30):percent(ratio/100)}</b>
          </div>
          <div class="dash-prep-text"><h3 id="overview-progress">${e(name)}${allSent?"":` <span>${number(prep.done)} / ${number(prep.total)}</span>`}</h3>
          <p>${e(sublabel)}</p>
          ${!applications.length ? link(L("Add your first application","添加第一份申请","新增第一份申請"),"#schools"):""}
          </div>
        </div>
        <div class="dash-stats">
          ${metric(s.saved.length,t("Your shortlist"),"overview-saved")}
          ${metric(applications.length,L("Applications","申请项目","申請項目"),"overview-plan")}
          ${metric(finished,L("Essays done","完成文书","完成文書"),"overview-essay")}
          ${metric(submitted.length,L("Submitted","已递交","已遞交"),"overview-submitted")}
        </div>
        ${applications.length?applicationRows(s,summary,dates):""}
      </section>`;
    }
    function academic(p,activeCount){
      const marks=[
        [L("Grades / GPA","校内成绩 / GPA","校內成績 / GPA"),p.gpa],
        ["SAT",p.satScore],["ACT",p.actScore],
        [L("Language tests","语言考试","語言考試"),p.englishTest],
        [L("Other exams","其他考试","其他考試"),p.otherTests],
      ].filter(([,v])=>text(v));
      const courses=Array.isArray(p.subjectGrades)?p.subjectGrades.filter(v=>text(v?.subject) && text(v?.score)):[];
      const study=[p.year && ui.years[p.year] && t(ui.years[p.year]),text(p.curriculum),text(p.currentSchool)].filter(Boolean);
      const filled=marks.length||courses.length;
      const available=Math.min(7,4+activeCount);
      const lines=marks.length+courses.length;
      const highlights=[
        [L("Award","获奖","獲獎"),text(p.achievements)],
        [L("Certificate","证书","證書"),text(p.certifications)],
        [L("Activity","活动","活動"),text(p.activities)]
      ].filter(([,value])=>value).slice(0,Math.min(2,Math.max(0,available-lines)));
      const hideLabel=hidden?L("Reveal grades","显示成绩","顯示成績"):L("Hide grades","隐藏成绩","隱藏成績");
      const edit=L("Edit grades","编辑成绩","編輯成績");
      const tools=`<div class="dash-tools">${filled?action("toggle-grades",hidden?"eye-off":"eye",hideLabel):""}${action("profile-academics","pencil",edit)}</div>`;
      const row=(a,b,term="")=>`<div class="dash-mark"><dt>${e(a)}${term?`<small>${e(term)}</small>`:""}</dt><dd>${e(b)}</dd></div>`;
      return `<section class="card dash-panel dash-academic" id="overview-academics">
        ${title("graduation-cap",L("My academics","我的成绩","我的成績"),tools)}
        ${hidden && filled?`<div class="dash-cover">${icon("eye-off",30)}
          <h3>${L("Grades hidden","成绩已隐藏","成績已隱藏")}</h3>${btn("toggle-grades",hideLabel,{},"outline")}</div>`:`
          ${study.length?`<p class="dash-school">${e(study.join(" · "))}</p>`:""}
          ${filled?`<dl class="dash-marks ${lines<=2?"dash-sparse":""}">
            ${marks.map(([a,b])=>row(a,b)).join("")}
            ${courses.slice(0,Math.max(1,available-marks.length)).map(c=>row(c.subject,c.score,text(c.term))).join("")}
          </dl>
          ${highlights.length?`<dl class="dash-highlights">${highlights.map(([label,value])=>row(label,value.split("\n")[0])).join("")}</dl>`:""}
          ${!courses.length && lines+highlights.length<3?`<button class="dash-add-subject" type="button" data-action="profile-subject">${icon("plus",18)}
            ${L("Add subject grades by term","按学期添加各科成绩","按學期新增各科成績")}</button>`:""}
          <div class="dash-edit">${btn("profile-academics",L("All grades & tests","全部成绩与考试","全部成績與考試")+" · "+(marks.length+courses.length))}
            ${btn("profile-import",L("Import records","导入资料","匯入資料"))}</div>`:`
          <div class="dash-cover">
            <span class="dash-cover-icon">${icon("file-up",23)}</span>
            <h3>${L("Add a transcript or test score","添加成绩单或考试成绩","新增成績單或考試成績")}</h3>
            <p>${ui.canConnect?L("Choose several files. Review what Qwen finds before saving.","可同时选择多份资料，确认 Qwen 整理的结果后再保存。","可同時選取多份資料，確認 Qwen 整理的結果後再儲存。"):L("Only confirmed grades appear here.","这里只显示你确认过的成绩。","這裏只顯示你確認過的成績。")}</p>
            <div class="button-row">${btn("profile-import",L("Import files","导入资料","匯入資料"),{},"outline")}
              ${btn("profile-academics",L("Enter manually","手动填写","手動填寫"))}</div>
          </div>`}
        `}
      </section>`;
    }
    // Counts of open dated items, shown under the next step. It jumps to the
    // deadline list, which sits further down on narrow screens.
    function agenda(dates){
      if(!dates.length)return "";
      const {overdue,today,week}=planner.agenda(dates);
      const parts=[
        overdue && `<span class="dash-agenda-late">${icon("alert-circle",15)}${L(number(overdue)+" overdue",number(overdue)+" 项已逾期",number(overdue)+" 項已逾期")}</span>`,
        today && `<span>${L(number(today)+" due today","今天截止 "+number(today)+" 项","今天截止 "+number(today)+" 項")}</span>`,
        week && `<span>${L(number(week)+" in the next 7 days","7 天内 "+number(week)+" 项","7 天內 "+number(week)+" 項")}</span>`,
      ].filter(Boolean);
      if(!parts.length)return "";
      return `<button type="button" class="dash-agenda" data-action="overview-dates">${parts.join("")}${icon("chevron-right",15)}</button>`;
    }
    function recommendedPanel(){
      const picks=ui.recommendedSchools ? ui.recommendedSchools(3) : [];
      if(!picks.length)return "";
      return `<section class="card dash-panel dash-recommended" aria-labelledby="overview-recommended-title">
        ${title("compass",L("Recommended for your profile","按你的档案推荐","按你的檔案推薦"),link("Find schools","#schools"),"overview-recommended-title")}
        <div class="dash-items">${picks.map(({school,chance})=>`<button type="button" class="dash-school-row" data-action="school-detail" data-school="${school.id}">
          ${icon("university",18)}<span><b>${e(school.name)}</b><small>${e(ui.location(school))}${chance&&chance.tier!=="unknown"?" · "+e(chance.label):""}</small></span>${icon("chevron-right",16)}
        </button>`).join("")}</div>
      </section>`;
    }
    function dashboard(){
      const s=ui.state, p=s.profile, summary=summarize(s);
      const next=planner.nextAction();
      const dates=W.dates(s);
      const who=text(p.displayName);
      const places=(p.destinations||[]).slice(0,3).map(code=>window.Admissions.countryOptions[code]).filter(Boolean);
      const goal=[text(p.entryYear),text(p.entrySeason)?ui.seasons()[p.entrySeason]:"",p.major?ui.majorNames()[p.major]:"",
        places.join(" / ")+((p.destinations||[]).length>3?" +"+((p.destinations||[]).length-3):"")].filter(Boolean).join(" · ");
      const subtitle=goal||new Intl.DateTimeFormat(window.UniPathI18n.locale,{weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date());
      const heading=who?L("Hello, ","你好，","你好，")+who:L("Your applications","我的申请","我的申請");
      const first=s.saved.length || summary.applications.length;
      const fallback=p.major || p.targetSubjects?.length || s.savedMajors.length?
        {title:L("Build your shortlist","建立选校清单","建立選校清單"),why:L("Compare entry requirements, courses and costs.","从感兴趣的专业出发，比较课程、要求和费用。","從感興趣的專業出發，比較課程、要求和費用。"),action:link("Find schools","#schools","accent")}:
        {title:L("Find a subject you enjoy","找一个你想深入了解的专业","找一個你想深入了解的專業"),why:L("Try a short interest quiz to narrow down your options.","做个简短的兴趣测评，找到值得探索的方向。","做個簡短的興趣測評，找出值得探索的方向。"),action:btn("quiz",L("Take the quiz","开始测评","開始測評"),{},"accent")};
      const focus=next||fallback;
      return `<div class="dash">
        <div class="dash-welcome">
          <div><h1>${e(heading)}</h1><p>${e(subtitle)}</p></div>
          <button type="button" class="button button-outline" data-action="student-profile">${icon("user-round",18)}
              ${p.setupVersion?L("Edit profile","编辑档案","編輯檔案"):L("Set up profile","完善档案","完善檔案")}</button>
        </div>
        ${ui.backupDue()?`<section class="dash-backup" aria-labelledby="backup-reminder">${icon("shield-check",21)}
          <div><h2 id="backup-reminder">${L("Your work is saved only in this browser","你的内容只保存在这个浏览器里","你的內容只儲存在這個瀏覽器")}</h2>
          <p>${ui.lastBackup()?L("Last backup: ","上次备份：","上次備份：")+e(ui.dateLabel(ui.lastBackup()))+L(". ","。","。"):""}${L("Download a backup before clearing browser data or switching devices. Keep the file private.","清理浏览器数据或换设备前，请先下载备份，并妥善保管文件。","清除瀏覽器資料或更換裝置前，請先下載備份，並妥善保管檔案。")}</p></div>
          <div class="button-row">${btn("backup-now",L("Download backup","下载备份","下載備份"),{},"outline")}${btn("backup-later",L("Remind me later","稍后提醒","稍後提醒"))}</div>
        </section>`:""}
        <section class="hero dash-focus" aria-labelledby="overview-focus">
          <div class="hero-photo" aria-hidden="true"></div>
          <div class="dash-focus-body">
            <span>${icon("target",17)}${t("Up next")}</span>
            <h2 id="overview-focus">${e(focus.title)}</h2>
            ${focus.why?`<p>${e(focus.why)}</p>`:""}
            ${agenda(dates)}
          </div>
          <div class="dash-focus-action">${focus.action}</div>
        </section>
        ${s.saved.length < 2 ? recommendedPanel() : ""}
        <div class="dash-main">${progress(s,summary,dates)}${academic(p,summary.applications.length)}</div>
        ${s.saved.length >= 2 ? recommendedPanel() : ""}
        ${dates.length || first ? `<div class="dash-main dash-lower">
          <section class="card dash-panel dash-deadlines" id="overview-deadlines" aria-labelledby="overview-deadlines-title">
            ${title("calendar-days",t("Deadlines"),btn("open-calendar",L("Calendar","查看日历","查看日曆")),"overview-deadlines-title")}
            ${dates.length?`<ul class="deadline-list">${dates.slice(0,shownDates).map(planner.deadlineRow).join("")}</ul>
              ${dates.length>shownDates?btn("open-calendar",L("All dates","全部日期","全部日期")+" · "+number(dates.length),{},"quiet"):""}`:
              `<p class="dash-empty">${L("No outstanding deadlines. Set a personal target in your plan.","暂无待办截止日，可在申请计划中设置目标日期。","暫無待辦截止日，可在申請計劃中設定目標日期。")}</p>`}
          </section>
          <section class="card dash-panel dash-shortlist">
            ${title("bookmark",t("Your shortlist"),s.saved.length>=2?link("Compare schools","#compare"):link("Find schools","#schools"))}
            ${s.saved.length?`<div class="dash-items">${s.saved.slice(0,4).map(id=>{
              const school=window.Admissions.getSchool(id);
              return `<button type="button" class="dash-school-row" data-action="school-detail" data-school="${id}">${icon("university",18)}<span><b>${e(school.name)}</b><small>${e(ui.location(school))}</small></span>${icon("chevron-right",16)}</button>`;
            }).join("")}</div>${s.saved.length>4?btn("overview-saved",L("View all","查看全部","檢視全部")+" · "+s.saved.length):""}`:
            `<p class="dash-empty">${L("Save universities in Find schools to compare them here.","收藏学校后，可以在这里比较它们。","收藏院校後，可以在這裏比較它們。")}</p>`}
          </section>
        </div>`:""}
        ${!summary.applications.length?ui.startingProjects():""}
      </div>`;
    }
    function openList(submitted=false){
      const s=ui.state;
      const candidates=s.applications.filter(a=>!a.archived && W.isSubmitted(s,a.id)===submitted);
      const current=candidates.find(a=>a.id===s.activeApplication)||candidates[0];
      planner.openApplication(current?.id || s.applications.find(a=>!a.archived)?.id || W.general);
    }
    return {dashboard,actions:{
      "overview-plan":()=>openList(),
      "overview-submitted":()=>openList(true),
      "overview-essay":()=>ui.go("essay"),
      "overview-saved":()=>ui.savedSchools(),
      "overview-more":()=>{
        expanded=!expanded;ui.render();
        ui.main.querySelector('[data-action="overview-more"]')?.focus({preventScroll:true});
      },
      "overview-dates":()=>{
        const panel=ui.main.querySelector("#overview-deadlines");
        if(!panel)return;
        panel.scrollIntoView({block:"start"});
        panel.querySelector(".deadline-detail")?.focus({preventScroll:true});
      },
      "backup-later":()=>{
        ui.snoozeBackup();ui.render();
        ui.main.querySelector(".dash-welcome .button")?.focus({preventScroll:true});
      },
      "toggle-grades":()=>{
        hidden=!hidden;
        try{localStorage.setItem(viewSetting,hidden?"1":"0");}catch{}
        ui.render();
        ui.main.querySelector('[data-action="toggle-grades"]')?.focus({preventScroll:true});
      },
    }};
  }
  window.UniPathOverview={summarize,create};
})();
