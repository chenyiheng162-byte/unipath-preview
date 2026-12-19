(() => {
  "use strict";
  const C=window.UniPathProfileCore, Files=window.UniPathRecordFiles;
  const {t,localize:L}=window.UniPathI18n;
  const {MAX}=Files;
  const icon=window.UniPathIcons.draw;
  const copy=(key)=>({
    size:L("Each file must be under 8 MB.","单份文件须不超过 8 MB。","每份檔案須不超過 8 MB。"),
    total:L("Choose up to 6 files, 30 MB combined.","最多 6 份，合计不超过 30 MB。","最多 6 份，合計不超過 30 MB。"),
    format:L("Unsupported format. Use an image, PDF, DOCX, XLSX, CSV or plain text.","请使用图片、PDF、DOCX、XLSX、CSV 或纯文本。","請使用圖片、PDF、DOCX、XLSX、CSV 或純文字。"),
    empty:L("No readable content found.","未找到可读取的内容。","找不到可讀取的內容。"),
    complex:L("The image is too large or unreadable. Try a smaller crop.","图片过大或无法读取，请先裁剪。","圖片過大或無法讀取，請先裁剪。"),
    pages:L("Use at most 12 pages per batch. Split the file and try again.","每批最多 12 页。请拆分文件后重试。","每批最多 12 頁。請分拆檔案後重試。"),
    text:L("Shorten the selected text to 24,000 characters total, 12,000 per page.","请把选中文字缩短到合计 24,000 字符以内，每页最多 12,000 字符。","請把選取文字縮短至合計 24,000 字元以內，每頁最多 12,000 字元。"),
    images:L("A batch can contain at most 6 images or scans.","每批最多 6 张图片或扫描页。","每批最多 6 張圖片或掃描頁。"),
    password:L("This PDF is password-protected. Use a readable copy.","这份 PDF 受密码保护，请使用可读取的副本。","此 PDF 受密碼保護，請使用可讀取的副本。"),
    office:L("Cannot read this Office file. Try an unencrypted DOCX or XLSX.","无法读取此 Office 文件，请用未加密的 DOCX 或 XLSX。","無法讀取此 Office 檔案，請用未加密的 DOCX 或 XLSX。"),
    "file-mode":L("Use the hosted site for PDF import or paste its text below.","请在网站版导入 PDF，或把文字粘贴到下方。","請在網站版匯入 PDF，或將文字貼入下方。"),
    duplicate:L("This file is already selected.","已选过这份文件。","已選取這份檔案。"),
    unsupported:L("This copy cannot read images. Use the hosted version or paste the text.","此版本无法识别图片，请使用网站版或粘贴文字。","此版本無法辨識圖片，請使用網站版或貼上文字。"),
    parse:L("Couldn’t read this file. Check the format or paste the text.","读取失败，请检查格式或粘贴文字。","讀取失敗，請檢查格式或貼上文字。"),
    capacity:L("Your records are full. Select fewer items.","资料栏容量不足，请减少勾选项。","資料欄容量不足，請減少勾選項目。"),
  }[key]);
  function offline(documents){
    const rows=[];
    const rules={
      gpa:/(?:\bGPA\b|平均成绩|平均成績|平均分|绩点|績點)\s*[:：=]?\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?%?)/i,
      currentSchool:/^(?:School|Current School|学校|學校|在读学校|就讀學校)[\s:：]+([^|,;]{2,100})$/i,
      year:/^(?:Grade|Year|年级|年級)\s*[:：]?\s*(9|10|11|12)(?!\d)/i,
      satScore:/\bSAT(?: total| score)*[: ：|]+(\d{3,4})\b/i,
      actScore:/\bACT(?: composite| score)*[: ：|]+(\d\d)\b/i,
      englishTest:/\b((?:TOEFL|IELTS|Duolingo English Test)(?: iBT| Academic| Overall| Score)*[: ：|]+\d+(?:\.\d+)?)/i,
      graduationYear:/(?:expected graduation|graduation year|毕业年份|畢業年份)\s*[:：]\s*(20\d\d)/i,
    };
    documents.forEach((d,i)=>{
      for (const line of (d.text||"").split("\n")) {
        if(/\b(?:minimum|target|goal|required|requirements?|example|prediction|aim|expected score)\b|目标|目標|最低|要求|示例|预计分|預計分/i.test(line))continue;
        for (const [key,re] of Object.entries(rules)){
          const m=line.trim().match(re);
          if(m)rows.push({key,value:m[1],evidence:m[0],source:i+1});
        }
      }
    });
    return {records:C.verify({records:rows},documents)};
  }
  // A model may paraphrase an exam label. Only fill gaps using literal, labeled
  // values on the same page. Existing conflicts still pass through the review.
  function reconcile(result,data){
    const checked=C.verify(result,data);
    const partial=!!result?.partial || checked.length!==(result?.records?.length||0);
    const supplied=new Set(checked.map(row=>row.source+"|"+row.key));
    const extra=offline(data).records.filter(row=>!supplied.has(row.source+"|"+row.key));
    return {records:[...checked,...extra],partial};
  }
  function create(ui,dialog,form) {
    const {e}=ui;
    let files=[],issues=[],choices=null,documents=[],notice="",status="",owner=null,draw=null,partial=false,started=0;
    const busy=()=>!!owner;
    function reset(){
      if(owner)owner.abort();
      files=[];documents=[];issues=[];choices=null;partial=false;
      notice=status="";owner=draw=null;
    }
    function begin(callback){reset();draw=callback;}
    const sizeLabel=bytes=>bytes>=1048576?(bytes/1048576).toFixed(1)+" MB":Math.ceil(bytes/1024)+" KB";
    const pages=()=>files.flatMap((file,i)=>file.parts.map((p,j)=>({
      ...p,i,j,name:file.name+(p.page?" · "+L("p. ","第 ","第 ")+p.page+L(""," 页"," 頁"):"")
    })));
    const included=()=>pages().filter(p=>p.enabled&&(p.text?.trim()||p.image));
    function problem(selection){
      if(!selection.length)return copy("empty");
      if(selection.length>MAX.pages)return copy("pages");
      if(selection.filter(x=>x.image).length>MAX.images)return copy("images");
      if(selection.some(x=>x.text?.length>MAX.perPage)||selection.reduce((s,p)=>s+(p.text?.length||0),0)>MAX.text)return copy("text");
      return "";
    }
    async function add(input,replacing=-1){
      if(owner||choices||!draw)return;
      issues=[];notice="";started=0;
      const ctrl=owner=new AbortController();
      for(const file of input){
        const signature=file.name+"-"+file.size+"-"+file.lastModified;
        if(files.some((r,i)=>r.signature===signature&&i!==replacing)){issues.push(file.name+" · "+copy("duplicate"));continue;}
        if((files.length>=MAX.files&&replacing<0)||files.reduce((s,v,i)=>s+(i===replacing?0:v.size),0)+file.size>MAX.total){
          issues.push(file.name+" · "+copy("total"));continue;
        }
        status=L("Reading ","正在读取 ","正在讀取 ")+file.name;draw();
        try{
          const parts=await Files.read(file,ctrl.signal,replacing>=0);
          if(ctrl!==owner||ctrl.signal.aborted)return;
          if(!ui.canConnect&&parts.some(x=>x.image))throw new Error("unsupported");
          const r={name:file.name,signature,size:file.size,file,scans:replacing>=0,parts:parts.map(p=>({
            ...p,enabled:true,...p.text!=null?{text:Files.redact(p.text)}:{},
          }))};
          if(replacing<0)files.push(r);else files[replacing]=r;
        }catch(error) {
          if(owner!==ctrl||ctrl.signal.aborted)return;
          issues.push(file.name+" · "+(copy(error.message)||copy("parse")));
        }
      }
      if(ctrl===owner){owner=null;status="";draw();}
    }
    function pageMarkup(p){
      return `<details class="pf-file-page" ${p.i===0&&p.j===0?"open":""}>
        <summary>${p.image?L("Check image","核对图片","核對圖片"):L("Review or edit text","预览并编辑文字","預覽並編輯文字")}${p.page?" · "+p.page:""}</summary>
        <label class="pf-include"><input type="checkbox" data-page-include="${p.i},${p.j}" ${p.enabled?"checked":""}>${L("Include this page","包含本页","包含此頁")}</label>
        ${p.image?`<img class="pf-scan" src="data:image/jpeg;base64,${p.image}" alt="${e(p.name)}">`:
          `<textarea aria-label="${e(p.name)}" data-page-text="${p.i},${p.j}" maxlength="${MAX.preview}" rows="4" spellcheck="false">${e(p.text)}</textarea>`}
      </details>`;
    }
    function preview(){
      const all=pages();
      return `<div class="pf-page-title"><h2 id="pf-title" tabindex="-1">${ui.canConnect?L("Organize your documents","整理多份资料","整理多份資料"):L("Read records offline","离线读取资料","離線讀取資料")}</h2>
        <p>${L("Add school reports, certificates or a résumé. Remove private details before continuing.","可以一起添加成绩单、证书和简历。继续前请去掉无关的个人信息。","可一併加入成績表、證書及履歷。繼續前請移除無關的個人資料。")}</p></div>
        <label class="pf-picker pf-drop">
          ${icon("cloud-upload",31)}
          <strong>${L("Choose files or drop them here","点击选择文件，或拖到这里","按此選取檔案，或拖放至此處")}</strong>
          <small>${ui.canConnect?L("PDF, images, DOCX, XLSX, CSV, TXT","PDF、图片、DOCX、XLSX、CSV、TXT","PDF、圖片、DOCX、XLSX、CSV、TXT"):"DOCX · XLSX · CSV · TXT"}</small>
          <input type="file" id="record-files" multiple accept="${(ui.canConnect?Files.types:["docx","xlsx","txt","csv","tsv","md"]).map(x=>"."+x).join(",")}" ${busy()?"disabled":""}>
        </label>
        <div class="pf-split"><small>${L("6 files · 8 MB each · 12 pages · 6 scans","最多 6 份 · 单份 8 MB · 12 页 · 6 张图","最多 6 份 · 每份 8 MB · 12 頁 · 6 張圖")}</small>
        <button type="button" data-doc="paste" class="pf-link" ${busy()||files.length>=MAX.files?"disabled":""}>${icon("plus",16)}${L("Paste text","粘贴文字","貼上文字")}</button></div>
        ${issues.length?`<div role="alert" class="pf-warn">${issues.map(x=>`<p>${e(x)}</p>`).join("")}</div>`:""}
        <fieldset class="pf-doc-list" ${busy()?"disabled":""}>
        ${files.map((f,i)=>`<article class="pf-file">
          <div class="pf-file-head">${icon(f.parts[0]?.image?"file-image":"file-text",20)}
            <div><strong>${e(f.name)}</strong><small>${f.size?sizeLabel(f.size)+" · ":""}${f.parts.length} ${L("pages","页","頁")}</small></div>
            <button class="dash-tool" type="button" data-doc="remove" data-i="${i}" aria-label="${e(L("Remove ","移除 ","移除 ")+f.name)}">${icon("trash-2")}</button>
          </div>
          ${all.filter(p=>p.i===i).map(pageMarkup).join("")}
          ${f.file && /[.]pdf$/i.test(f.name) && !f.scans?`<button class="pf-link" type="button" data-doc="scan" data-i="${i}">${L("Table hard to read? Preview as images","表格错位？改用扫描页预览","表格錯位？改用掃描頁預覽")}</button>`:""}
        </article>`).join("")}
        </fieldset>
        <div class="pf-safety">${icon("shield-check",20)}<div>${ui.canConnect?
          L("Only selected text and image previews go to Qwen when you click Organize. Check images and text for names and ID numbers. Original files are not stored. Uses one deep request.",
          "点击整理后，仅将勾选的文字和图片预览发送给 Qwen。请检查姓名、证件号等信息，图片如需遮挡请先处理再导入。不保存原文件。计 1 次深度请求。",
          "按下整理後，只會將勾選的文字及圖片預覽傳送至 Qwen。請核對姓名、證件號碼等資料，圖片如需遮擋請先處理再匯入。不儲存原檔。計 1 次深度請求。"):
          L("No data leaves this page. Basic score recognition runs locally.","数据不会离开此页。仅在本地识别常见成绩。","資料不會離開此頁。只在本機辨識常見成績。")}</div></div>`;
    }

    function reviewed(){
      const fields=form.labels();
      return `<div class="pf-page-title"><h2 id="pf-title" tabindex="-1">${L("Check the suggested entries","核对整理结果","核對整理結果")}</h2>
        <p>${L("Select only accurate entries. Conflicts and images need your confirmation. You can edit the form before saving.",
        "只勾选正确的条目。冲突项和图片识别项需要你选择，填入后仍可编辑。",
        "只勾選正確的項目。衝突及圖片辨識結果須由你選取，填入後仍可編輯。")}</p></div>
      ${partial?`<p class="pf-warn">${L("Some results could not be verified or the batch was long. Check for missing entries.","材料较长或有部分结果未能核实，请对照原件确认有无遗漏。","資料較長或部分結果未能核實，請對照原件檢查有否遺漏。")}</p>`:""}
      <div class="pf-split"><span id="pf-pick-count" role="status"></span>
        <button class="pf-link" type="button" data-doc="clear">${L("Clear selection","取消全选","取消全選")}</button></div>
      <div class="pf-review-list">${choices.map((x,i)=>{
        const label=x.key==="grade"?[x.subject,x.term].filter(Boolean).join(" · "):fields[x.key];
        return `<article class="pf-result ${x.conflict?"conflict":""}">
          <label class="pf-choice">
            <input type="checkbox" data-choice="${i}" ${x.chosen?"checked":""} ${x.unchanged?"disabled":""}>
            <span><small>${e(label)}</small><strong>${e(x.value)}</strong>
            ${x.unchanged?`<small>${L("Already saved","已有相同记录","已有相同記錄")}</small>`:""}
            ${x.conflict?`<span class="pf-conflict">${x.before?L("Current","档案已有","檔案已有")+" · "+e(x.before):L("Conflicting values. Choose one.","多份资料不一致，请选一项。","資料不一致，請選一項。")}</span>`:""}
            ${x.citations.map(({source})=>`<small class="pf-source">${icon("file-text",13)}${e(documents[source-1].name)}</small>`).join("")}</span>
          </label>
          <details ${x.conflict?"open":""}><summary>${L("Check source","查看依据","檢視依據")}</summary>
            ${x.citations.map(({source,evidence})=>{
              const piece=documents[source-1];
              return `<p>${e(evidence)}</p>${piece.image?`<img class="pf-scan" alt="${e(piece.name)}" src="data:image/jpeg;base64,${piece.image}">`:""}`;
            }).join("")}</details>
        </article>`;
      }).join("")}</div>`;
    }
    function render(){
      return `<div class="pf-import-layout"><div class="pf-content">
        ${choices?reviewed():preview()}
        <p id="pf-import-status" class="${notice?"pf-warn":""}" role="status">${e(notice||status)}${busy()&&started?" "+ui.elapsed(started):""}</p></div>
        <div class="pf-import-footer">
          ${!choices && files.length && ui.canConnect ? `<div class="pf-send-scope">${icon("shield-check",16)}<span id="pf-send-text">${e(scope())}</span></div>` : ""}
        <footer class="pf-bottom">
          <button type="button" class="pf-link" data-doc="back">${busy()?L("Stop","停止","停止"):choices?L("Back to files","返回文件","返回檔案"):L("Back to profile","返回档案","返回檔案")}</button>
          <div>${!busy()&&!choices&&ui.canConnect&&files.some(x=>x.parts.some(p=>p.text))?`<button type="button" class="button button-quiet" data-doc="local">${L("Local only","仅本地整理","只在本機整理")}</button>`:""}
            <button class="button button-dark" type="button" id="pf-process" data-doc="${choices?"apply":"process"}" ${busy()||!files.length?"disabled":""}>
             ${busy()?L("Working…","整理中…","整理中…"):choices?L("Fill selected","填入所选项目","填入所選項目"):ui.canConnect?L("Organize with Qwen","让 Qwen 整理","讓 Qwen 整理"):L("Read text locally","本地整理","本機整理")}
            </button></div>
        </footer></div></div>`;
    }
    function scope(){
      const list=included(),total=list.length,scans=list.filter(p=>p.image).length;
      return L(`Qwen will receive ${total} selected page(s), including ${scans} image(s). Remove personal IDs first.`,
        `将发送 ${total} 页给 Qwen（含 ${scans} 张图片）。请先移除证件号等信息。`,
        `將傳送 ${total} 頁給 Qwen（含 ${scans} 張圖片）。請先移除證件號碼等資料。`);
    }
    function refreshCount(){
      if(!choices&&!busy()){
        const list=included();
        const go=dialog.querySelector("#pf-process");
        if(go)go.disabled=!list.length;
        const local=dialog.querySelector("[data-doc=local]");
        if(local){
          local.disabled=!list.length||list.some(p=>p.image);
          local.title=local.disabled?L("Select only text pages for local processing.","如需本地整理，请仅勾选文字页。","如需本機整理，請只選取文字頁。"):"";
        }
      }
      const scopeLine=dialog.querySelector("#pf-send-text");
      if(scopeLine)scopeLine.textContent=scope();
      if(!choices)return;
      const count=choices.filter(c=>c.chosen).length;
      const out=dialog.querySelector("#pf-pick-count");
      if(out)out.textContent=L("Selected","已选","已選")+" "+count+" / "+choices.length;
      const apply=dialog.querySelector("#pf-process");if(apply)apply.disabled=count===0;
    }
    function hint(text){
      notice=text;
      const message=dialog.querySelector("#pf-import-status");
      if(message){message.className=text?"pf-warn":"";message.textContent=text;message.scrollIntoView({block:"nearest"});}
    }
    async function process(local) {
      if(owner || choices)return;
      documents=included();
      const err=problem(documents);
      if(err){hint(err);return;}
      if(local && documents.some(d=>d.image)){hint(copy("unsupported"));return;}
      const data=documents.map(d=>d.image?{image:d.image}:{text:Files.redact(d.text.trim())});
      const ctrl=owner=new AbortController();
      started=local?0:Date.now();
      const timer=setTimeout(()=>ctrl.abort(),90000);
      notice="";status=local?L("Reading…","正在读取…","正在讀取…"):L("Checking academic records with Qwen…","Qwen 正在逐项整理资料…","Qwen 正在逐項整理資料…");
      draw();
      try{
        if (!local && !ui.connected()) {
          const ok=await ui.prepareModel();
          if (ctrl!==owner || ctrl.signal.aborted)return;
          if (!ok) throw new Error("offline");
        }
        const result=local?offline(data):await ui.fast("profile",{documents:data},ctrl.signal);
        if(ctrl!==owner || ctrl.signal.aborted)return;
        const reviewed=local?result:reconcile(result,data);
        const checked=reviewed.records;
        if(!checked.length) {
          notice=L("No supported results could be verified. Check the page selection or enter details manually.",
            "没有可核实的条目。请检查勾选的页面，或返回手动填写。","沒有可核實的項目。請檢查所選頁面，或返回手動填寫。");
        }else{
          partial=!!reviewed.partial;
          choices=C.plan(form.profile(),checked,documents);
        }
      }catch(error){
        if(ctrl===owner)notice=ui.serviceError(ctrl.signal.aborted?new Error("timeout"):error);
      }finally{
        clearTimeout(timer);
        if(ctrl===owner){
          owner=null;status="";draw();refreshCount();if(notice)hint(notice);
        }
      }
    }
    function change(target){
      if (target.id==="record-files"&&target.files.length)void add([...target.files]);
      else if(target.dataset.pageInclude){
        const [i,j]=target.dataset.pageInclude.split(",");
        files[i].parts[j].enabled=target.checked;notice="";refreshCount();
      }else if(target.dataset.choice!==undefined){
        const i=Number(target.dataset.choice);
        const selected=choices[i];
        selected.chosen=target.checked;
        if(selected.chosen)choices.forEach((x,j)=>{
          if(j!==i && x.group===selected.group) {
            x.chosen=false;
            dialog.querySelector(`[data-choice="${j}"]`).checked=false;
          }
        });
        refreshCount();
      }
    }
    dialog.addEventListener("input",event=>{
      if(event.target.dataset.pageText){
        const [i,j]=event.target.dataset.pageText.split(",");
        files[i].parts[j].text=event.target.value;refreshCount();
      }
    });
    // Mask identifiers in pasted or edited text in the preview as well as the payload.
    dialog.addEventListener("focusout",event=>{
      const a=event.target;
      if(!a.dataset.pageText || busy() || choices)return;
      const [i,j]=a.dataset.pageText.split(",");
      const p=files[i]?.parts[j];
      if(!p)return;
      p.text=a.value=Files.redact(a.value);
      refreshCount();
    });
    function click(b){
      const i=Number(b.dataset.i);
      switch(b.dataset.doc){
        case "remove":files.splice(i,1);issues=[];notice="";draw(true);break;
        case "paste":{
          if(files.length===MAX.files)return;
          const name=L("Pasted text","粘贴内容","貼上內容")+" "+(files.length+1);
          files.push({name,size:0,parts:[{text:"",enabled:true}]});draw();
          const area=Array.from(dialog.querySelectorAll("[data-page-text]")).at(-1);
          area.closest("details").open=true;area.focus();break;
        }
        case "scan":void add([files[i].file],i);break;
        case "local":void process(true);break;
        case "process":void process(!ui.canConnect);break;
        case "clear":choices.forEach(x=>x.chosen=false);draw(true);refreshCount();break;
        case "apply":{
          if(!choices?.some(v=>v.chosen))return;
          let next;
          try{next=C.apply(form.profile(),choices,documents);}catch{hint(copy("capacity"));return;}
          reset();form.accept(next);break;
        }
        case "back":
          if(owner){
            const sending=!!started;
            owner.abort();owner=null;status="";started=0;
            notice=sending?L("Stopped. Your files and edits are still here. Nothing was added to your profile.","已停止。文件和修改都还在，档案未作改动。","已停止。檔案和修改仍在，檔案資料未有改動。"):"";
            draw();if(notice)hint(notice);return;
          }
          if(choices){choices=null;documents=[];notice="";draw();return;}
          reset();form.back();break;
      }
    }
    return {reset,begin,render,click,change,add,refreshCount,busy};
  }
  window.UniPathRecordImport={create,offline,reconcile};
})();
