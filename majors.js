(() => {
  "use strict";
  const W = window.UniPathWorkspace;
  const F = window.UniPathFacts;
  const {localize:L, t} = window.UniPathI18n;
  const topics = window.UniPathSubjects;
  const art = window.UniPathSubjectArt;
  const topic = id => topics.find(x=>x.id === id);
  const label = x => L(...x.name);
  const interests = {
    code:["Write code","写程序","寫程式","programming coding computers software website app 编程 編程 电脑 電腦 代码 代碼"],
    build:["Build a prototype","动手搭建","動手搭建","building making machines robotics robot hands-on 搭建 机械 機械 机器人 機器人"],
    design:["Design something","做设计","做設計","art drawing visual creative sketch 艺术 藝術 设计 設計 画画 畫畫"],
    research:["Investigate a question","做研究","做研究","science experiment discover research 科研 实验 實驗 研究"],
    people:["Listen to people","理解他人","理解他人","friends empathy community interview people 同学 同學 交流 社区 社區"],
    field:["Explore outdoors","户外观察","戶外觀察","nature environment outdoor travel wildlife 自然 环境 環境 户外 戶外"],
    data:["Analyze data","分析数据","分析數據","charts analytics statistics data 数据 數據 数据分析 數據分析"],
    puzzles:["Solve puzzles","推理解谜","推理解謎","logic reasoning puzzle problem solving 推理 解谜 解謎 逻辑 邏輯"],
    math:["Work with numbers","数学思考","數學思考","maths mathematics numbers equations calculus 数学 數學"],
    sound:["Work with sound","玩声音","玩聲音","music audio sound singing 音乐 音樂 声音 聲音"],
    physics:["Explain motion","理解物理","理解物理","physics motion energy 物理 力学 力學"],
    games:["Make games","做游戏","做遊戲","gaming games game 游戏 遊戲"],
    care:["Support others","照顾他人","照顧他人","care health medicine helping nursing 医疗 醫療 医学 醫學 健康 帮助 幫助"],
    money:["Understand markets","理解市场","理解市場","money finance business economics market 金融 商业 商業 经济 經濟"],
    write:["Tell a story","写故事","寫故事","writing stories storytelling script writer 写作 寫作 故事"],
    read:["Interpret texts","阅读分析","閱讀分析","literature reading languages history books 阅读 閱讀 文学 文學 历史 歷史"],
    lead:["Organize a team","带领团队","帶領團隊","organize leadership manage management teamwork 领导 領導 团队 團隊 管理"],
    debate:["Debate ideas","讨论观点","討論觀點","politics debating arguments debate law MUN 思辨 辩论 辯論 法律 政治"],
  };
  const questions = [
    ["How would you spend a free afternoon?","自由的下午，你会怎么过？","自由的下午，你會怎樣過？"],
    ["Which kind of problem feels fun?","你喜欢琢磨哪种问题？","你喜歡琢磨哪種問題？"],
    ["What would you like to contribute?","在一个团队里，你想做什么？","在一個團隊裏，你想做甚麼？"],
  ];
  const tags = Object.keys(interests);
  const norm = str => W.clean(str).replace(/[–—-]/g," ").trim();
  const tokens = input => norm(input).split(/[\s,、，。+\/]+/u).filter(Boolean);
  const reverse = new Map(topics.map(x=>[x.id, norm([...x.name,x.alias || "",...x.study,...x.career].join(" "))]));
  function matches(haystack,word) {
    if (!word) return false;
    if (/^[a-z0-9]+$/.test(word)) return haystack.split(/[^a-z0-9]+/u).includes(word);
    return haystack.includes(word);
  }
  function rank(state, query) {
    const q = norm(query);
    const terms = tokens(q);
    const detected = tags.filter(key => {
      const words = norm([key,...interests[key]].join(" "));
      return terms.some(w=>matches(words,w)) || interests[key].slice(1,3).some(w=>q.includes(w)) ||
        interests[key][3].split(" ").some(w=>/\p{Script=Han}/u.test(w) && w.length>=2 && q.includes(w));
    });
    const choices = new Set([...state.quiz,...detected]);
    // At an equal rank, alternate fields so a new student sees different kinds of work.
    const counts = new Map();
    const items = topics.map((s,index)=>{
      const shared = s.tags.filter(tag=>choices.has(tag));
      const nameMatch = q && s.name.some(title=>norm(title) === q);
      const starts = q && s.name.some(title=>norm(title).startsWith(q));
      const direct = q && (s.name.some(title=>norm(title).includes(q)) || matches(norm(s.alias),q));
      const broad = state.profile.major === s.area;
      const targeted=state.profile.targetSubjects?.includes(s.id);
      const textMatch = terms.filter(term=>matches(reverse.get(s.id),term)).length;
      const score = (targeted?15:0) + (nameMatch ? 100 : starts ? 52 : direct ? 35 : 0) + textMatch*6 + shared.length*5 + (broad ? 3 : 0) + (state.savedMajors.includes(s.id) ? 1 : 0);
      const group = score+"|"+s.area;
      const turn = counts.get(group) || 0;
      counts.set(group,turn+1);
      return {s, shared, direct, broad, targeted, textMatch, score, index, turn, typed:!q || direct || starts || textMatch || s.tags.some(tag=>detected.includes(tag))};
    });
    return items.sort((a,b)=>b.score-a.score || a.turn-b.turn || a.index-b.index);
  }
  function create(ui) {
    const {btn,e,main,selectField,notify,open,dialog} = ui;
    const state = () => ui.state;
    let limit = 12, area = "", savedOnly = false, compare = [], query = state().interests, chosen = [];
    let previousBrowse=null;
    let aiIds=[],aiController=null,aiMessage="";
    const titles = () => ui.majorNames();
    const preferred = () => titles()[state().profile.major] || "";
    function reasons(result) {
      if (!result) return [];
      return [
        result.targeted && L("Your target subject","意向专业","意向專業"),
        result.direct && L("Search match","搜索词匹配","搜尋詞相符"),
        result.broad && !result.targeted && L("Matches your profile","符合档案偏好","符合檔案偏好"),
        ...result.shared.map(key=>L(...interests[key])),
      ].filter(Boolean);
    }
    function startingProjects() {
      const results = rank(state(),query);
      const hasPreferences = results.some(x=>x.score);
      const first = hasPreferences ? results.filter(r=>r.score>0) :
        ["computer-science","architecture","marine-biology"].map(id=>results.find(r=>r.s.id===id));
      const picks = [...new Set([...first,...results])].slice(0,3);
      return `<section class="section up-discover"><div class="section-head">
          <h2>${L("Which project would you try?","你想试做哪个项目？","你想試做哪個項目？")}</h2>
          ${btn("quiz",L("Take a short quiz","兴趣测评","興趣測評"),{},"outline")}</div>
          <div class="up-projects">${picks.map(({s})=>`<button type="button" class="card up-project" data-action="topic-detail" data-topic="${s.id}">
            ${art(s,{project:true})}<span class="up-project-title">${e(label(s))}${window.UniPathIcons.draw(window.UniPathIcons.bySubject[s.id],18)}</span>
            <span class="up-project-task">${e(L(...s.project))}${L(".","。","。")}</span>
          </button>`).join("")}</div>
        </section>`;
    }
    function links(s) {
      const links = [];
      for (const school of window.Admissions.schools) {
        // Global directory records have no program examples or completion history to match.
        if (school.worldDirectory) continue;
        const {example,record} = F.evidenceForTopic(school.id,s);
        if (example || record) links.push({school,example,record});
      }
      return links.sort((a,b)=>Number(!!b.example)-Number(!!a.example) || Number(state().saved.includes(b.school.id))-Number(state().saved.includes(a.school.id)));
    }
    function follow(s) {
      const choices = links(s);
      const samples = choices.filter(x=>x.example);
      const covered = choices.length>0;
      return `<section class="up-related"><h3>${L("Where could I study this?","可以去哪里学？","可以去哪裏學？")}</h3>
        <p class="note">${samples.length ? L("Schools with related examples","有相关项目示例的学校","有相關課程示例的院校")+" · "+samples.length :
          L("No current example in our sample. Check the official degree directories.","当前样本未覆盖此方向的在招项目，请查阅学校官网目录。","目前樣本未涵蓋此方向的招生課程，請查閱學校官網目錄。")}
          ${covered ? " · "+L("Other historical matches","其他历史匹配","其他歷史配對")+" "+(choices.length-samples.length) : ""}</p>
        ${choices.slice(0,3).map(x=>`<button type="button" class="up-mini-link" data-action="school-detail" data-school="${x.school.id}"><b>${e(x.school.shortName)}</b><span>${e(x.example?.title || L("Historical field","历史学科","歷史學科")+" · "+x.record.label)} ↗</span></button>`).join("")}
        <div class="button-row">${btn("topic-schools",covered ? L("Find related schools","查看相关学校","查看相關院校") : L("Browse all schools","查看所有学校","查看所有院校"),{topic:covered?s.id:""},"dark")}</div>
      </section>`;
    }
    const titleMap = () => ({
      concept:L("What it studies","研究什么","研究甚麼"),
      study:L("What you’ll learn","会学什么","會學甚麼"),
      project:L("A project to try","可以试做的项目","可以試做的項目"),
      career:L("Possible careers","毕业方向","畢業方向"),
      challenge:L("The hard part","主要难点","主要難點"),
    });
    function overview(s, full) {
      return `<dl class="up-topic-data">${Object.entries(titleMap()).filter(([key])=>full || ["study","career"].includes(key)).map(([key,title])=>
        `<div><dt>${title}</dt><dd>${e(L(...s[key]))}</dd></div>`).join("")}</dl>`;
    }
    function pill(s, action, on, yes, no) {
      return `<button type="button" class="up-choice" aria-pressed="${on}" data-action="${action}" data-topic="${s.id}">${on ? "✓ "+yes : no}</button>`;
    }
    function toggles(s) {
      const targeted = (state().profile.targetSubjects || []).includes(s.id);
      return `<div class="up-meta">${pill(s,"like-topic",state().savedMajors.includes(s.id),t("Saved"),L("Save","收藏","收藏"))}
        ${pill(s,"target-topic",targeted,L("In profile","已设为意向","已設為意向"),L("Set as target","设为意向","設為意向"))}
        ${pill(s,"compare-topic",compare.includes(s.id),L("Comparing","已加入对比","已加入比較"),L("Compare","对比","比較"))}</div>`;
    }
    function detail(id) {
      const s = topic(id);
      if (!s) return;
      const why = reasons(rank(state(),query).find(v=>v.s.id===id));
      open({type:"topic",id},label(s),`${art(s)}
        <p class="up-caption">${e(titles()[s.area])} · ${e(s.name[0])}</p>
        ${why.length ? `<p class="up-match">${e(why.join(" · "))}</p>` : ""}
        ${overview(s,true)}
        <p class="note">${L("Illustrative curriculum and paths. Regulated careers may require further study or a license.","课程和职业仅为示例，部分职业另需深造或执业资格。","課程及職業僅為示例，部分職業另需深造或執業資格。")}</p>
        ${toggles(s)}${follow(s)}`);
    }

    function quiz() {
      chosen = [...state().quiz];
      open({type:"quiz"},L("Find a starting point","找一个探索起点","尋找探索起點"),`
        <p class="note">${L("Choose what sounds like you. Skip any group. These answers are for exploration only.","勾选感兴趣的选项，任意一组都能跳过。结果只用于探索。","勾選感興趣的選項，任何一組都可略過。結果只供探索。")}</p>
        ${questions.map((q,i)=>`<section class="up-question"><h3>${i+1} · ${L(...q)}</h3>
          <div class="up-meta">${tags.slice(i*6,i*6+6).map(k=>`<button class="up-choice" type="button" data-action="quiz-choice" data-key="${k}" aria-pressed="${chosen.includes(k)}">${L(...interests[k])}</button>`).join("")}</div>
        </section>`).join("")}
        <div class="button-row">${btn("quiz-save",L("Show recommendations","查看推荐","查看推薦"),{},"dark")}${btn("quiz-clear",L("Clear","清空","清除"))}</div>`);
    }
    function customForm(id) {
      const mix = state().customMajors.find(x=>x.id===id);
      const options = Object.fromEntries([...topics].sort((a,b)=>label(a).localeCompare(label(b),window.UniPathI18n.locale)).map(x=>[x.id,label(x)]));
      open({type:"mix",id:mix?.id},L("Create your own direction","自定义专业方向","自訂專業方向"),`
        <p class="note">${L("Combine two to four interests and name the idea. UniPath will look up related programs separately. The name is your own idea, not an awarded degree.","组合 2 至 4 个兴趣并命名。系统会分别匹配相关项目。自定义名称只代表你的想法，不代表学校开设的学位。","組合 2 至 4 個興趣並命名。系統會分別配對相關課程。自訂名稱只代表你的想法，不代表學校開設的學位。")}</p>
        <form class="up-stack" id="up-mix">
          <label class="field"><span>${L("My direction","我的方向","我的方向")}</span>
            <input maxlength="80" name="title" value="${e(mix?.name)}" required placeholder="${L("e.g. Designing tools for musicians","例如，为音乐人设计工具","例如，為音樂人設計工具")}"></label>
          <div class="form-grid">${[0,1,2,3].map(i=>selectField("topic"+i,L("Interest","兴趣","興趣")+" "+(i+1),options,(mix?.topics || compare)[i] || "",L("Choose a field","选择方向","選擇方向"))).join("")}</div>
          <label class="field"><span>${L("What do you want to explore?","想探索什么？","想探索甚麼？")}</span>
            <textarea name="note" rows="3" maxlength="400">${e(mix?.note)}</textarea></label>
          <p class="error note" id="mix-validation" role="alert"></p>
          <div class="button-row"><button type="submit" class="button button-dark">${L("Save direction","保存方向","儲存方向")}</button>
          ${mix?btn("delete-mix",L("Delete","删除","刪除"),{mix:id}):""}</div>
        </form>`);
    }
    function saveMix(form) {
      const data = new FormData(form);
      const ids = [...new Set([0,1,2,3].map(i=>data.get("topic"+i)).filter(topic))];
      const name = data.get("title").trim();
      if (!name || ids.length < 2) {
        form.querySelector("#mix-validation").textContent = L("Add a name and two different fields.","需要名称和两个不同的方向。","需要名稱及兩個不同的方向。");
        return;
      }
      const existing = state().customMajors.find(x=>x.id===ui.context.id);
      const mix = { id:existing?.id || W.idFor("mix"), name, topics:ids, note:data.get("note") };
      if (existing) Object.assign(existing,mix); else state().customMajors.push(mix);
      ui.save(); ui.render(); viewMix(mix.id);
    }
    function viewMix(id) {
      const mix = state().customMajors.find(x=>x.id===id);
      if (!mix) return;
      open({type:"view-mix",id},mix.name,`<p class="note">${L("Your interdisciplinary idea","你的跨学科兴趣","你的跨學科興趣")}</p>
        <p>${e(mix.note)}</p><div class="button-row">${btn("edit-mix",t("Edit"),{mix:id})}
          ${btn("mix-schools",L("See related schools","查看相关学校","查看相關院校"),{mix:id},"outline")}</div>
        ${mix.topics.map(topic).filter(Boolean).map(s=>`<details class="up-fold"><summary>${e(label(s))}</summary><p>${e(L(...s.project))}</p>${follow(s)}</details>`).join("")}`);
    }

    function page() {
      const s = state();
      return `${ui.header("majors",L("Explore what you’d learn, the work you’d do and where it could take you.","从课程、实际项目和毕业方向了解一个专业。","從課程、實際項目和畢業方向了解一個專業。"))}
        <section class="card panel up-find-topics">
          <form id="subject-search" class="up-search-topics">
            <label class="field"><span>${t("What are you interested in?")}</span>
              <input id="major-interests" type="search" enterkeyhint="search" maxlength="200" autocomplete="off" value="${e(query)}" placeholder="${t("Try coding, debate, design, or biology")}" aria-describedby="major-feedback">
            </label>
            ${selectField("topic-area","Academic area",titles(),area,L("Any area","不限方向","不限方向"))}
            <span id="subject-action">${subjectAction()}</span>
          </form>
          <div id="major-feedback" role="status" class="query-meta"></div>
          <div class="up-between">
            <div class="up-meta">
              ${btn("quiz",L("Interest quiz","兴趣测评","興趣測評"),{},"outline")}
              ${preferred()?`<span class="up-status">${L("Profile","档案","檔案")} · ${e(preferred())}</span>`:""}
              ${s.quiz.filter(k=>interests[k]).map(k=>btn("quiz-remove",L(...interests[k])+" ×",{key:k},"outline")).join("")}
              ${btn("edit-mix",L("+ Create a direction","＋ 自定义方向","＋ 自訂方向"))}
              ${s.customMajors.map(x=>btn("view-mix",x.name,{mix:x.id},"outline")).join("")}
            </div>
            <button type="button" class="up-choice" data-action="saved-topics" aria-pressed="${savedOnly}">${t("Saved only")} · ${s.savedMajors.length}</button>
          </div>
          ${ui.canConnect ? `<button class="subject-converse" type="button" data-action="ask-about-majors">
            ${window.UniPathIcons.draw("messages-square",18)}
            ${L("Discuss these majors with Qwen","和 Qwen 聊聊这些专业","和 Qwen 討論這些專業")}</button>`:""}
        </section>
        <div id="topic-compare"></div>
        <div class="result-head" id="major-count" aria-live="polite"></div>
        <div id="major-results" class="up-topic-grid"></div>`;
    }
    function ranked() {
      const current=rank(state(),query);
      if(!aiIds.length)return current;
      return current.sort((a,b)=>{
        const ai=aiIds.indexOf(a.s.id),bi=aiIds.indexOf(b.s.id);
        return (ai<0?100:ai)-(bi<0?100:bi);
      });
    }
    function filteredRows(current){
      const filtered=current.filter(r=>(!area||r.s.area===area)&&(!savedOnly||state().savedMajors.includes(r.s.id)));
      const matching=filtered.filter(r=>aiIds.length?aiIds.includes(r.s.id):r.typed);
      return {results:matching.length?matching:filtered,matching};
    }
    function choices(question=""){
      const current=ranked();
      const visible=filteredRows(current).results.slice(0,6);
      if(/前[两兩二2三3]|first (?:two|2|three|3)|列出的|[这這]些[专專][业業]/i.test(question))return visible;
      const mentioned=question ? current.filter(r=>r.s.name.some(v=>norm(question).includes(norm(v)))):[];
      const ids=[...new Set([...mentioned.map(r=>r.s.id),...compare,...aiIds])];
      return ids.length ? ids.slice(0,6).map(id=>current.find(r=>r.s.id===id)).filter(Boolean):
        visible;
    }
    function modelData(question="") {
      const selected=choices(question);
      return {interests:query,quiz:state().quiz.filter(k=>interests[k]).map(k=>L(...interests[k])),profileSubject:preferred() || undefined,
        directions:selected.filter(Boolean).map(r=>({name:label(r.s),study:L(...r.s.study),try:L(...r.s.project),difficulty:L(...r.s.challenge),matches:reasons(r)}))};
    }
    function subjectAction(){
      return aiController?btn("stop-subjects",L("Stop","停止","停止"),{},"outline"):
        `<button class="button button-dark" type="submit">${ui.searchOnline()?L("AI search","AI 搜索","AI 搜尋"):L("Search","搜索","搜尋")}</button>`;
    }
    function stop(){
      if(!aiController)return;
      aiController.abort();aiController=null;aiMessage="";
    }
    function connection(){
      const target=main.querySelector("#subject-action");
      if(target)target.innerHTML=subjectAction();
      searchStatus();
    }
    function searchStatus(){
      const action=main.querySelector("#subject-action"),box=main.querySelector("#major-feedback");
      if(!box||!action)return;
      if(Boolean(action.querySelector('[data-action="stop-subjects"]'))!==!!aiController)action.innerHTML=subjectAction();
      box.innerHTML=aiController?`<span>${L("Finding majors…","正在匹配专业…","正在配對專業…")}</span>`:aiIds.length?
        `<span><b>Qwen</b> · ${L("Matched to your interests","按你的兴趣匹配","按你的興趣配對")}</span>${btn("all-subjects",L("Show all","查看全部","查看全部"))}`:
        e(aiMessage || (ui.searchOnline()?L("AI search sends only your phrase.","AI 搜索仅发送输入的这句话。","AI 搜尋只傳送你輸入的這句話。"):""));
    }
    async function search(){
      const phrase=query.trim();
      if(!phrase){main.querySelector("#major-interests")?.focus();return;}
      stop();aiIds=[];aiMessage="";
      if(!ui.searchOnline()){update();return;}
      const ctrl=aiController=new AbortController();
      const t=setTimeout(()=>ctrl.abort(),22000);
      searchStatus();
      try{
        if(!ui.connected()&&!await ui.prepareModel())throw new Error("offline");
        const result=await ui.fast("subjects",{request:phrase},ctrl.signal);
        if(ctrl!==aiController||ctrl.signal.aborted||ui.page()!=="majors")return;
        const direct=topics.find(s=>s.name.some(n=>norm(n)===norm(phrase)));
        const eligible=id=>topic(id)&&(!area||topic(id).area===area)&&(!savedOnly||state().savedMajors.includes(id));
        aiIds=[...new Set([direct?.id,...(result.ids||[])].filter(eligible))].slice(0,5);
        if(!aiIds.length)aiMessage=L("No AI matches in these filters. Showing local results.","当前筛选下没有 AI 匹配，显示本地结果。","現有篩選下沒有 AI 配對，顯示本機結果。");
      }catch(error){
        if(ctrl===aiController)aiMessage=ui.serviceError(ctrl.signal.aborted?new Error("timeout"):error)+" "+
          L("Local results shown.","已显示本地结果。","已顯示本機結果。");
      }finally{
        clearTimeout(t);
        if(ctrl===aiController){aiController=null;update();ui.refresh("majors");}
      }
    }
    function update() {
      const grid = main.querySelector("#major-results");
      if (!grid) return;
      const s = state();
      searchStatus();
      const {results,matching}=filteredRows(ranked());
      const count = main.querySelector("#major-count");
      count.innerHTML = `<strong>${results.length} ${L("directions","个方向","個方向")}</strong><span class="note">${aiIds.length?L("Qwen matches from the major directory","Qwen 从专业目录中匹配","Qwen 從專業目錄配對"):query && !matching.length ?
        L("No direct match. Browse the collection or create your own direction.","没有直接匹配，先展示目录。也可以自定义方向。","沒有直接配對，先顯示目錄。也可以自訂方向。") :
        L("Ranked by interests and your preferred subject","按兴趣和档案偏好排序","按興趣及檔案偏好排序")}</span>`;
      const compareBar = main.querySelector("#topic-compare");
      compareBar.innerHTML = compare.length ? `<div class="up-between up-compare-bar">
        <div class="up-meta">${compare.map(id=>btn("compare-topic",label(topic(id))+" ×",{topic:id})).join("")}</div>
        ${compare.length >= 2 ? btn("show-topics",L("Compare","并排比较","並排比較")+" · "+compare.length,{},"dark") :
          `<span class="note">${L("Select one or two more.","再选一到两个方向。","再選一至兩個方向。")}</span>`}</div>`:"";
      grid.innerHTML = results.slice(0,limit).map(r=>{
        const item = r.s;
        const why = reasons(r);
        return `<article class="card up-topic">
          <button class="up-topic-head" type="button" data-action="topic-detail" data-topic="${item.id}">
            ${art(item)}<span class="topic-heading"><span class="up-topic-title">${e(label(item))}</span>
              ${titles()[item.area]!==label(item)?`<span class="up-caption">${e(titles()[item.area])}</span>`:""}</span>
          </button>
          <div class="up-topic-body">
            ${why.length ? `<p class="up-match">${e(why.join(" · "))}</p>` : ""}
            <p>${e(L(...item.concept))}${L(".","。","。")}</p>
            ${overview(item,false)}
            <details><summary>${L("Try it & see the challenge","试做项目与难点","試做項目及難點")}</summary>
              <p>${e(L(...item.project))}</p><p><b>${titleMap().challenge}</b> · ${e(L(...item.challenge))}</p></details>
            <div class="up-between up-topic-foot">${toggles(item)}
              <div class="topic-options">${btn("topic-detail",L("Details","详情","詳情"),{topic:item.id})}
              ${btn("browse-topic",L("Find schools","查院校","查院校"),{topic:item.id},"quiet",L("Find schools for ","查找相关院校 · ","查找相關院校 · ")+label(item))}</div></div>
          </div>
        </article>`;
      }).join("") || `<p class="note">${L("No saved directions here. Save an interesting one to find it again.","还没有收藏这个领域的方向。","尚未收藏這個領域的方向。")}</p>`;
      if (limit < results.length) grid.insertAdjacentHTML("beforeend",`<div class="up-more">${btn("more-topics",L("Show more","显示更多","顯示更多"),{},"outline")}</div>`);
    }

    function showComparison() {
      open({type:"topic-compare"},L("Compare directions","比较方向","比較方向"),`<div class="up-topic-compare">${compare.map(topic).map(s=>`<article>
          ${art(s)}<h3>${e(label(s))}</h3>${overview(s,true)}
          ${btn("topic-detail",t("View details"),{topic:s.id},"outline")}
        </article>`).join("")}</div><div class="button-row">${btn("edit-mix",L("Combine these interests","组合这些兴趣","組合這些興趣"),{},"dark")}</div>`);
    }
    function refresh() { limit = 12; ui.render(); }
    function change(field) {
      if (field.name !== "topic-area") return false;
      stop();aiIds=[];aiMessage="";
      area = field.value;
      limit = 12; update(); ui.refresh("majors");
      return true;
    }
    function input(field) {
      if (field.id !== "major-interests") return false;
      stop();aiIds=[];aiMessage="";
      query = field.value;
      limit = 12; update(); ui.refresh("majors");
      return true;
    }
    const actions = {
      "stop-subjects":()=>{stop();searchStatus();},
      "all-subjects":()=>{stop();aiIds=[];query=area="";savedOnly=false;previousBrowse=null;aiMessage="";refresh();},
      "ask-about-majors":()=>ui.openAssistant({mode:"chat"}),
      "topic-detail":b=>detail(b.dataset.topic),
      "like-topic":b=>{
        const s = state(), id = b.dataset.topic;
        const saved = !s.savedMajors.includes(id);
        s.savedMajors = saved?[...s.savedMajors,id]:s.savedMajors.filter(k=>k!==id);
        const inDialog = dialog.open && dialog.contains(b);
        ui.save(); ui.render();
        if (inDialog) { detail(id); dialog.querySelector(`[data-action="like-topic"][data-topic="${id}"]`)?.focus(); }
        else main.querySelector(`#major-results [data-action="like-topic"][data-topic="${id}"]`)?.focus();
        notify(saved ? L("Saved to your directions.","已收藏这个方向。","已收藏這個方向。") : L("Removed from saved directions.","已取消收藏。","已取消收藏。"));
      },
      "target-topic":b=>{
        const s = state(), id = b.dataset.topic;
        const list = Array.isArray(s.profile.targetSubjects) ? [...s.profile.targetSubjects] : [];
        const has = list.includes(id);
        if (!has && list.length >= 6) {
          notify(L("You can select up to 6 target subjects in your profile.","档案中最多设置 6 个意向专业。","檔案中最多設定 6 個意向專業。"));
          return;
        }
        s.profile.targetSubjects = has ? list.filter(k => k !== id) : [...list, id];
        const inDialog = dialog.open && dialog.contains(b);
        ui.save(); ui.render();
        if (inDialog) { detail(id); dialog.querySelector(`[data-action="target-topic"][data-topic="${id}"]`)?.focus(); }
        else main.querySelector(`#major-results [data-action="target-topic"][data-topic="${id}"]`)?.focus();
        notify(has ? L("Removed from profile target subjects.","已从档案意向专业中移除。","已從檔案意向專業中移除。")
          : L("Added to profile target subjects. School rankings updated.","已设为档案意向专业，选校推荐已更新。","已設為檔案意向專業，選校推薦已更新。"));
      },
      "compare-topic":b=>{
        const id = b.dataset.topic;
        const fromBar = Boolean(b.closest("#topic-compare"));
        if (compare.includes(id)) compare = compare.filter(k=>k!==id);
        else if (compare.length < 3) compare.push(id);
        else {notify(L("Compare up to three directions. Remove one first.","最多比较三个方向，请先移除一个。","最多比較三個方向，請先移除一個。")); return;}
        if (dialog.open) dialog.close();
        if (ui.page() !== "majors") ui.go("majors");
        else {
          update(); ui.refresh("majors");
          (fromBar ? main.querySelector('#topic-compare [data-action="compare-topic"], #topic-compare [data-action="show-topics"]') :
            main.querySelector(`#major-results [data-action="compare-topic"][data-topic="${id}"]`))?.focus({preventScroll:true});
        }
      },
      "show-topics":showComparison,
      "more-topics":()=>{limit+=12;update();},
      "browse-topic":b=>{
        const subject=topic(b.dataset.topic);
        if(!subject)return;
        ui.explore([subject.id]);
      },
      "saved-topics":()=>{
        stop();
        if(!savedOnly){
          previousBrowse={area,query,ids:[...aiIds],limit};
          area=query="";aiIds=[];limit=12;
        }else if(previousBrowse){
          area=previousBrowse.area;query=previousBrowse.query;
          aiIds=previousBrowse.ids;limit=previousBrowse.limit;
          previousBrowse=null;
        }
        aiMessage="";savedOnly=!savedOnly;ui.render();
        main.querySelector('[data-action="saved-topics"]')?.focus({preventScroll:true});
      },
      quiz,
      "quiz-choice":b=>{
        const key = b.dataset.key;
        chosen = chosen.includes(key)?chosen.filter(k=>k!==key):[...chosen,key];
        b.setAttribute("aria-pressed",String(chosen.includes(key)));
      },
      "quiz-remove":b=>{ state().quiz = state().quiz.filter(x=>x!==b.dataset.key);ui.save();refresh(); },
      "quiz-save":()=>{
        stop();aiIds=[];
        previousBrowse=null;state().quiz = [...chosen]; query = ""; area = ""; savedOnly = false;
        ui.save(); dialog.close();
        if (ui.page() !== "majors") ui.go("majors");
        else refresh();
      },
      "quiz-clear":()=>{chosen=[];dialog.querySelectorAll(".up-choice").forEach(el=>el.setAttribute("aria-pressed","false"));},
      "edit-mix":b=>customForm(b.dataset.mix),
      "view-mix":b=>viewMix(b.dataset.mix),
      "delete-mix":b=>{
        if (!window.confirm(L("Delete this custom direction? Your applications will stay.","删除这个自定义方向？已建申请会保留。","刪除此自訂方向？已建申請會保留。"))) return;
        state().customMajors = state().customMajors.filter(x=>x.id!==b.dataset.mix);
        dialog.close();ui.save();refresh();
      },
      "topic-schools":b=>ui.explore([b.dataset.topic].filter(Boolean)),
      "mix-schools":b=>ui.explore(state().customMajors.find(x=>x.id === b.dataset.mix).topics),
    };
    return {page,startingProjects,update,actions,forms:{"up-mix":saveMix,"subject-search":()=>void search()},change,input,modelData,stop,choices,connection,
      reset(){ stop();previousBrowse=null;aiIds=[];aiMessage="";query=state().interests;area="";compare=[];savedOnly=false;limit=12; }};
  }
  window.UniPathMajors = {create,rank,topic,label};
})();
