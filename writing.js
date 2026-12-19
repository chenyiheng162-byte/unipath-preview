(() => {
  "use strict";
  const W = window.UniPathWorkspace;
  const { t, localize:L } = window.UniPathI18n;
  const coach = window.EssayCoach;

  function changes(before, after) {
    const split = s => s.match(/[\p{Script=Han}]|[\p{Script=Latin}\p{N}]+|\s+|./gu) || [];
    const a = split(before), b = split(after);
    let start = 0;
    while (start < a.length && a[start] === b[start]) start++;
    let x = a.length, y = b.length;
    while (x > start && y > start && a[x-1] === b[y-1]) {x--;y--;}
    const result = [];
    function push(type,text) {
      if (!text) return;
      if (result.at(-1)?.type === type) result.at(-1).text += text;
      else result.push({type,text});
    }
    push("same",a.slice(0,start).join(""));
    // Bound memory for long rewrites. Show the entire changed span in that case.
    if ((x-start+1)*(y-start+1) > 700000) {
      push("del",a.slice(start,x).join(""));
      push("ins",b.slice(start,y).join(""));
    } else {
      const lengths = Array.from({length:x-start+1},()=>new Uint16Array(y-start+1));
      for (let i=x-1;i>=start;i--) for (let j=y-1;j>=start;j--) {
        const row = lengths[i-start], next = lengths[i+1-start];
        row[j-start] = a[i] === b[j] ? 1+next[j+1-start] : Math.max(next[j-start],row[j+1-start]);
      }
      let i=start, j=start;
      while (i<x || j<y) {
        if (i<x && j<y && a[i] === b[j]) {push("same",a[i++]); j++;}
        else if (j===y || (i<x && lengths[i+1-start][j-start] >= lengths[i-start][j+1-start])) push("del",a[i++]);
        else push("ins",b[j++]);
      }
    }
    push("same",a.slice(x).join(""));
    return result;
  }

  function create(ui, planner) {
    const {e, btn, officialLink, selectField, main, dialog, notify, open} = ui;
    const state = () => ui.state;
    const active = () => W.currentEssay(state());
    const byId = id => state().essays.find(item => item.id === id);
    const kindName = kind => kind === "supplement" ? L("Supplement","补充文书","補充文書") : L("Personal statement","主文书","主文書");
    const name = item => item.title || kindName(item.kind)+" "+(state().essays.indexOf(item)+1);
    const targetLabels = item => item.links.map(id => W.appName(W.byId(state(),id)));
    const count = item => item.unit === "chars" ? Array.from(item.draft).length : coach.wordCount(item.draft);
    const countLabel = item => item.unit === "chars" ? L("characters","字符","字元") : L("words","词","詞");
    const notes = () => active().notes.split("\n").map(x=>x.trim()).filter(Boolean);
    let shared = new Set(), preview = "", running = null, warning = "", started = 0;
    function discard() {
      running?.abort();
      running = null;
      preview = warning = "";
    }
    function reset(all = false) { discard(); shared.clear(); ui.resetEssay(); if (all) removed = null; }
    function choose(id,scope) {
      const item = byId(id);
      if (!item) return;
      if (scope && item.links.includes(scope)) state().activeApplication=scope;
      else if (item.links.length===1) state().activeApplication=item.links[0];
      reset();
      state().activeEssay = id;
      if (dialog.open) dialog.close();
      ui.save();
      ui.go("essay");
    }
    function createDialog(options = {}) {
      const {edit, copy, application, supplement} = options;
      const src = edit || copy ? active() : null;
      const kind = supplement ? "supplement" : src?.kind || "main";
      const app = application && W.byId(state(),application);
      const links = app ? [app.id] : edit ? src.links : [];
      const apps = state().applications.filter(a => !a.archived || links.includes(a.id));
      const title = edit ? src.title : copy ? name(src)+" · "+L("Copy","副本","副本") : "";
      const official = app && window.Admissions.getSchool(app.schoolId)?.admissionsUrl;
      const guide = app && supplement && window.UniPathFacts.writing(app.schoolId);
      const heading = edit ? L("Essay details","文书设置","文書設定") : copy ? L("Make a separate copy","创建独立副本","建立獨立副本") :
        supplement ? L("New supplement","新建补充文书","新增補充文書") : L("New essay","新建文书","新增文書");
      open({type:"essay-info", edit, copy},heading,`
        <form class="up-stack" id="up-essay-info">
          <label class="field"><span>${L("Title","标题","標題")}</span><input name="title" maxlength="120" value="${e(title)}" placeholder="${e(kindName(kind))}"></label>
          ${selectField("kind",L("Essay type","文书类型","文書類型"),{main:kindName("main"),supplement:kindName("supplement")},kind)}
          ${apps.length ? `<fieldset class="up-links"><legend>${L("Link to applications","关联申请","連結申請")}</legend>
            <p class="note">${L("Leave empty for a free draft. Linked plans share the same essay and completion status. Make a copy before tailoring it.","不选即为自由草稿。关联申请共用这篇文书和完成状态。针对某校改写前，先创建副本。","不選即為自由草稿。連結的申請共用此篇文書及完成狀態。為特定院校改寫前，先建立副本。")}</p>
            ${apps.map(a => `<label class="up-check"><input type="checkbox" name="link" value="${a.id}" ${links.includes(a.id)?"checked":""}>${e(W.appName(a))}</label>`).join("")}</fieldset>` : ""}
          ${guide ? `<div class="up-entry">
            <p>${e(guide.detail)}</p>
            <p>${officialLink(L("See official prompts","查看官方题目","查看官方題目"),guide.source)}</p>
            <p class="note">${L("Topic shortcuts only. Paste the exact question below.","下列为选题标签，请在下方粘贴准确原题。","下列為選題標籤，請在下方貼上準確原題。")}</p>
            <div class="up-meta">${guide.topics.map((tag,i)=>btn("supplement-topic",(i+1)+" · "+tag,{tag:(i+1)+" · "+tag,limit:guide.limits?.[i]},"outline")).join("")}</div></div>`:""}
          <div class="form-grid"><label class="field"><span>${L("Limit, if specified","字数上限（如有）","字數上限（如有）")}</span>
            <input name="limit" type="number" min="1" max="20000" inputmode="numeric" value="${src?.limit || guide?.limit || ""}"></label>
          ${selectField("unit",L("Unit","单位","單位"),{words:L("Words","词","詞"),chars:L("Characters","字符","字元")},src?.unit || "words")}</div>
          <label class="field"><span>${t("Application prompt")}</span>
            <textarea name="prompt" dir="auto" maxlength="3000" rows="3" placeholder="${L("Paste the current prompt from your application portal.","从申请系统粘贴本轮原题。","從申請系統貼上本輪原題。")}">${e(src?.prompt)}</textarea>
          </label>
          <p class="note">${L("Verify the exact question, limit and AI rules before using an example.","请先核对原题、字数和学校的 AI 使用规定。","請先核對原題、字數和學校的 AI 使用規定。")} ${officialLink("Official admissions",official)}</p>
          <label class="field"><span>${L("Prompt source (optional)","题目来源（可选）","題目來源（選填）")}</span>
            <input name="source" type="url" pattern="https://.+" maxlength="1000" placeholder="https://" value="${e(src?.source || guide?.source)}"></label>
          <div class="button-row"><button type="submit" class="button button-dark">${edit ? L("Save changes","保存修改","儲存修改") : L("Start writing","开始写作","開始寫作")}</button>
          ${btn("close-dialog",t("Cancel"))}</div>
          ${edit && state().essays.length > 1 ? `<div class="up-danger">
            <p class="note">${L("Deleting removes the draft, outline and saved versions from this browser. You can undo it until you close or reload UniPath.","删除会移除本篇正文、提纲和全部历史版本。关闭或刷新 UniPath 前可以撤销。","刪除會移除本篇正文、大綱及所有歷史版本。關閉或重新載入 UniPath 前可以復原。")}</p>
            ${btn("essay-delete",L("Delete this essay","删除这篇文书","刪除這篇文書"),{},"outline")}</div>` : ""}
        </form>`);
    }
    let removed = null;
    function removeEssay() {
      const item = active();
      const list = state().essays;
      if (list.length < 2) return;
      const linked = item.links.map(id => W.appName(W.byId(state(),id))).filter(Boolean);
      const words = count(item);
      const message = [
        L(`Delete “${name(item)}”?`,`删除「${name(item)}」吗？`,`刪除「${name(item)}」嗎？`),
        L(`${words} ${countLabel(item)} and ${item.versions.length} saved versions.`,`正文 ${words} ${countLabel(item)}，历史版本 ${item.versions.length} 个。`,`正文 ${words} ${countLabel(item)}，歷史版本 ${item.versions.length} 個。`),
        linked.length ? L("Linked plans lose this essay: ","以下申请将取消关联：","以下申請將取消連結：")+linked.join(" / ") : "",
      ].filter(Boolean).join("\n");
      if (!window.confirm(message)) return;
      removed = {item, index:list.indexOf(item)};
      state().essays = list.filter(x => x !== item);
      W.syncWriting(state(),item.links);
      state().activeEssay = state().essays[Math.max(0,removed.index-1)].id;
      reset();
      if (dialog.open) dialog.close();
      ui.save(); ui.render();
      main.querySelector('[data-action="essay-undo"]')?.focus();
      notify(L("Essay deleted. Undo is available above the editor.","已删除。可在编辑器上方撤销。","已刪除。可在編輯器上方復原。"));
    }
    function restoreEssay() {
      if (!removed) return;
      const {item,index} = removed;
      removed = null;
      // Links to applications deleted since then are dropped.
      item.links = item.links.filter(id => W.byId(state(),id));
      state().essays.splice(Math.min(index,state().essays.length),0,item);
      W.syncWriting(state(),item.links);
      choose(item.id);
      notify(L("Essay restored.","已恢复文书。","已還原文書。"));
    }

    function saveDetails(form) {
      const {copy,edit} = ui.context;
      const old = active();
      const data = new FormData(form);
      const item = W.essay({
        ...edit || copy ? old : {}, ...Object.fromEntries(data),
        limit:Number(data.get("limit")), links:data.getAll("link"),
        done:edit && old.done, versions:edit ? old.versions : [],
      },edit ? old.id : undefined);
      const previous = edit ? old.links : [];
      if (edit) {
        if (old.prompt !== item.prompt || old.limit !== item.limit || old.unit !== item.unit) {
          W.checkpoint(old); item.versions = old.versions; item.done = false;
        }
        Object.assign(old,item);
      } else {
        if (copy && item.links.some(id => old.links.includes(id))) {
          const overlaps = item.links.filter(id => old.links.includes(id));
          if (window.confirm(L("Use the copy instead of the original for the selected plans? Cancel keeps both linked.","在所选计划中用副本替换原稿的关联吗？取消则同时关联两篇。","在所選計劃中以副本取代原稿的連結嗎？取消則同時連結兩篇。"))) old.links = old.links.filter(id=>!overlaps.includes(id));
        }
        state().essays.push(item);
      }
      W.syncWriting(state(),[...previous,...item.links]);
      choose(item.id);
    }
    function library() {
      const item = active();
      const values = Object.fromEntries(state().essays.map(x => [x.id,(x.done?"✓ ":"")+name(x)]));
      if (removed && state().essays.includes(removed.item)) removed = null;
      return `${removed ? `<div class="task-undo up-essay-undo"><p>${L("Deleted","已删除","已刪除")} · ${e(name(removed.item))}</p>
        ${btn("essay-undo",t("Undo"),{},"outline")}</div>` : ""}
      <section class="card up-library">
        <div class="up-between">
          ${selectField("essay-library",L("Essay library","文书库","文書庫"),values,item.id)}
          <div class="button-row">${btn("essay-new",L("+ New essay","＋ 新文书","＋ 新文書"),{},"dark")}
          ${btn("essay-info",L("Details & links","设置与关联","設定與連結"),{},"outline")}
          ${btn("essay-copy",L("Make a copy","创建副本","建立副本"))}</div>
        </div>
        <div class="up-between">
          <div class="up-meta">
            <span class="up-status">${kindName(item.kind)}</span>
            <span>${item.limit ? item.limit+" "+countLabel(item) : L("Limit not set","未设字数上限","未設字數上限")}</span>
            ${!item.links.length ? `<span>${L("Free draft","自由草稿","自由草稿")}</span>`:""}
            ${item.links.map(id => `<button type="button" class="text-link" data-action="open-application" data-application="${id}">${e(W.appName(W.byId(state(),id)))}</button>`).join("")}
            ${officialLink(L("Prompt source","题目来源","題目來源"),item.source)}
          </div>
          <div class="button-row">${btn("essay-version",L("Save version","保存版本","儲存版本"))}
            ${btn("essay-history",L("History","历史版本","歷史版本")+" ("+item.versions.length+")")}
            ${btn("essay-done",doneLabel(item),{},"outline")}</div>
        </div>
      </section>`;
    }
    function doneLabel(item) {
      return item.done ? L("✓ Done · Reopen","✓ 已完成 · 重新编辑","✓ 已完成 · 重新編輯") : L("Mark complete","标记完成","標記完成");
    }
    function versionDialog(index) {
      const item = active();
      const list = item.versions;
      if (!list.length) { notify(L("Save a version first.","请先保存一个版本。","請先儲存一個版本。")); return; }
      const i = index ?? list.length-1;
      const version = list[i];
      const names = Object.fromEntries(list.map((v,k) => ["v"+k, "V"+(k+1)+" · "+new Date(v.time).toLocaleString(window.UniPathI18n.locale)]).reverse());
      open({type:"version",index:i},name(item),`
        ${selectField("version-id",L("Compare with current draft","与当前稿对照","與目前稿對照"),names,"v"+i)}
        <p class="note">${count(version)} ${countLabel(version)} → ${count(item)} ${countLabel(item)}</p>
        <p class="up-meta"><del>${L("Removed","删除","移除")}</del> <ins>${L("Added","新增","新增")}</ins></p>
        ${version.prompt !== item.prompt ? `<div class="up-callout">${e(version.prompt)} → ${e(item.prompt)}</div>` : ""}
        <div class="up-diff">${changes(version.draft,item.draft).map(v=>v.type==="same"?e(v.text):`<${v.type}>${e(v.text)}</${v.type}>`).join("")}</div>
        <details class="up-fold"><summary>${L("Saved outline","已保存的提纲","已儲存的大綱")}</summary>
          ${version.order.map(key=>`<p>${e(version.outline[key])}</p>`).join("")}</details>
        <p class="note">${L("Restoring saves your current version and brings back the prompt, limit, outline and draft.","恢复会先保存当前版本，再还原题目、字数、提纲与正文。","還原時會先儲存目前版本，再復原題目、字數、大綱與正文。")}</p>
        <div class="button-row">${btn("essay-restore",L("Restore this version","恢复此版本","還原此版本"),{index:i},"outline")}
        ${ui.connected() && version.draft && item.draft && version.draft !== item.draft ? btn("ask-revision",L("Compare both with Qwen","用 Qwen 比较两稿","用 Qwen 比較兩稿"),{index:i}) : ""}</div>`);
    }
    function changed() {
      const item = active();
      if (item.done) {
        W.checkpoint(item);
        item.done = false;
        W.syncWriting(state(),item.links);
        const target = main.querySelector('[data-action="essay-done"]');
        if (target) target.textContent = doneLabel(item);
        notify(L("Reopened. Previous version saved.","已重新编辑，原版本已保存。","已重新編輯，原版本已儲存。"));
      }
      const message=main.querySelector(".focus-status");
      if(message)message.textContent="";
      updateVersions();
      discard();
      updatePreview();
    }

    function hints() {
      const item = active();
      const n = count(item);
      const target = main.querySelector("#up-writing-hints");
      if (!target) return;
      const tips = [];
      const rules = [
        [/\b([a-z]{2,})\s+\1\b/iu,L("Repeated word","重复单词","重複單字")],
        [/\b(?:I|we|they|you)\s+(?:is|has)\b|\b(?:he|she|it)\s+(?:are|have)\b/iu,L("Check subject and verb agreement","检查主谓一致","檢查主謂一致")],
        [/\b(?:teh|recieve|definately|seperate|occurence|alot|becuase|enviroment|experiance)\b/iu,L("Check spelling","检查拼写","檢查拼字")],
        [/(因为因为|所以所以|的的|了了|我我|這個這個|这个这个|，，|。。)/u,L("Check repetition","检查重复","檢查重複")],
        [/\b[a-z]+[,!?][a-z]+\b/iu,L("Check punctuation spacing","检查标点间距","檢查標點間距")],
      ];
      for (const [regex,label] of rules) {
        const result = regex.exec(item.draft);
        if (result) tips.push(btn("locate-issue",label+" · "+result[0],{start:result.index,end:result.index+result[0].length}));
      }
      updateSelection();
      const distance=Math.abs(item.limit-n);
      const remaining=i18nNumber(distance);
      const diff=item.unit==="chars"?
        n>item.limit?L(remaining+" characters over","超出 "+remaining+" 个字符","超出 "+remaining+" 個字元"):L(remaining+" characters left","还可写 "+remaining+" 个字符","尚可寫 "+remaining+" 個字元"):
        n>item.limit?L(remaining+" words over","超出 "+remaining+" 词","超出 "+remaining+" 詞"):L(remaining+" words left","还可写 "+remaining+" 词","尚可寫 "+remaining+" 詞");
      target.innerHTML = `${item.limit ? `<div class="draft-meter${n>item.limit?" over-limit":""}">
        <div><span>${i18nNumber(n)} / ${i18nNumber(item.limit)} ${countLabel(item)}</span>
        <strong>${n===item.limit?L("At the limit","刚好达到上限","剛好達到上限"):diff}</strong></div>
        <progress aria-label="${e(countLabel(item))}" max="${item.limit}" value="${Math.min(n,item.limit)}"></progress></div>` : ""}
        ${tips.length ? `<div class="button-row">${tips.join("")}</div>` : ""}`;
    }
    function material() {
      const item = active();
      return {kind:item.kind, programChoices:targetLabels(item), limit:item.limit || undefined, unit:item.limit ? item.unit : undefined,
        selectedMemories:notes().filter((_,i) => shared.has(i))};
    }
    function listNotes() {
      return notes().map((line,i)=>`<label class="up-check"><input type="checkbox" name="memory-share" value="${i}" ${shared.has(i)?"checked":""}>${e(line)}</label>`).join("");
    }
    function profileMemories() {
      const p = state().profile || {};
      return [p.activities, p.achievements, p.certifications]
        .flatMap(v => String(v || "").split(/\n+/))
        .map(line => line.trim())
        .filter(Boolean);
    }
    function sourceNotes() {
      const hasProfileItems = profileMemories().length > 0;
      return `<details class="up-fold"><summary>${L("My experiences & brainstorming","真实素材与选材","真實素材與選材")}</summary>
        <p class="note">${L("What moment stands out? What did you personally do? Which detail changed how you think?","你记得哪个瞬间？你亲手做了什么？哪处细节改变了你的想法？","你記得哪個瞬間？你親手做了甚麼？哪個細節改變了你的想法？")}</p>
        ${hasProfileItems ? `<div class="button-row">${btn("import-profile-memories",L("Import from profile","从个人档案导入经历与奖项","從個人檔案匯入經歷與獎項"),{},"outline")}</div>` : ""}
        <label class="field"><span>${L("One memory per line","每行一条经历","每行一項經歷")}</span>
        <textarea id="up-memories" maxlength="2500" rows="3">${e(active().notes)}</textarea></label>
        ${ui.canConnect ? `<p class="note">${L("Only checked memories join this essay’s next Qwen requests. Switching essays clears the selection.","只有勾选的素材会随本篇后续请求交给 Qwen。切换文章后自动清空选择。","只有勾選的素材會隨本篇後續請求交給 Qwen。切換文章後自動清除選擇。")}</p>
        <div id="up-memory-list">${listNotes()}</div>` : ""}
        </details>`;
    }

    function previewMarkup() {
      if (!ui.canConnect) return "";
      const generating = !!running;
      return `<div class="up-reference">
        <div class="up-between">
          <h3>${L("Quick reference","极速参考","極速參考")}</h3>
          ${generating ? btn("stop-reference",L("Stop","停止","停止"),{},"outline") :
            btn("ask-reference",L("Generate a sample","生成参考片段","產生參考片段"),{},"outline")}
        </div>
        <p class="note">${ui.hosted ? L("UniPath server · ","UniPath 服务器 · ","UniPath 伺服器 · "):""}${L("Sends the prompt, limit, linked programs and checked memories to Qwen. Review the example, then write in your own voice.","发送题目、字数、关联项目和勾选的素材给 Qwen。参考后请用自己的语言写。","傳送題目、字數、連結課程與勾選的素材給 Qwen。參考後請用自己的語言寫。")}</p>
        <p class="note error" role="alert" id="reference-warning">${e(warning)}</p>
        <div class="up-preview" id="reference-output" dir="auto" aria-busy="${generating}">${preview ? e(preview) : generating ? e(L("Starting…","正在生成…","正在產生…"))+" "+ui.elapsed(started) : ""}</div>
        ${preview && !generating ? `<div class="button-row">
          ${btn("adopt-reference",L("Append to draft","追加到草稿","附加到草稿"),{},"outline")}
          ${btn("discard-reference",L("Discard","丢弃","捨棄"))}</div>` : ""}
      </div>`;
    }
    function updatePreview() {
      const panel = main.querySelector("#up-reference");
      if (panel) panel.innerHTML = previewMarkup();
    }
    async function generate() {
      const item = active();
      if (!item.prompt.trim()) {
        notify(L("Paste your application prompt first.","请先粘贴申请题目。","請先貼上申請題目。"));
        main.querySelector("#essay-prompt")?.focus();
        return;
      }
      if (!ui.connected()) { ui.connectHelp(); return; }
      discard();
      const controller = new AbortController();
      running = controller;
      started = Date.now();
      updatePreview();
      const timer = setTimeout(()=>controller.abort(),60000);
      const current = () => running === controller && active() === item && ui.page() === "essay";
      try {
        const output = await ui.fast("sample",{...material(),prompt:item.prompt},controller.signal, text => {
          if (!current() || controller.signal.aborted) return;
          preview = text;
          const panel = main.querySelector("#reference-output");
          if (panel) panel.textContent = preview;
        });
        if (current()) {
          if (controller.signal.aborted) throw new Error("aborted");
          preview = output;
        }
      } catch (err) {
        if (current()) {
          preview = "";
          warning = ui.hosted ? ui.serviceError(err) : L("Couldn’t finish the example. Your draft is safe. Check Qwen and retry.","参考未生成完毕。原稿已保留，请检查 Qwen 后重试。","參考未產生完畢。原稿已保留，請檢查 Qwen 後重試。");
        }
      } finally {
        clearTimeout(timer);
        if (current()) { running = null; updatePreview(); }
      }
    }
    function versionLabel(){
      const n=active().versions.length;
      return L("History","历史版本","歷史版本")+" ("+n+")";
    }
    function updateVersions(){
      const history=main.querySelector('[data-action="essay-history"]');
      if(history)history.textContent=versionLabel();
    }
    function buttonCheckpoint(){
      const saved=W.checkpoint(active());
      let note=L("This version is already saved.","已保存相同版本。","已儲存相同版本。");
      if(saved){
        note=ui.save()===false ?
          L("Version kept in this tab. Download a backup before closing.","版本暂存于本页，关闭前请先下载副本。","版本暫存於本頁，關閉前請先下載副本。"):
          L("Version saved.","已保存版本。","已儲存版本。");
        updateVersions();
      }
      const message=main.querySelector(".focus-status");
      if(message)message.textContent=note;
      else notify(note);
    }

    // Reparenting an input drops the browser's native text undo stack. Leave
    // both fields in place, expand their single container, and isolate focus.
    let leaveFocus=null;
    function focusWriting(){
      const input=main.querySelector("#essay-draft"),studio=input?.closest(".composition-shell");
      if(!studio||leaveFocus)return;
      const frame=studio.querySelector(".focus-frame");
      const header=document.createElement("header"),footer=document.createElement("footer");
      header.innerHTML=`<div><p>${L("Focus mode","专注写作","專注寫作")}</p><h2 id="focus-title">${e(name(active()))}</h2></div>
          ${btn("exit-writing",L("Exit focus","退出专注","退出專注"),{},"outline")}`;
      footer.innerHTML=`<span class="focus-status" role="status"></span>
          <span class="focus-keys">${L("Ctrl / ⌘ + S to save a version","Ctrl / ⌘ + S 保存版本","Ctrl / ⌘ + S 儲存版本")}</span>
          ${btn("focus-version",L("Save version","保存版本","儲存版本"),{},"dark")}`;
      const inactive=[];
      for(let root=studio;root!==document.body;root=root.parentElement){
        for(const sibling of root.parentElement.children){
          if(sibling===root||sibling.inert||sibling.matches("style,script,link,.upa-panel,.upa-scrim,.upa-launcher"))continue;
          sibling.inert=true;
          inactive.push(sibling);
        }
      }
      const remember=()=>({start:input.selectionStart,end:input.selectionEnd,scroll:input.scrollTop});
      const restore=({start,end,scroll})=>{
        input.focus({preventScroll:true});input.setSelectionRange(start,end);input.scrollTop=scroll;
      };
      const selection=remember(),beforeY=window.scrollY;
      studio.setAttribute("role","dialog");
      studio.setAttribute("aria-modal","true");
      studio.setAttribute("aria-labelledby","focus-title");
      studio.classList.add("focus-studio");
      frame.prepend(header);frame.append(footer);
      const keyboard=event=>{
        if(event.isComposing)return;
        if(event.key==="Escape"){event.preventDefault();event.stopPropagation();leaveFocus();return;}
        if(event.key!=="Tab")return;
        const fields=[...studio.querySelectorAll("button:enabled,textarea:enabled,a[href]")].filter(item=>item.getClientRects().length);
        const first=fields[0],last=fields.at(-1);
        if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
        if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
      };
      leaveFocus=(returnFocus=true)=>{
        const selection=remember();
        studio.removeEventListener("keydown",keyboard);
        header.remove();footer.remove();
        studio.classList.remove("focus-studio");
        for(const key of ["role","aria-modal","aria-labelledby"])studio.removeAttribute(key);
        for(const el of inactive)el.inert=false;
        leaveFocus=null;
        if(returnFocus && input.isConnected){
          window.scrollTo(0,beforeY);restore(selection);input.scrollIntoView({block:"nearest"});
        }
      };
      studio.addEventListener("keydown",keyboard);
      restore(selection);
    }
    function updateSelection(){
      const field=main.querySelector("#essay-draft"),target=main.querySelector("#draft-selection");
      if(!field||!target)return;
      const selection=field.value.slice(field.selectionStart,field.selectionEnd);
      const size=active().unit==="chars"?Array.from(selection).length:coach.wordCount(selection);
      target.hidden=!selection;
      target.textContent=selection?L("Selected","已选","已選")+" · "+i18nNumber(size)+" "+countLabel(active()):"";
    }
    const i18nNumber=n=>window.UniPathI18n.number(n);
    main.addEventListener("select",e=>{if(e.target.id==="essay-draft")updateSelection();},true);
    main.addEventListener("keyup",e=>{if(e.target.id==="essay-draft")updateSelection();});
    main.addEventListener("pointerup",e=>{if(e.target.id==="essay-draft")updateSelection();});
    main.addEventListener("keydown",e=>{
      if(!(e.ctrlKey||e.metaKey)||e.altKey||e.key.toLowerCase()!=="s"||e.isComposing)return;
      if(!e.target.closest(".editor-form,.outline-fields,.focus-studio"))return;
      e.preventDefault();
      if(!e.repeat)buttonCheckpoint();
    });
    function move(button) {
      const i = Number(button.dataset.index), j = i+Number(button.dataset.step);
      const item = active();
      if (!item.order[j]) return;
      changed();
      [item.order[i],item.order[j]] = [item.order[j],item.order[i]];
      ui.save();
      ui.render();
      main.querySelectorAll("[data-outline]")[j]?.focus();
    }
    function outline(fields) {
      return active().order.map(id => fields.find(x => x.id === id));
    }
    function reorder(i) {
      return `<div class="button-row up-reorder">
        ${i > 0 ? btn("move-outline",L("↑ Move up","↑ 上移","↑ 上移"),{index:i,step:-1}) : ""}
        ${i < active().order.length-1 ? btn("move-outline",L("↓ Move down","↓ 下移","↓ 下移"),{index:i,step:1}) : ""}
      </div>`;
    }
    function appendReference() {
      if (running || !preview) return;
      const item = active();
      const next = [item.draft, preview].filter(Boolean).join("\n\n");
      if (next.length > 20000) { notify(L("This would exceed the editor limit.","超出编辑器容量。","超出編輯器容量。")); return; }
      if (!window.confirm(L("Save your current version and append the sample? Replace any placeholders with true details.","先保存当前版本，再追加参考片段吗？请用真实细节替换占位符。","先儲存目前版本，再附加參考片段嗎？請以真實細節替換佔位符。"))) return;
      W.checkpoint(item);
      changed();
      item.draft = next;
      choose(item.id);
    }
    function input(field) {
      if (field.id !== "up-memories") return false;
      active().notes = field.value;
      shared.clear();
      ui.invalidateWriting();
      discard();
      const list = main.querySelector("#up-memory-list");
      if (list) list.innerHTML = listNotes();
      updatePreview();
      ui.save();
      return true;
    }
    function change(field) {
      if (field.name === "essay-library") { choose(field.value); return true; }
      if (field.name === "version-id") { versionDialog(Number(field.value.slice(1))); return true; }
      if (field.name === "memory-share") {
        if (field.checked) shared.add(Number(field.value));
        else shared.delete(Number(field.value));
        ui.invalidateWriting();
        discard();
        updatePreview();
        return true;
      }
      return false;
    }

    const actions = {
      "focus-writing":focusWriting,
      "exit-writing":()=>leaveFocus?.(),
      "focus-version":buttonCheckpoint,
      "essay-new":()=>createDialog(),
      "essay-delete":removeEssay, "essay-undo":restoreEssay,
      "essay-info":()=>createDialog({edit:true}),
      "essay-copy":()=>createDialog({copy:true}),
      "supplement-topic":b=>{
        b.form.elements.title.value=b.dataset.tag;
        if (b.dataset.limit) {
          b.form.elements.limit.value=b.dataset.limit;
          b.form.elements.unit.value="words";
          window.UniPathSelects.sync(b.form);
        }
        b.form.elements.prompt.focus();
      },
      "new-supplement":b => createDialog({application:b.dataset.application,supplement:true}),
      "open-essay":b => choose(b.dataset.essay,b.dataset.application),
      "plan-essay":b => {
        const app = W.byId(state(),b.dataset.application);
        if (!app) return;
        const items = W.linked(state(),app.id);
        const first = items.find(x => !x.done) || items[0];
        if (first) choose(first.id,app.id);
        else createDialog({application:app.id});
      },
      "essay-version":buttonCheckpoint, "essay-history":()=>versionDialog(),
      "essay-restore":b => {
        const item = active();
        const v = item.versions[Number(b.dataset.index)];
        if (!v) return;
        W.checkpoint(item);
        Object.assign(item,W.content(v),{done:false});
        W.syncWriting(state(),item.links);
        choose(item.id);
      },
      "ask-revision":b => {
        const v = active().versions[Number(b.dataset.index)];
        dialog.close();
        if (v) ui.compareDraft(v.draft);
      },
      "essay-done":() => {
        const item = active();
        if (!item.done) {
          if (!item.draft.trim()) { notify(L("Write a draft first.","请先写下正文。","請先寫下正文。")); return; }
          if (item.limit && count(item) > item.limit && !window.confirm(L("Over the limit. Mark complete anyway?","已超出字数限制。仍要标记完成吗？","已超出字數限制。仍要標記完成嗎？"))) return;
          W.checkpoint(item);
        }
        item.done = !item.done;
        W.syncWriting(state(),item.links);
        ui.save(); ui.render();
        notify(item.done ? L("Essay complete. Linked plans updated.","本篇已完成，关联计划已更新。","本篇已完成，連結計劃已更新。") : L("Essay reopened.","已重新打开文书。","已重新開啟文書。"));
      },
      "move-outline":move,
      "locate-issue":b => {
        const area = main.querySelector("#essay-draft");
        area.focus();
        area.setSelectionRange(+b.dataset.start,+b.dataset.end);
      },
      "ask-reference":generate,
      "stop-reference":()=>{ discard(); updatePreview(); },
      "discard-reference":()=> { discard(); updatePreview(); },
      "adopt-reference":appendReference,
      "import-profile-memories":()=>{
        const item = active();
        const existing = new Set(notes().map(line => line.toLowerCase()));
        const additions = profileMemories().filter(line => !existing.has(line.toLowerCase()));
        if (!additions.length) {
          notify(L("All profile experiences are already listed.","档案里的经历和奖项都已经导入过了。","檔案裡的經歷與獎項都已匯入。"));
          return;
        }
        const merged = [...notes(), ...additions].join("\n").slice(0, 2500);
        item.notes = merged;
        ui.save(); ui.render();
        notify(L("Imported from your profile. Tick any line to share it with Qwen.","已从个人档案导入素材，勾选后才会发送给 Qwen。","已從個人檔案匯入素材，勾選後才會傳送給 Qwen。"));
      },
      "load-sample":()=>{
        const sample = W.essay({title:L("Example · plant waterer","范文 · 自动浇水器","範文 · 自動澆水器"),draft:coach.sampleDraft,prompt:coach.samplePrompt});
        const other = state().essays.find(x=>x.draft===sample.draft && !x.links.length);
        if (!other) state().essays.push(sample);
        choose(other?.id || sample.id);
      },
    };
    return {actions,exitFocus:()=>leaveFocus?.(false), forms:{"up-essay-info":saveDetails}, name, library, reset, input, change, changed, hints, outline, reorder,
      sourceNotes, material, previewMarkup, discard, updatePreview };
  }
  window.UniPathWriting = { create, changes };
})();
