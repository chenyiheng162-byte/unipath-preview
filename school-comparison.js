(() => {
  "use strict";

  const { Admissions: catalog, UniPathI18n: i18n } = window;
  const { localize, t } = i18n;
  const minimum = 2;
  const maximum = 3;
  const settingLabels = { urban: "Urban", suburban: "Suburban", "college-town": "College town", town:"Town", rural:"Rural" };
  const typeLabels = { public: "Public", private: "Private" };
  const copy = {
    introduction: [
      "Compare programs, submission dates and your annual costs. Each estimate uses the school’s local currency.",
      "并排查看专业、提交日期和预计年支出。每所学校的费用以当地货币显示。",
      "並排比較課程、遞交日期和預計每年開支。每所院校的費用以當地貨幣顯示。",
    ],
    choose: ["Choose schools", "选择院校", "選擇院校"],
    savedEmpty: [
      "Use Compare on two school cards, or save two schools to compare them here.",
      "在院校卡上点选两所学校进行对比，也可以先收藏两所院校。",
      "在院校卡上選取兩所院校進行比較，也可以先收藏兩所院校。",
    ],
    selectionEmpty: [
      "Select at least two schools to see the comparison.",
      "选择至少两所院校，即可查看比较结果。",
      "選擇至少兩所院校，即可查看比較結果。",
    ],
    location: ["Campus location", "校园位置", "校園位置"],
    subjects: ["Areas to explore", "可探索的学科", "可探索的學科"],
    checkAdmissions: [
      "See the first-year admissions page",
      "查看本科新生招生页面",
      "查看本科新生招生頁面",
    ],
    programs: ["Undergraduate programs", "本科专业目录", "本科課程目錄"],
    costs: ["Tuition and estimated costs", "学费与预估费用", "學費及預計開支"],
    international: ["International applicants", "国际申请者", "國際申請者"],
  };
  const platformLabels = {
    "MIT’s own application portal": ["MIT 申请系统", "MIT 申請系統"],
    "University of California application": ["加州大学申请系统", "加州大學申請系統"],
  };

  let selection = null;
  let temporary = [];
  const staged=()=> (selection||[]).filter(id=>catalog.getSchool(id));
  function pick(id,savedIds){
    if(!catalog.getSchool(id))return false;
    const ids=staged();
    if(ids.includes(id)){
      selection=ids.filter(x=>x!==id);
      temporary=temporary.filter(x=>x!==id);
    }else{
      if(ids.length>=maximum)return false;
      selection=[...ids,id];
      if(!savedIds.includes(id) && !temporary.includes(id))temporary.push(id);
    }
    if(!selection.length)reset();
    return true;
  }
  function reset(){selection=null;temporary=[];}
  function retain(id,saved){
    const prior=selectedIds(getSchools(saved));
    if(prior.includes(id)){
      selection=prior;
      if(!temporary.includes(id))temporary.push(id);
    }
  }

  function label(key) {
    return localize(...copy[key]);
  }

  function escaped(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
  }

  function getSchools(savedIds) {
    return Array.from(new Set([...savedIds,...temporary]), id => catalog.getSchool(id)).filter(Boolean);
  }

  function selectedIds(schools) {
    const available = schools.map(school => school.id);
    if (selection === null) return available.slice(0, minimum);
    return selection.filter(id => available.includes(id)).slice(0, maximum);
  }

  function selectionStatus(count) {
    const total = i18n.number(count);
    const limit = i18n.number(maximum);
    return localize(`${total} selected (maximum ${limit})`, `已选 ${total} 所，最多 ${limit} 所`, `已選 ${total} 所，最多 ${limit} 所`);
  }

  function officialLink(text, url) {
    if (!url?.startsWith("https://")) return "";
    return `<li><a class="text-link" href="${escaped(url)}" target="_blank" rel="noopener noreferrer">${escaped(text)}</a></li>`;
  }

  function platformLabel(application) {
    if (!application) return label("checkAdmissions");
    const translations = platformLabels[application];
    return translations ? localize(application, ...translations) : application;
  }

  // A side-by-side view uses the student's recorded costs, never tuition
  // samples or an invented exchange rate. Missing facts stay distinguishable.
  function matrix(schools,context){
    const L=localize,plans=window.UniPathSchoolPlans;
    const rows=schools.map(s=>{
      const plan=context.plan(s.id),cost=plans.estimates(plan);
      const example=!plan?.program && context.targeted ? context.example(s.id) : null;
      return {
        school:s,
        location:catalog.locationLabel(s),
        type:typeLabels[s.type]&&t(typeLabels[s.type]),
        setting:settingLabels[s.setting]&&t(settingLabels[s.setting]),
        degree:plan?.program || (example?L("Example","目录示例","目錄範例")+" · "+example.title:""),
        chance:context.chance?context.chance(s):"",
        habit:context.habitMatch?context.habitMatch(s):"",
        platform:s.application&&platformLabel(s.application),
        deadline:plan?.official?.date?context.date(plan.official.date)+" · "+plan.official.timezone:"",
        target:plan?.due?context.date(plan.due):"",
        cost:cost?plans.currency(s)+" "+i18n.number(cost.total):"",
      };
    });
    const data=[
      ["location",label("location")],["type",t("School type")],["setting",t("Campus setting")],
      ["degree",L("Program","申请项目","申請課程")],
      ["chance",L("Rough school estimate","校级粗略估算","院校粗略估算")],
      ["habit",context.habit?L("Habit · ","习惯 · ","習慣 · ")+context.habit:t("Study & campus habits")],
      ["platform",t("Application platform")],
      ["deadline",L("Recorded deadline","记录的校方截止日","記錄的校方截止日")],
      ["target",L("My target","个人目标日","個人目標日")],
      ["cost",L("My annual estimate","个人年度净支出估算","個人年度淨支出估算")],
    ].filter(([key])=>rows.some(x=>x[key])||["location","type","degree"].includes(key));
    const same=key=>rows.every(x=>x[key]===rows[0][key]);
    const missing=L("To check","待核实","待核實");
    const differentCurrency=new Set(rows.filter(x=>x.cost).map(x=>plans.currency(x.school))).size>1;
    return `<section class="card comparison-table" aria-labelledby="matrix-heading">
      <header class="up-between"><h2 id="matrix-heading">${L("At a glance","并排比较","並排比較")}</h2>
      ${data.some(([k])=>same(k))?`<label class="diff-options"><input type="checkbox" data-show-differences>${L("Differences only","只看差异","只看差異")}</label>`:""}</header>
      <table class="matrix-${rows.length}" aria-labelledby="matrix-heading">
        <thead><tr><th scope="col">${L("Criteria","比较项","比較項目")}</th>
          ${rows.map(({school})=>`<th scope="col"><button class="text-link" type="button" data-action="school-detail" data-school="${escaped(school.id)}">${escaped(school.shortName||school.name)}</button></th>`).join("")}</tr></thead>
        <tbody>${data.map(([k,title])=>`<tr${same(k)?' data-same=""':""}><th scope="row">${escaped(title)}</th>
          ${rows.map(x=>`<td>${x[k]?escaped(x[k]):`<span class="matrix-missing">${missing}</span>`}</td>`).join("")}</tr>`).join("")}
        </tbody>
      </table>
      ${data.every(([k])=>same(k))?`<p class="note" data-no-differences hidden>${L("No differences in the recorded details.","已记录的资料没有可见差异。","已記錄的資料沒有可見差異。")}</p>`:""}
      ${differentCurrency?`<p class="note">${L("The estimates use different currencies. Check exchange rates before comparing totals.","估算使用不同币种，请先核对汇率再比较金额。","估算使用不同幣別，請先核對匯率再比較金額。")}</p>`:""}
    </section>`;
  }

  function schoolCard(school, majorNames, context) {
    const links = window.UniPathSchoolResources.get(school.id);
    const fields = school.majorIds.map(id => majorNames.get(id)).filter(Boolean);
    const list = new Intl.ListFormat(i18n.locale, { type: "conjunction" });
    const unknown = localize("Not recorded", "暂无资料", "暫無資料");
    const facts = [[label("subjects"), fields.length ? list.format(fields) : unknown]];
    return `<article class="card panel compare-card" aria-labelledby="compare-school-${escaped(school.id)}">
      <h2 id="compare-school-${escaped(school.id)}">${escaped(school.name)}</h2>
      ${context.planSummary(school)}
      ${context.programMarkup(school)}
      <dl class="compare-facts">${facts.map(([term, value]) => `
        <div><dt>${escaped(term)}</dt><dd>${escaped(value)}</dd></div>
      `).join("")}</dl>
      <div class="button-row compare-actions">
        ${context.saveButton(school.id)}
        <button type="button" class="button button-quiet" data-action="school-detail" data-school="${escaped(school.id)}">${escaped(t("View details"))}</button>
        <button type="button" class="button button-quiet" data-action="plan-school" data-school="${escaped(school.id)}">${escaped(t("Open checklist"))}</button>
      </div>
      <ul class="compare-links">
        ${officialLink(t("Official admissions"), school.admissionsUrl)}
        ${school.website && school.website !== school.admissionsUrl ? officialLink(localize("University website", "学校官网", "學校官網"), school.website) : ""}
        ${officialLink(label("programs"), links?.programsUrl)}
        ${officialLink(label("costs"), links?.costsUrl)}
        ${officialLink(t("Financial aid"), school.aidUrl)}
        ${officialLink(links?.internationalLabel || label("international"), links?.internationalUrl)}
      </ul>
    </article>`;
  }

  function resultsMarkup(schools, selected, context) {
    if (selected.length < minimum) return `<p class="card panel compare-empty">${escaped(label("selectionEmpty"))}</p>`;
    const majorNames = new Map(catalog.majors.map(major => [major.id, major.name]));
    const chosen=selected.map(id=>schools.find(s=>s.id===id)).filter(Boolean);
    return `${matrix(chosen,context)}
    ${context.coach ? `<details class="card panel compare-coach"><summary>${localize("Weigh these choices with Qwen","和 Qwen 一起分析这几所学校","和 Qwen 一起分析這幾所院校")}</summary>${context.coach()}</details>` : ""}
    <div class="compare-grid">${chosen
      .map(school => schoolCard(school, majorNames, context))
      .join("")}</div>`;
  }

  function render(savedIds, context) {
    const schools = getSchools(savedIds);
    const heading = `<div class="page-head compare-heading">
      <div><h1>${escaped(t("Compare schools"))}</h1><p>${escaped(label("introduction"))}</p></div>
      <a class="button button-outline" href="#schools">${escaped(t("Find schools"))}</a>
    </div>`;
    if (schools.length < minimum) return `${heading}<p class="card panel compare-empty">${escaped(label("savedEmpty"))}</p>`;
    const selected = selectedIds(schools);
    return `${heading}
      <section class="card panel compare-panel" aria-labelledby="compare-pick-heading">
        <h2 id="compare-pick-heading">${escaped(label("choose"))}</h2>
        <div class="compare-picks" role="group" aria-labelledby="compare-pick-heading" aria-describedby="compare-status">
          ${schools.map(school => {
            const checked = selected.includes(school.id);
            return `<label class="compare-pick"><input type="checkbox" name="compare-school" value="${escaped(school.id)}"${checked ? " checked" : selected.length === maximum ? " disabled" : ""}><span>${escaped(school.shortName)}</span></label>`;
          }).join("")}
        </div>
        <p class="compare-status" id="compare-status" role="status" aria-atomic="true">${escaped(selectionStatus(selected.length))}</p>
      </section>
      <div class="compare-results" id="compare-results">${resultsMarkup(schools, selected, context)}</div>`;
  }

  function mount(root, savedIds, context) {
    const picks = root.querySelector(".compare-picks");
    if (!picks) return;
    const results = root.querySelector("#compare-results");
    const status = root.querySelector("#compare-status");
    results.addEventListener("change",event=>{
      const toggle=event.target;
      if(!toggle.matches("[data-show-differences]"))return;
      for(const row of results.querySelectorAll("[data-same]"))row.hidden=toggle.checked;
      const note=results.querySelector("[data-no-differences]");
      if(note)note.hidden=!toggle.checked;
    });
    const schools = getSchools(savedIds);

    picks.addEventListener("change", ({ target }) => {
      if (!target.matches('input[name="compare-school"]')) return;
      const options = Array.from(picks.querySelectorAll('input[name="compare-school"]'));
      const checked = options.filter(option => option.checked).map(option => option.value);
      if (checked.length > maximum) {
        target.checked = false;
        return;
      }
      selection = checked;
      options.forEach(option => { option.disabled = checked.length === maximum && !option.checked; });
      status.textContent = selectionStatus(checked.length);
      results.innerHTML = resultsMarkup(schools, checked, context);
      window.UniPathSelects.mount(results);
    });
  }

  function current(savedIds) {
    const schools = getSchools(savedIds);
    const chosen = selectedIds(schools);
    return chosen.map(id=>schools.find(school=>school.id===id)).filter(Boolean);
  }

  window.UniPathComparison = { render, mount, current, staged, pick, reset, retain, maximum };
})();
