// Application plan and application-specific progress.
(() => {
  "use strict";
  const W = window.UniPathWorkspace;
  const { t, localize:L, percent } = window.UniPathI18n;
  const catalog = window.Admissions;
  const plans = window.UniPathSchoolPlans;

  // Fold at UTF-8 boundaries so calendar apps can read names in any script.
  function calendarFile(state, reminders, now = new Date()) {
    const encode = value => value.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/[,;]/g,"\\$&");
    const fold = value => {
      let row = "", bytes = 0;
      const encoder = new TextEncoder();
      for (const ch of value) {
        const n = encoder.encode(ch).length;
        if (bytes + n > 75) { row += "\r\n "; bytes = 1; }
        row += ch;
        bytes += n;
      }
      return row;
    };
    const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//UniPath//Application plan//EN","CALSCALE:GREGORIAN"];
    const stamp = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    for (const task of W.dates(state)) {
      const name = W.appName(W.byId(state,task.scope));
      const day = new Date(task.date+"T00:00:00Z");
      day.setUTCDate(day.getUTCDate()+1);
      lines.push("BEGIN:VEVENT","UID:"+task.id.replace(/:/g,"-")+"@unipath.local","DTSTAMP:"+stamp,
        "DTSTART;VALUE=DATE:"+task.date.replace(/-/g,""), "DTEND;VALUE=DATE:"+day.toISOString().slice(0,10).replace(/-/g,""),
        "SUMMARY:"+encode(name+" · "+task.title), "CLASS:PRIVATE","TRANSP:TRANSPARENT");
      if (task.official) lines.push("DESCRIPTION:"+encode(task.official.timezone+" · "+task.official.source));
      if (reminders) lines.push("BEGIN:VALARM","TRIGGER:-P1D","ACTION:DISPLAY","DESCRIPTION:"+encode(task.title),"END:VALARM");
      lines.push("END:VEVENT");
    }
    return [...lines,"END:VCALENDAR",""].map(fold).join("\r\n");
  }

  function create(ui) {
    const { e, btn, link, officialLink, selectField, dateLabel, todayDate, deadline, notify, dialog, main } = ui;
    const get = () => ui.state;
    const current = () => W.byId(get());
    const name = id => W.appName(W.byId(get(),id));
    // School and program usually identify an application. Term and round are
    // added only when another application would otherwise share the same label.
    const sameCourse = (a,b) => a.schoolId === b.schoolId && W.clean(a.program) === W.clean(b.program);
    const label = id => {
      const app = typeof id === "string" ? W.byId(get(),id) : id;
      if (!app) return t("General checklist");
      return W.appName(app, !get().applications.some(other => other !== app && sameCourse(other,app)));
    };
    const activityNames = () => ({
      transcript:L("Transcript","成绩单","成績單"), recommendation:L("Recommendation","推荐信","推薦信"),
      tests:L("Test report","考试报告","考試報告"), certificate:L("Certificate","证书","證書"),
      portfolio:L("Portfolio","作品集","作品集"), translation:L("Certified translation","认证翻译","認證翻譯"),
    });
    const requirements = () => ({
      entry:L("Entry qualification & grades","入学资格与成绩","入學資格與成績"),
      subjects:L("Required subjects","先修科目","先修科目"),
      language:L("Language evidence","语言要求","語言要求"),
      work:L("Portfolio, interview or tests","作品集、面试或考试","作品集、面試或考試"),
      writing:L("Essays & supplements","文书与补充材料","文書與補充材料"),
      funding:L("Fees & funding","费用与资金","費用與資金"),
    });
    let activityMajor, month, selectedDay, alarm = true, syncHandle, latestFile, writingFile = false;
    const dayOf = date => date.toISOString().slice(0,10);
    const dateInZone = timezone => {
      const parts = new Intl.DateTimeFormat("en-US",{timeZone:timezone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
      return ["year","month","day"].map(k => parts.find(v => v.type === k).value).join("-");
    };
    // School deadlines are compared with the date in the school's own time zone.
    const refDay = task => task.official ? dateInZone(task.official.timezone) : todayDate();
    const urgency = task => {
      const today = refDay(task);
      return {...deadline(task.date,today), today:task.date === today};
    };
    function agenda(list = W.dates(get())) {
      const soon = dayOf(new Date(Date.parse(todayDate())+7*86400000));
      const count = {overdue:0, today:0, week:0};
      for (const task of list) {
        const due = urgency(task);
        if (due.overdue) count.overdue++;
        else if (due.today) count.today++;
        else if (task.date <= soon) count.week++;
      }
      return count;
    }
    // Directory-only schools may list just a website.
    const admissionsLink = school => school?.admissionsUrl ? officialLink("Official admissions",school.admissionsUrl) :
      officialLink(L("University website","学校官网","學校官網"),school?.website);
    function status(app) {
      if (app?.archived) return L("Archived","已归档","已歸檔");
      if (app && W.isSubmitted(get(),app.id)) return L("Submitted · follow up","已提交 · 待跟进","已提交 · 待跟進");
      const p = app && W.progress(get(),app.id);
      if (p && p.done === p.total) return L("Ready to submit","准备完成，待提交","準備完成，待提交");
      return L("In preparation","准备中","準備中");
    }
    function applicationOptions() {
      return Object.fromEntries(get().applications.map(a => [a.id,W.appName(a)]));
    }
    function optionsForDates(app,course) {
      const value = app?.official;
      return `<details class="up-fold" ${value || course?.deadline ? "open" : ""}><summary>${L("School deadline & source","校方截止日与来源","校方截止日與來源")}</summary>
        <p class="note">${L("Only enter a date you checked for this round. Keep your personal target above. Check the exact time on the school site.","只填你核对过的本轮日期。上面单独保留个人目标。具体截止时间请看官网。","只填你核對過的本輪日期。上方單獨保留個人目標。具體截止時間請看官網。")}</p>
        ${course?.deadline ? `<div class="up-callout"><p>${e(course.title)} · ${course.cycle} · ${dateLabel(course.deadline.date)} · ${course.deadline.time} ${course.deadline.timezone}</p>
          ${officialLink(L("Confirm on the official site","前往官网核对","到官網核對"),course.source)}
          ${btn("apply-published",L("Use this verified date","已核对，使用该日期","已核對，使用此日期"),{},"outline")}</div>` : ""}
        <div class="form-grid">
          <label class="field"><span>${L("Published deadline","官网日期","官網日期")}</span><input type="date" name="official" min="0001-01-01" max="9999-12-31" value="${value?.date || ""}"></label>
          <label class="field"><span>${L("Time zone","时区","時區")}</span><input name="timezone" list="zones" maxlength="64" placeholder="America/New_York" value="${e(value?.timezone)}"></label>
        </div>
        <datalist id="zones">${["America/New_York","America/Chicago","America/Denver","America/Los_Angeles","America/Toronto","America/Vancouver","Europe/London","Asia/Hong_Kong","Asia/Singapore","Australia/Sydney","Australia/Perth","UTC"].map(z => `<option value="${z}"></option>`).join("")}</datalist>
        <label class="field"><span>${L("Source link","来源链接","來源連結")}</span><input type="url" name="source" maxlength="1000" placeholder="https://" value="${e(value?.source)}"></label>
        ${value ? `<label class="up-check"><input type="checkbox" name="rechecked">${L("I rechecked this date today","今天已重新核对","今天已重新核對")}</label>` : ""}
      </details>`;
    }
    function edit(button) {
      const {school:id, application, program} = button.dataset;
      const school = catalog.getSchool(id);
      if (!school) return;
      const app = application && W.byId(get(),application);
      if (app && app.schoolId !== id) return;
      const pref=get().profile;
      const plan = app || {program:program||"",
        cycle:[pref.entryYear,pref.entrySeason&&ui.seasons()[pref.entrySeason]].filter(Boolean).join(" "),
        curriculum:pref.curriculum||"",
        budget:pref.currency===plans.currency(school)&&pref.annualBudget?Number(pref.annualBudget):undefined,
      };
      const course = window.UniPathFacts.course(id,plan.program);
      const listing = window.UniPathFacts.directory(id,plan.program);
      const existing = get().applications.filter(a => a.schoolId === id && (!program || W.clean(a.program) === W.clean(program)));
      const fromSchool = dialog.open && ui.context?.type === "school";
      ui.open({ type:"school-plan", id, application:app?.id, fromSchool, course },t("My plan for {name}",{name:school.shortName}), `
        <div class="reference-links">${admissionsLink(school)}
        ${officialLink("Estimated costs",window.UniPathSchoolResources.get(id)?.costsUrl)} ${officialLink("Financial aid",school.aidUrl)}</div>
        ${!app && existing.length ? `<div class="up-callout">${L("Already in your plan. Open an application or choose another round below.","已有申请。可直接打开，或在下方选择新的申请轮次。","已有申請。可直接開啟，或在下方選擇新的申請輪次。")}<div class="button-row">${existing.map(a => btn("open-application",W.appName(a),{application:a.id})).join("")}</div></div>` : ""}
        ${ui.routeInfo(school,plan.program)}
        ${course || listing ? `<details class="up-fold"><summary>${e(plan.program)} · ${L("Requirements","申请要求","申請要求")}</summary>${ui.evidence({schoolId:id,...plan})}</details>` : ""}
        <form id="school-plan-form">
          <div class="form-grid">
            <label class="field"><span>${L("Entry term","入学季","入學季")}</span><input name="cycle" maxlength="60" list="intakes" value="${e(plan.cycle)}" placeholder="2027 Fall"></label>
            <datalist id="intakes">${[0,1,2,3].flatMap(k => ["Fall","Spring"].map(x => `<option value="${new Date().getFullYear()+k} ${x}"></option>`)).join("")}</datalist>
            <label class="field"><span>${L("Round","申请轮次","申請輪次")}</span><input name="round" maxlength="60" list="rounds" value="${e(plan.round)}" placeholder="Regular"></label>
            <datalist id="rounds"><option>Regular</option><option>Early Action</option><option>Early Decision</option><option>Priority</option><option>Rolling</option></datalist>
            <label class="field"><span>${L("Applicant category","申请人类别","申請人類別")}</span><input name="applicant" maxlength="80" list="applicant-types" value="${e(plan.applicant)}" placeholder="${L("e.g. International first-year","如，国际本科新生","如，國際本科新生")}"></label>
            <datalist id="applicant-types"><option>International first-year</option><option>Domestic first-year</option><option>Transfer</option></datalist>
            <label class="field"><span>${L("Qualification route","适用课程体系","適用課程體系")}</span><input name="curriculum" maxlength="60" list="routes" value="${e(plan.curriculum)}" placeholder="IB / A Levels"></label>
            <datalist id="routes"><option>IB</option><option>A Levels</option><option>AP</option><option>HKDSE</option><option>OSSD</option></datalist>
          </div>
          <p class="note">${L("Confirm the exact program, allowed choices, requirements and prompts on the admissions site. Leave anything uncertain blank.","请在官网确认项目名称、志愿限制、要求和文书题目。未核实的内容可以留空。","請在官網確認課程名稱、志願限制、要求和文書題目。未核實的內容可以留空。")}</p>
          ${plans.fields(school,plan,e)}${optionsForDates(app,course)}
          <p class="note error" id="plan-error" role="alert"></p>
          <div class="button-row"><button type="submit" class="button button-dark">${app ? t("Save plan") : L("Add to application plan","加入申请计划","加入申請計劃")}</button>
          ${btn("cancel-school-plan",t("Cancel"))}</div>
        </form>`);
    }
    function copyDeadline(button) {
      const course = ui.context.course;
      const fields = button.form.elements;
      if (!course?.deadline) return;
      if (W.clean(fields.program.value)!==W.clean(course.title) || (fields.cycle.value.trim() && !fields.cycle.value.includes(course.cycle))) {
        button.form.querySelector("#plan-error").textContent=L("This date applies to a different program or entry year.","该日期只适用于标注的项目和年份。","此日期只適用於標註的課程及年份。");
        return;
      }
      if (!fields.cycle.value.trim()) fields.cycle.value = course.cycle;
      fields.official.value = course.deadline.date;
      fields.timezone.value = course.deadline.timezone;
      fields.source.value = course.deadline.source;
      if (fields.rechecked) fields.rechecked.checked=true;
      button.form.querySelector("#plan-error").textContent="";
    }
    function finish() {
      if (ui.context?.fromSchool) ui.showSchool(ui.context.id);
      else dialog.close();
    }
    function save(form) {
      if (ui.context?.type !== "school-plan") return;
      const { id, application } = ui.context;
      const old = application && W.byId(get(),application);
      const values = Object.fromEntries(new FormData(form));
      const published = values.official ? {date:values.official, timezone:values.timezone.trim(), source:values.source, checked:todayDate()} : null;
      const app = W.application(id,{ ...old, ...values, official:published },old?.id);
      if (values.official && !app.official) {
        form.querySelector(".up-fold").open = true;
        form.querySelector("#plan-error").textContent = L("A school date needs an HTTPS source and a time zone such as Europe/London.","请补充 HTTPS 来源和有效时区，例如 Europe/London。","請補充 HTTPS 來源和有效時區，例如 Europe/London。");
        return;
      }
      if (app.official && old?.official && !values.rechecked && ["date","source","timezone"].every(k => app.official[k] === old.official[k])) app.official.checked = old.official.checked;
      const duplicate = get().applications.find(a => a.id !== app.id && W.applicationKey(a) === W.applicationKey(app));
      if (duplicate) {
        if (old) {
          form.querySelector("#plan-error").textContent = L("That application already exists. Check the term and round.","已存在相同申请。请检查入学季和轮次。","已存在相同申請。請檢查入學季和輪次。");
          return;
        }
        openApplication(duplicate.id);
        notify(L("Opened the existing application. Its details are unchanged.","已打开已有申请，原有资料保持不变。","已開啟已有申請，原有資料保持不變。"));
        return;
      }
      if (old) Object.assign(old,app);
      else get().applications.push(app);
      ui.afterBudget();
      if (!old || ui.page() === "plan") openApplication(app.id);
      else { ui.save(); ui.render(); finish(); }
      notify(t("Plan updated."));
    }
    function openApplication(id, task, tab = "checklist") {
      if (id !== W.general && !W.byId(get(),id)) return;
      get().activeApplication = id;
      if (dialog.open) dialog.close();
      ui.plan(tab,task);
      ui.save();
      ui.go("plan");
    }
    function datesSummary(app) {
      if (!app) return "";
      const official = app.official;
      const late = official && app.due && app.due > official.date;
      const stale = official && (!official.checked || (new Date(todayDate()) - new Date(official.checked)) / 86400000 > 30);
      // Passed dates matter only while the application is still being prepared.
      const open = !app.archived && !W.isSubmitted(get(),app.id);
      const missedTarget = open && app.due && app.due < todayDate();
      const closed = open && official && official.date < dateInZone(official.timezone);
      return `${app.due ? `<p class="up-date ${late || missedTarget ? "error" : ""}">${L("Personal target","个人目标","個人目標")} · ${e(dateLabel(app.due))}${missedTarget ? " · "+L("passed","已过","已過") : ""}</p>` : ""}
        ${official ? `<p class="up-date${closed ? " error" : ""}">${officialLink(L("Recorded deadline","记录的校方截止日","記錄的校方截止日"),official.source)} · ${e(dateLabel(official.date))} · ${e(official.timezone)}</p>
        <p class="note">${official.checked ? L("Checked by you","你核对于","你核對於")+" "+e(dateLabel(official.checked)) : ""} ${stale ? L("Recheck the official page.","请重新核对官网。","請重新核對官網。") : ""}</p>` : ""}
        ${closed ? `<p class="note error">${L("The deadline you recorded has passed. Check the school site for late or later rounds.","记录的校方截止日已过。请到官网查看是否有补录或后续轮次。","記錄的校方截止日已過。請到官網查看是否有補錄或後續輪次。")}</p>` : ""}
        ${late ? `<p class="note error">${L("Your target is later than the recorded deadline.","个人目标晚于记录的校方截止日。","個人目標晚於記錄的校方截止日。")}</p>` : ""}`;
    }
    function summary(school, app = W.forSchool(get(),school.id)) {
      const cost = app && plans.describeCost(school,app);
      return `<section class="plan-summary">
        ${app ? `<strong>${e([app.program,app.cycle,app.round].filter(Boolean).join(" · ") || school.shortName)}</strong>
          <p class="note">${status(app)}</p>${datesSummary(app)}
          ${cost ? `<p class="plan-cost">${e(cost)}</p>` : ""}
          ${app.note ? `<p class="plan-note">${e(app.note)}</p>` : ""}` : ""}
        <div class="button-row">
        ${btn("edit-school-plan",app ? t("Edit my plan") : L("Add to plan","加入计划","加入計劃"),{school:school.id,application:app?.id},"outline")}
        ${app && ui.page() !== "plan" ? btn("open-application",t("Open checklist"),{application:app.id}) : ""}
        </div></section>`;
    }
    function allSummaries(school) {
      const list = get().applications.filter(a => a.schoolId === school.id);
      if (!list.length) return summary(school);
      return list.map(a => summary(school,a)).join("") + btn("edit-school-plan",L("+ Another application","＋ 再建一份申请","＋ 再建一份申請"),{school:school.id});
    }
    function row(task) {
      const due = urgency(task);
      return `<li class="deadline-row"><button type="button" class="deadline-detail" data-action="open-deadline" data-task="${e(task.id)}">
        <strong>${e(task.title)}</strong><small>${e(label(task.scope))}${task.official ? " · "+e(task.official.timezone) : ""}</small>
        <time class="deadline-date${due.overdue ? " error" : due.today ? " is-today" : ""}" datetime="${task.date}">${e(due.label)}</time>
      </button></li>`;
    }
    const writingDue = task => task.key === task.scope+":essay" && task.scope !== W.general;
    function nextAction() {
      const s = get();
      const dated = W.dates(s);
      const soon = dayOf(new Date(Date.parse(todayDate())+7*86400000));
      const first = dated[0];
      const list = s.applications.filter(a => !a.archived && !W.isSubmitted(s,a.id));
      if (first && (first.date <= soon || !list.length)) {
        const essay = writingDue(first) && W.linked(s,first.scope).find(item => !item.done);
        return {title:essay ? ui.essayName(essay) : first.title,why:label(first.scope)+" · "+urgency(first).label+(first.official ? " · "+first.official.timezone : ""),
          action:btn("open-deadline",writingDue(first) ? L("Continue writing","继续写作","繼續寫作") : t("Open checklist"),{task:first.id},"accent"), omit:first.id};
      }
      const draft = W.currentEssay(s);
      const writingFor = !draft.done && draft.draft.trim() && list.find(a=>draft.links.includes(a.id));
      if (writingFor) {
        const scope = draft.links.includes(s.activeApplication) && list.find(a=>a.id===s.activeApplication) || writingFor;
        return {title:ui.essayName(draft),why:label(scope)+" · "+L("Resume your saved draft","继续上次保存的草稿","繼續上次儲存的草稿"),
          action:btn("open-essay",L("Continue writing","继续写作","繼續寫作"),{essay:draft.id,application:scope.id},"accent")};
      }
      const app = (first && list.find(a => a.id === first.scope)) || list.find(a => a.id === s.activeApplication) || list[0];
      if (app) {
        const task = W.progress(s,app.id).tasks.find(x => !s.completed[x.key]);
        const writing = task?.id === "essay";
        const next = W.linked(s,app.id).find(item => !item.done);
        const why = first && first.scope === app.id ? first.title + " · " + dateLabel(first.date) :
          task?.id === "records" ? L("Allow time for processing.","给开具材料留出时间。","給準備文件留出時間。") :
          !task ? L("Confirm only after submitting on the school site.","在官网递交后再确认。","在官網遞交後再確認。") : "";
        return {title:writing && next ? ui.essayName(next) : task?.title || status(app),
          why:[label(app),why].filter(Boolean).join(" · "),
          action:writing ? btn("plan-essay",L("Continue writing","继续写作","繼續寫作"),{application:app.id},"accent") :
            btn("open-application",t("Open checklist"),{application:app.id,task:task?.key || app.id+":submit"},"accent")};
      }
      const generalTask = s.tasks.find(x => x.scope === W.general && !s.completed[x.id]);
      if (generalTask) return {title:generalTask.title,why:t("General checklist"),action:btn("open-application",t("Open checklist"),{application:W.general,task:generalTask.id},"accent")};
      const free = s.essays.find(x => !x.done && !x.links.length && (x.draft || x.prompt || Object.values(x.outline).some(Boolean)));
      if (free) return {title:ui.essayName(free),why:L("Your draft is saved here.","上次的草稿已保留。","上次的草稿已保留。"),action:btn("open-essay",L("Continue writing","继续写作","繼續寫作"),{essay:free.id},"accent")};
      const follow = s.applications.find(a => !a.archived && W.isSubmitted(s,a.id));
      if (follow) return { title:L("Check your applicant portal","跟进申请状态","跟進申請狀態"),why:label(follow),
        action:btn("open-application",t("Open checklist"),{application:follow.id},"accent")};
      if (s.saved.length) return {title:L("Choose a program","选定一个项目","選定一個課程"),why:L("Check requirements and costs before adding a program to your plan.","核对申请要求与费用，再决定是否加入计划。","核對申請要求與費用，再決定是否加入計劃。"),
        action:s.saved.length > 1 ? link("Compare schools","#compare","accent") : btn("school-detail",catalog.getSchool(s.saved[0]).shortName,{school:s.saved[0]},"accent")};
      return null;
    }
    function calendar() {
      const data = W.dates(get());
      const first = data.find(x => x.date >= todayDate()) || data.at(-1);
      month ||= (first?.date || todayDate()).slice(0,7);
      const start = new Date(month+"-01T00:00:00Z");
      const end = new Date(start);
      end.setUTCMonth(end.getUTCMonth()+1,0);
      const prev = start.getUTCDay();
      const weekdays = L(["Su","Mo","Tu","We","Th","Fr","Sa"],Array.from("日一二三四五六"),Array.from("日一二三四五六"));
      const title = new Intl.DateTimeFormat(window.UniPathI18n.locale,{year:"numeric",month:"long",timeZone:"UTC"}).format(start);
      const visible = selectedDay ? data.filter(task => task.date === selectedDay) : data;
      return `<div class="plan-grid">
        <section class="card panel">
          <div class="up-between">
          ${btn("move-month","‹",{step:"-1"},"outline",L("Previous month","上个月","上個月"))}
          <h2>${e(title)}</h2>
          ${btn("move-month","›",{step:"1"},"outline",L("Next month","下个月","下個月"))}</div>
          <div class="up-month">${weekdays.map(x => `<span>${x}</span>`).join("")}${"<span></span>".repeat(prev)}
            ${Array.from({length:end.getUTCDate()},(_,index) => {
              const day = month+"-"+String(index+1).padStart(2,"0");
              const tasks = data.filter(d => d.date === day);
              return `<button type="button" data-action="calendar-day" data-date="${day}" aria-label="${e(dateLabel(day)+" · "+tasks.length)}" aria-pressed="${selectedDay === day}" ${day === todayDate() ? 'aria-current="date"' : ""}>
                ${index+1}${tasks.length ? `<small>${tasks.length}</small>` : ""}</button>`;
            }).join("")}
          </div>
          <div class="button-row">${btn("calendar-today",L("Today","今天","今天"))}${btn("calendar-all",L("All dates","全部日期","全部日期"))}</div>
          <p class="note">${L("Dates stay in the source time zone. Check exact times on the school website.","校方日期按来源时区显示，具体时间请核对学校官网。","校方日期按來源時區顯示，具體時間請核對學校官網。")}</p>
        </section>
        <section class="card panel">
          <h2>${selectedDay ? e(dateLabel(selectedDay)) : L("Timeline","时间轴","時間軸")}</h2>
          ${visible.length ? `<ul class="deadline-list">${visible.map(row).join("")}</ul>` : `<p class="note">${L("No open tasks with a date here.","这里没有带日期的待办。","這裏沒有帶日期的待辦。")}</p>`}
          <details class="up-fold" ${syncHandle ? "open" : ""}><summary>${L("Calendar export & reminders","日历导出与提醒","日曆匯出與提醒")}</summary>
          <p class="note">${L("All open dates and task titles are included. Import the .ics file into your calendar. A one-time import won’t update itself.","文件包含全部未完成事项的日期和标题。可在日历中导入 .ics 文件，单次导入不会自动更新。","檔案包含全部未完成事項的日期和標題。可在日曆中匯入 .ics 檔案，單次匯入不會自動更新。")}</p>
          <label class="up-check"><input type="checkbox" name="ics-alarm" ${alarm ? "checked" : ""}>${L("Request a reminder one day before","提前一天提醒","提前一天提醒")}</label>
          <div class="button-row">${btn("export-calendar",L("Download .ics","下载 .ics","下載 .ics"),{},"outline")}
          ${window.showSaveFilePicker ? btn("sync-calendar",syncHandle ? L("Stop updating file","停止更新文件","停止更新檔案") : L("Keep a calendar file updated","持续更新日历文件","持續更新日曆檔案")) : ""}</div>
          ${window.showSaveFilePicker ? `<p class="note">${L("Optional file sync updates your chosen .ics file while this tab stays open. It never edits your calendar account.","可选同步只在此标签页打开时更新你选择的 .ics 文件。不会访问日历账号。","可選同步只在此分頁開啟時更新你選擇的 .ics 檔案。不會存取日曆帳戶。")}</p>` : ""}
          </details>
        </section></div>`;
    }
    async function syncCalendar() {
      if (!syncHandle || writingFile) return;
      writingFile = true;
      try {
        while (syncHandle) {
          const next = calendarFile(get(),alarm,new Date(0));
          if (latestFile === next) break;
          const handle = syncHandle;
          const out = await handle.createWritable();
          if (handle !== syncHandle) { await out.abort(); continue; }
          await out.write(calendarFile(get(),alarm));
          await out.close();
          if (handle === syncHandle) latestFile = next;
        }
      } catch {
        syncHandle = null;
        notify(L("File update stopped. Download a new calendar file.","文件同步已停止，请重新下载日历。","檔案同步已停止，請重新下載日曆。"));
        if (ui.page() === "plan") ui.renderKeeping();
      } finally { writingFile = false; }
    }
    async function toggleSync() {
      if (syncHandle) syncHandle = null;
      else {
        try {
          syncHandle = await window.showSaveFilePicker({suggestedName:"UniPath.ics",types:[{description:"iCalendar",accept:{"text/calendar":[".ics"]}}]});
          latestFile = "";
          await syncCalendar();
        } catch (error) {
          if (error.name !== "AbortError") notify(L("Use Download .ics on this device.","请在本设备使用下载功能。","請在本裝置使用下載功能。"));
          return;
        }
      }
      ui.render();
    }

    function materialsView(app) {
      if (!app) return noApp();
      const names = activityNames();
      const values = {needed:L("To prepare","待准备","待準備"),ready:L("Ready","已备好","已備好"),sent:L("Sent","已递交","已遞交"),waived:L("Not required","无需提供","無需提供")};
      return `<p class="note">${L("Track status only. Reuse a prepared document after checking it is valid for this application. Delivery is tracked separately.","只记录状态。复用前请核对材料是否适用于这份申请。每份申请单独记录递交状态。","只記錄狀態。重用前請核對文件是否適用於這份申請。每份申請單獨記錄遞交狀態。")}</p>
        <div class="up-stack">${W.materials.map(key => {
          const ready = get().readyMaterials.includes(key);
          const value = app.materials[key];
          return `<div class="up-between up-item">
            ${selectField("material-"+key,names[key],values,value || "",L("Not tracked","未追踪","未追蹤"))}
            ${value === "ready" || value === "sent" ? btn("share-material",ready ? L("Stop sharing","取消共用","取消共用") : L("Mark reusable","标记可复用","標記可重用"),{key}) :
            ready ? btn("reuse-material",L("Use prepared copy","复用已备材料","重用已備文件"),{key},"outline") :
            value === "needed" ? btn("suggest-task",L("+ Task","＋ 任务","＋ 任務"),{title:L("Prepare ","准备","準備")+names[key],origin:"material-"+key}) : ""}
          </div>`;
        }).join("")}</div>`;
    }
    function gapsView(app) {
      if (!app) return noApp();
      const labels = requirements();
      const counts = Object.values(app.gaps);
      const total = Object.keys(labels).length;
      const met = counts.filter(x => x === "met").length, gaps = counts.filter(x => x === "gap").length;
      const school = catalog.getSchool(app.schoolId);
      const p = get().profile;
      const myStats = [
        p.curriculum,
        p.gpa ? "GPA "+p.gpa : "",
        p.satScore ? "SAT "+p.satScore : "",
        p.actScore ? "ACT "+p.actScore : "",
        p.englishTest,
      ].filter(Boolean);
      const profileRef = `<div class="up-between up-item">
        <div><strong>${L("My profile reference","我的档案参考","我的檔案參考")}</strong>
          <p class="note">${myStats.length ? e(myStats.join(" · ")) : L("Add your GPA, test scores and curriculum in Profile to compare here.","在个人档案中填写 GPA、考试成绩和课程体系，即可在此对照自查。","在個人檔案中填寫 GPA、考試成績及課程體系，即可在此對照自查。")}</p></div>
        ${btn("student-profile",L("Edit profile","编辑档案","編輯檔案"),{},"outline")}
      </div>`;
      return `<div class="up-callout">${L("Your check against published requirements. These counts cannot predict admission.","按官网要求自查。以下数量不能预测录取结果。","按官網要求自查。以下數量不能預測錄取結果。")}
        <div class="chips"><span class="chip">${L("Met","已满足","已滿足")} ${met}</span>
        <span class="chip">${L("Gaps","有差距","有差距")} ${gaps}</span>
        <span class="chip">${L("Unknown","待核实","待核實")} ${total-counts.length}</span></div></div>
        ${profileRef}
        <p class="note">${e([app.cycle,app.round,app.applicant,app.curriculum].filter(Boolean).join(" · ") || L("Confirm the intake, route and applicant type.","请先确认入学季、课程体系和申请人类别。","請先確認入學季、課程體系和申請人類別。"))}</p>
        <div class="reference-links">${admissionsLink(school)}
        ${officialLink(L("Program source","项目来源","課程來源"), catalog.programsFor(app.schoolId).find(p=>p.title === app.program)?.url)}
        ${officialLink(L("Your source","你记录的来源","你記錄的來源"),app.requirementsUrl)}</div>
        ${ui.evidence?.(app) || ""}
        <details class="up-fold"><summary>${L("Record requirements & source","记录要求与来源","記錄要求與來源")} ${app.checked ? " · "+e(dateLabel(app.checked)) : ""}</summary>
          <form id="up-requirements" class="up-stack">
            <label class="field"><span>${L("What applies to this application?","本次申请适用的要求","本次申請適用的要求")}</span><textarea name="requirements" maxlength="1500" rows="4">${e(app.requirements)}</textarea></label>
            <label class="field"><span>${L("Source link","来源链接","來源連結")}</span><input type="url" name="url" pattern="https://.+" maxlength="1000" placeholder="https://" value="${e(app.requirementsUrl)}" required></label>
            <button class="button button-outline" type="submit">${L("Save as checked today","保存今天的核对记录","儲存今天的核對記錄")}</button>
          </form>
        </details>
        <div class="up-stack">${Object.entries(labels).map(([key,label]) => `<div class="up-between up-item">
          ${selectField("gap-"+key,label,{met:L("Met","已满足","已滿足"),gap:L("Gap","有差距","有差距"),na:L("Not applicable","不适用","不適用")},app.gaps[key] || "",L("To verify","待核实","待核實"))}
          ${["met","na"].includes(app.gaps[key]) ? "" : btn("suggest-task",L("+ Task","＋ 任务","＋ 任務"),{
            origin:"gap-"+key,title:(app.gaps[key] ? L("Address gap","补足差距","補足差距") : L("Verify","核对","核對"))+" · "+label,
          })}
        </div>`).join("")}</div>`;
    }
    function noApp() {
      return `<p class="note">${L("Choose an application above or add a program from a school’s details.","请在上方选择申请，或从学校详情添加项目。","請在上方選擇申請，或從學校詳情新增課程。")}</p>${link("Find schools","#schools","outline")}`;
    }
    function suggestions(items, scope = get().activeApplication) {
      const proposed = items.filter(v => v.title && !get().tasks.some(task => task.scope === scope &&
        ((v.origin && task.origin === v.origin) || W.clean(task.title) === W.clean(v.title)))).slice(0,12);
      if (!proposed.length) { notify(L("No new tasks to add.","没有需要重复添加的任务。","沒有需要重複新增的任務。")); return; }
      ui.open({ type:"suggest", items:proposed, scope },L("Review tasks","确认待办","確認待辦"),`
        <p class="note">${e(name(scope))} · ${L("These dates are personal targets.","以下日期是个人目标。","以下日期是個人目標。")}</p>
        <form id="up-suggestions" class="up-stack">${proposed.map((v,i) => `<div class="up-item">
          <label class="up-check"><input name="pick-${i}" type="checkbox" checked>${L("Add task","添加任务","新增任務")} ${i+1}</label>
          <label class="field"><span>${t("Personal task")}</span><input type="text" name="title-${i}" maxlength="100" value="${e(v.title.slice(0,100))}"></label>
          <label class="field"><span>${t("Due date")}</span><input type="date" name="date-${i}" value="${W.validDate(v.date) ? v.date : ""}"></label>
          </div>`).join("")}
          <div class="button-row"><button class="button button-dark">${L("Add selected","添加选中项","新增已選項目")}</button>${btn("close-dialog",t("Cancel"))}</div>
        </form>`);
    }


    let scheduleRequest = null;
    function stopSchedule() { scheduleRequest?.abort(); scheduleRequest = null; }
    function schedule(a) {
      const target = [a.due,a.official?.date].filter(Boolean).sort()[0];
      const today = todayDate();
      const fallback = dayOf(new Date(Date.parse(today)+28*86400000));
      return `<details class="up-fold"><summary>${L("Work backward from a date","倒排申请计划","倒排申請計劃")}</summary>
        <form id="up-schedule" class="up-stack">
          <label class="field"><span>${L("Finish preparation by","准备完成日期","準備完成日期")}</span>
            <input name="target" type="date" min="${today}" max="9999-12-31" required value="${target >= today ? target : fallback}"></label>
          <label class="field"><span>${L("Available workdays","可用天数","可用天數")}</span>
            <input name="available" type="number" min="1" max="365" required value="5"></label>
          <p class="note">${L("Preview dates for unfinished tasks. Existing dates stay untouched.","仅给没有日期的未完成任务建议日期，原有日期不变。","只為未設日期的未完成任務建議日期，保留原有日期。")}</p>
          <div class="button-row"><button class="button button-outline" type="submit">${L("Preview dates","预览日期","預覽日期")}</button>
            ${ui.canConnect ? btn("ai-schedule",L("Plan with Qwen","用 Qwen 排期","用 Qwen 排期")) : ""}</div>
          ${ui.canConnect ? `<p class="note" id="schedule-status"></p>
          <p class="note">${L("Qwen receives up to six open task titles, the target and workdays. Later tasks are scheduled locally.","Qwen 仅接收前 6 项待办标题、目标日期和可用天数。其余任务在本地安排。","Qwen 僅接收首 6 項待辦標題、目標日期及可用天數。其餘任務在本機安排。")}</p>` : ""}
        </form></details>`;
    }
    function scheduleTasks(app) {
      return W.progress(get(),app.id).tasks.filter(task => !task.date && !get().completed[task.key]);
    }
    async function suggestDates(form, ai = false) {
      if (!form.reportValidity()) return;
      const a = current();
      if (!a || a.archived || W.isSubmitted(get(),a.id)) return;
      const tasks = scheduleTasks(a);
      if (!tasks.length) {notify(L("All open tasks already have dates.","所有待办都已有日期。","所有待辦均已有日期。")); return;}
      if (ai && !ui.connected()) { ui.connectHelp(); return; }
      const target = form.elements.target.value;
      const today = todayDate();
      const span = Math.floor((Date.parse(target)-Date.parse(today))/86400000);
      const days = Math.min(+form.elements.available.value, span+1, tasks.length);
      const proposals = new Map();
      for (const [idx,task] of tasks.entries()) {
        const slot = Math.floor(idx * days / tasks.length);
        const offset = days > 1 ? Math.floor(slot*span/(days-1)) : 0;
        proposals.set(task.key,dayOf(new Date(Date.parse(today)+offset*86400000)));
      }
      let used = 0, fallback = "";
      stopSchedule();
      if (ai) {
        const ctrl = new AbortController();
        scheduleRequest = ctrl;
        const timer = setTimeout(()=>ctrl.abort(),45000);
        const b = form.querySelector('[data-action="ai-schedule"]');
        const status = form.querySelector("#schedule-status");
        b.disabled = true;
        if (status) status.innerHTML = `<span role="status">${L("Qwen is suggesting dates…","Qwen 正在建议日期…","Qwen 正在建議日期…")}</span> ${ui.elapsed(Date.now())} ${btn("stop-schedule",L("Stop","停止","停止"),{},"outline")}`;
        try {
          const result = await ui.fast("schedule",{today,target,available:days,
            tasks:tasks.slice(0,6).map((t,i)=>({key:"t"+i,title:t.title}))},ctrl.signal);
          if (Array.isArray(result)) {
            const seen = new Map(), dates = new Set();
            for (const row of result) {
              if (typeof row?.key !== "string" || !/^t[0-5]$/.test(row.key) || seen.has(row.key) || !W.validDate(row.date) || row.date < today || row.date > target) continue;
              const task = tasks[+row.key.slice(1)];
              if (task) { seen.set(row.key,row.date); dates.add(row.date); }
            }
            if (seen.size === Math.min(6,tasks.length) && dates.size <= days) {
              for (const [key,date] of seen) {
                proposals.set(tasks[+key.slice(1)].key,date); used++;
              }
              // The gateway receives only the first six titles. Keep any
              // remaining local suggestions inside the same workday budget.
              for(const item of tasks.slice(6)){
                const date=proposals.get(item.key);
                if(dates.size<days || dates.has(date))dates.add(date);
                else proposals.set(item.key,[...dates].sort().at(-1));
              }
            }
          }
          if (!used) fallback = L("Qwen’s dates didn’t pass the checks.","Qwen 的日期未通过核对。","Qwen 的日期未通過核對。");
        } catch (err) {
          fallback = ui.serviceError(ctrl.signal.aborted ? new Error("timeout") : err);
        }
        finally {
          clearTimeout(timer); b.disabled = false;
          if (status && scheduleRequest === ctrl) status.textContent = "";
        }
        if (scheduleRequest !== ctrl || !form.isConnected || ui.page() !== "plan" || a !== current() || dialog.open ||
            target !== form.elements.target.value || days !== Math.min(+form.elements.available.value, span+1, tasks.length)) return;
        scheduleRequest = null;
      }
      ui.open({type:"dates",scope:a.id,tasks},L("Review personal dates","确认个人日期","確認個人日期"),`
        <p class="note">${used ? L("Qwen with checked dates","Qwen 建议，已核对日期","Qwen 建議，已核對日期") : L("Local schedule","本地排期","本機排期")} · ${e(W.appName(a))}</p>
        ${fallback ? `<p class="note error">${e(fallback)} ${L("These dates were planned locally instead.","以下日期改为本地排期。","以下日期改為本機排期。")}</p>` : ""}
        <form id="up-dates" class="up-stack">${tasks.map((task,i)=>`<label class="field"><span>${e(task.title)}</span>
          <input type="date" name="d-${i}" value="${proposals.get(task.key)}"></label>`).join("")}
        <div class="button-row"><button class="button button-dark">${L("Apply dates","确认排期","確認排期")}</button>${btn("close-dialog",t("Cancel"))}</div></form>`);
    }
    function applyDates(form) {
      const {tasks,scope} = ui.context;
      const a = W.byId(get(),scope);
      const remaining = new Set(scheduleTasks(a).map(t=>t.key));
      tasks.forEach((task,i) => {
        const value = form.elements["d-"+i].value;
        if (!W.validDate(value) || !remaining.has(task.key)) return;
        if (task.custom) get().tasks.find(t=>t.id===task.id).date = value;
        else a.stepDates[task.id] = value;
      });
      dialog.close();
      update();
    }

    // Views that follow the selected application, then views covering every application.
    const ownTabs = () => [["checklist","Checklist"],["materials",L("Documents","材料库","文件庫")],
      ["gaps",L("Requirements","要求自查","要求自查")],["aid","Financial aid"],["activities","Activities"]];
    const sharedTabs = () => [["calendar",L("Calendar","日历","日曆")],["guide","Application guide"]];
    function tabBar(tab) {
      const group = (id,title,items) => `<div class="plan-tab-group">
        <span class="plan-tab-label" id="plan-tabs-${id}">${e(title)}</span>
        <div class="segmented" role="group" aria-labelledby="plan-tabs-${id}">${items.map(([value,text]) =>
          `<button type="button" data-action="plan-tab" data-value="${value}" aria-pressed="${tab === value}">${e(t(text))}</button>`).join("")}</div>
      </div>`;
      return `<div class="tabbar up-tabs plan-tabs">${group("own",L("This application","当前申请","目前申請"),ownTabs())}
        ${group("all",L("All applications","全部申请","全部申請"),sharedTabs())}</div>`;
    }
    // Preparing first, then submitted, then archived. Values stay application IDs.
    function contextOptions() {
      const s = get(), rank = a => a.archived ? 2 : W.isSubmitted(s,a.id) ? 1 : 0;
      return Object.fromEntries([...s.applications].sort((a,b) => rank(a)-rank(b)).map(a =>
        [a.id, W.appName(a)+(rank(a) === 1 ? " · "+L("Submitted","已递交","已遞交") : "")]));
    }
    function contextMeta(a) {
      const scope = a?.id || W.general;
      const p = W.progress(get(),scope);
      const next = W.dates(get()).find(task => task.scope === scope);
      const due = next && urgency(next);
      return `
          ${a ? `<span class="up-status">${status(a)}</span>` : ""}
          <span>${L("Tasks","事项","事項")} ${p.done}/${p.total}</span>
          ${next ? `<button type="button" class="plan-context-next${due.overdue ? " error" : ""}" data-action="plan-next-date" data-next="${e(next.id)}">
            ${L("Next date","最近日期","最近日期")} · ${e(next.title)} · ${e(due.label)}</button>` : ""}`;
    }
    function contextBar(a, school) {
      return `<div class="up-appbar card plan-context">
        ${selectField("plan-school","Application",contextOptions(),get().activeApplication,"General checklist")}
        <div class="button-row">${school ? btn("edit-school-plan",L("+ Another program","＋ 其他项目","＋ 其他課程"),{school:school.id},"outline") : ""}
        ${link("Find schools","#schools")}</div>
        <p class="plan-context-meta" aria-live="polite">${contextMeta(a)}</p></div>`;
    }
    function planPage(tab) {
      const a = current();
      const school = catalog.getSchool(a?.schoolId);
      const tabs = [...ownTabs(),...sharedTabs()];
      const header = ui.header("plan", "Organize application steps, personal deadlines, and funding research.")+tabBar(tab);
      if (tab === "guide") return header + ui.guide();
      if (tab === "calendar") return header + calendar();
      const activities = () => {
        const subject = activityMajor ?? get().profile.major;
        return `${selectField("activity-major","Field of interest",ui.majorNames(),subject,"Undecided")}
        <div class="resource-list">${catalog.activityIdeas(subject).map((item,index) => ui.resource(item)+
          btn("suggest-task",L("Add to plan","加入计划","加入計劃"),{title:item.title,origin:"idea-"+subject+"-"+index})).join("")}</div>`;
      };
      const budget = () => {
        if (!school) return noApp();
        const cost = plans.estimates(a);
        const title = cost?.balance < 0 ? L("Research funding for the budget gap","查找弥补预算差额的资助","查找彌補預算差額的資助") : L("Check scholarship deadlines","核对奖学金截止日","核對獎學金截止日");
        return ui.aid(school) + btn("suggest-task",title+" ＋",{title,origin:cost?.balance < 0 ? "funding-gap":"scholarships"},"outline");
      };
      const body = {activities,aid:budget,materials:()=>materialsView(a),gaps:()=>gapsView(a),checklist:ui.checklist};
      const research = window.UniPathSchoolResources.get(school?.id);
      return header + contextBar(a,school) + `
        <div class="plan-grid">
          <section class="card panel" aria-labelledby="plan-view-title">
            <div class="section-head"><div class="plan-title"><h2 id="plan-view-title">${e(t(tab === "checklist" ? "Your checklist" : tabs.find(v => v[0] === tab)[1]))}</h2>
              <p class="plan-scope">${e(label(a))}</p></div></div>
            ${body[tab]()}
          </section>
          <section class="card panel">
            <h2>${e(school?.shortName || t("Application resources"))}</h2>
            ${school ? `${summary(school,a)}
              <div class="button-row">
              ${btn("school-detail",t("View details"),{school:school.id})}
              ${btn("toggle-archive",a.archived ? L("Restore application","恢复申请","還原申請") : L("Archive","归档","歸檔"),{application:a.id})}</div>
              <div class="reference-links">${admissionsLink(school)}
              ${ui.schoolLinks(research)}${officialLink("Financial aid",school.aidUrl)}</div>` : noApp()}
            ${tab === "checklist" && a && !W.isSubmitted(get(),a.id) && !a.archived ? schedule(a) : ""}
            ${ui.coach(["checklist","gaps","materials"].includes(tab) ? "plan" : tab)}
          </section>
        </div>`;
    }
    function stepDate(task) {
      const app = current();
      if (!app || task.custom || get().completed[task.key]) return "";
      return `<label class="up-step-date"><span>${L("Target","目标日","目標日")}</span><input type="date" min="1900-01-01" max="9999-12-31" data-step-date="${task.id}" value="${task.date || ""}" aria-label="${e(L("Target date","目标日期","目標日期")+" · "+task.title)}"></label>`;
    }
    // Typing a year digit by digit briefly yields dates such as 0002-05-01.
    // Save complete dates in place so the field keeps focus while typing.
    function saveStepDate(app, field) {
      const value = field.value;
      if(field.validity.badInput || value && (!W.validDate(value) || value < "1900-01-01"))return;
      if (value) app.stepDates[field.dataset.stepDate] = value;
      else delete app.stepDates[field.dataset.stepDate];
      ui.save();
      const context=main.querySelector(".plan-context-meta");
      if(context)context.innerHTML=contextMeta(app);
      const info = field.closest(".task-row")?.querySelector(".task-info");
      if (!info) return;
      let time = info.querySelector("time.task-date");
      if (!value) { time?.remove(); return; }
      if (!time) { time = document.createElement("time"); info.append(time); }
      const due = deadline(value,todayDate());
      time.className = "task-date"+(due.overdue ? " error" : "");
      time.dataset.taskDate = value;
      time.dateTime = value;
      time.textContent = due.label;
    }
    function checklistLinks(task) {
      const app = current();
      if (!app) return "";
      if (task.id === "essay") {
        const items = W.linked(get(),app.id);
        return `<div class="up-row-actions">${items.map(item => btn("open-essay",(item.done ? "✓ " : "")+ui.essayName(item),{essay:item.id})).join("")}
          ${!items.length ? btn("plan-essay",L("Start writing","开始写作","開始寫作"),{application:app.id},"outline") : ""}
          ${btn("new-supplement",L("+ Supplement","＋ 补充文书","＋ 補充文書"),{application:app.id})}</div>`;
      }
      const entry = {records:["materials",L("Documents","材料库","文件庫")],requirements:["gaps",L("Check gaps","核对差距","核對差距")],aid:["aid",t("Financial aid")]}[task.id];
      return entry ? btn("plan-tab",entry[1],{value:entry[0]}) : "";
    }
    function locked(task) {
      const app = current();
      return !!app && (task.id === "essay" && W.linked(get(),app.id).length > 0 ||
        task.id === "records" && Object.keys(app.materials).length > 0);
    }
    function submission() {
      const a = current();
      if (!a) return "";
      const sent = W.isSubmitted(get(),a.id);
      const key = a.id+":submit";
      return `<section class="up-submission" id="submission">
        <h3>${status(a)}</h3>${datesSummary(a)}
        <p>${sent ? L("Check your portal and keep the receipt.","请查收递交凭证并跟进申请系统。","請查收遞交憑證並跟進申請系統。") :
          L("Use the official portal to submit. Confirm here only when you have a receipt.","请在学校系统递交，收到凭证后在这里确认。","請在學校系統遞交，收到憑證後在這裏確認。")}</p>
        <div class="button-row">${admissionsLink(catalog.getSchool(a.schoolId))}
        ${btn("confirm-sent",sent ? L("Undo confirmation","撤销确认","撤銷確認") : L("I submitted this application","我已递交这份申请","我已遞交這份申請"),{task:key},"outline")}</div>
      </section>`;
    }

    // Planner changes rebuild the page. Keep the folds a student opened and any
    // unsaved text in planner forms, so changing one control never discards another.
    const foldKey = fold => {
      const inner = fold.querySelector("form[id], [name]");
      return inner ? inner.id || inner.name : fold.querySelector("summary")?.textContent.trim();
    };
    function preserve() {
      const folds = [...main.querySelectorAll("details.up-fold")].map(fold => [foldKey(fold),fold.open]);
      const fields = [...main.querySelectorAll("#up-requirements, #up-schedule")].flatMap(form => [...form.elements]
        .filter(el => el.name && (el.type === "checkbox" ? el.checked !== el.defaultChecked : el.value !== el.defaultValue))
        .map(el => [form.id,el.name,el.type === "checkbox" ? el.checked : el.value]));
      return () => {
        const now = [...main.querySelectorAll("details.up-fold")];
        for (const [key,open] of folds) {
          const fold = now.find(item => foldKey(item) === key);
          if (fold) fold.open = open;
        }
        for (const [id,field,value] of fields) {
          const el = main.querySelector("#"+id)?.elements[field];
          if (!el) continue;
          if (el.type === "checkbox") el.checked = value; else el.value = value;
        }
      };
    }
    function openDeadline(id) {
      const task = W.dates(get()).find(item => item.id === id);
      if (task && writingDue(task)) ui.openWriting(task.scope);
      else if (task) openApplication(task.scope,task.key);
    }
    function update() { ui.save(); ui.renderKeeping(); }
    const actions = {
      "apply-published":copyDeadline,
      "ai-schedule":b=>suggestDates(b.form,true),
      "stop-schedule":()=>{
        stopSchedule();
        const status = main.querySelector("#schedule-status");
        if (status) status.textContent = L("Stopped. No dates were changed.","已停止，日期未改动。","已停止，日期未改動。");
        main.querySelector('[data-action="ai-schedule"]')?.focus();
      },
      "open-application":b => openApplication(b.dataset.application,b.dataset.task),
      "open-deadline":b => openDeadline(b.dataset.task),
      // Kept apart from data-task, which app.js uses to place focus after navigation.
      "plan-next-date":b => openDeadline(b.dataset.next),
      "plan-school":b => {
        const app = W.forSchool(get(),b.dataset.school);
        if (app) openApplication(app.id);
        else edit(b);
      },
      "edit-school-plan":edit, "cancel-school-plan":finish,
      "confirm-sent":() => {
        const app = current();
        if (!app) return;
        const sent = W.isSubmitted(get(),app.id);
        if (!window.confirm(W.appName(app)+"\n"+(sent ? L("Return to preparation and resume reminders?","恢复准备状态与提醒？","恢復準備狀態與提醒？") :
          L("Have you already submitted through the official portal? This only updates your record.","已在官网递交了吗？此操作仅更新个人记录。","已在官網遞交了嗎？此操作僅更新個人記錄。")))) return;
        get().completed[app.id+":submit"] = !sent;
        update();
        main.querySelector('[data-action="confirm-sent"]')?.focus();
      },
      "toggle-archive":b => {
        const app = W.byId(get(),b.dataset.application);
        if (!app) return;
        app.archived = !app.archived;
        update();
        main.querySelector(`[data-action="toggle-archive"][data-application="${app.id}"]`)?.focus({preventScroll:true});
        notify(app.archived ? L("Archived. Reminders paused and work preserved.","已归档。提醒已停止，资料已保留。","已歸檔。提醒已停止，資料已保留。") : L("Application restored.","已恢复申请。","已還原申請。"));
      },
      "share-material":b => {
        const key = b.dataset.key;
        const set = new Set(get().readyMaterials);
        if (set.has(key)) set.delete(key); else set.add(key);
        get().readyMaterials = [...set];
        update();
      },
      "reuse-material":b => {
        const app = current();
        app.materials[b.dataset.key] = "ready";
        W.syncMaterials(get(),app);
        update();
      },
      "suggest-task":b => suggestions([b.dataset]),
      "open-calendar":() => { selectedDay = ""; month = ""; ui.plan("calendar"); ui.go("plan"); },
      "calendar-day":b => { selectedDay = selectedDay === b.dataset.date ? "" : b.dataset.date; ui.render(); },
      "calendar-today":() => { selectedDay = todayDate(); month = selectedDay.slice(0,7); ui.render(); },
      "calendar-all":() => { selectedDay = ""; ui.render(); },
      "move-month":b => {
        const day = new Date(month+"-01T00:00:00Z");
        day.setUTCMonth(day.getUTCMonth()+Number(b.dataset.step));
        if (day.getUTCFullYear() < 1 || day.getUTCFullYear() > 9999) return;
        month = dayOf(day).slice(0,7); selectedDay = ""; ui.render();
      },
      "export-calendar":() => ui.download(calendarFile(get(),alarm),"UniPath.ics","text/calendar;charset=utf-8"),
      "sync-calendar":toggleSync,
    };
    function change(field) {
      const app = current();
      if (app && field.dataset.stepDate) { saveStepDate(app,field); return true; }
      if (field.name === "plan-school") {
        openApplication(field.value || W.general,"",ui.currentPlanTab());
        window.UniPathSelects.focus(main.querySelector('[name="plan-school"]'),{preventScroll:true});
        return true;
      }
      if (field.name === "activity-major") { activityMajor = field.value; ui.render(); return true; }
      if (field.name === "ics-alarm") { alarm = field.checked; void syncCalendar(); return true; }
      if (app && /^(material|gap)-/.test(field.name)) {
        const [type,key] = field.name.split("-");
        const dict = type === "material" ? app.materials : app.gaps;
        if (field.value) dict[key] = field.value; else delete dict[key];
        if (type === "material") W.syncMaterials(get(),app);
        update();
        window.UniPathSelects.focus(main.querySelector(`[name="${field.name}"]`),{preventScroll:true});
        return true;
      }
      return false;
    }
    const forms = {
      "up-schedule":form=>suggestDates(form), "up-dates":applyDates,
      "school-plan-form":save,
      "up-requirements":form => {
        const app = current();
        const values = Object.fromEntries(new FormData(form));
        const url = W.safeUrl(values.url);
        if (!app || !url) return;
        app.requirements = values.requirements;
        app.requirementsUrl = url;
        app.checked = todayDate();
        update();
        notify(L("Requirements saved.","已保存要求。","已儲存要求。"));
      },
      "up-suggestions":form => {
        const {items,scope} = ui.context;
        const values = new FormData(form);
        const count = items.filter((item,i) => values.has("pick-"+i) && W.addTask(get(),scope,values.get("title-"+i),values.get("date-"+i),item.origin)).length;
        dialog.close();
        update();
        notify(L("New tasks","新增任务","新增任務")+" · "+count);
      },
    };
    return { actions, forms, change, stepDate, stopSchedule, planPage, nextAction, deadlineRow:row, checklistLinks, summary, allSummaries, submission, locked, applicationOptions, suggestions, syncCalendar,
      activity:()=> activityMajor ?? get().profile.major, openApplication, status, requirements, label, agenda, due:urgency, preserve,
      reset(){ stopSchedule(); month = selectedDay = activityMajor = undefined; syncHandle = null; latestFile = ""; } };
  }
  window.UniPathPlanner = {create, calendarFile};
})();
