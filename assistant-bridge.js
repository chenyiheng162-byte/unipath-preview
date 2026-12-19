// The panel displays only local actions registered here. Model output never
// supplies a URL, an action ID, a workspace mutation or a cross-page transcript.
(() => {
  "use strict";
  const I=window.UniPathI18n, {localize:L,number,t}=I, W=window.UniPathWorkspace;
  const A=window.Admissions, M=window.UniPathMajors;
  const ask=(text,mode="chat",label=text)=>({text,label,mode});
  const cap=(value,n)=>String(value||"").trim().slice(0,n);
  const stopped=()=>new DOMException("Stopped","AbortError");

  function create(ui,{finder,majors,material,answer,reconnect,writerTab,review,status}){
    const handles=new Map();
    let serial=0,panel=null,homeSearch=null;
    const intent=window.UniPathIntent;
    // Avoid scanning the directory on each keystroke. Only a whole institution
    // name can promote a bare phrase (e.g. an acronym) to a school search.
    let names=null,language="",loadedSize=0;
    function knownName(text){
      const q=W.clean(text);
      if(q.length<2 || q.length>100 || intent.conversational(q))return false;
      if(!names || language!==I.locale || loadedSize!==A.schools.length){
        language=I.locale;loadedSize=A.schools.length;
        names=new Set();
        for(const row of A.schools){
          for(const name of [row.name,row.shortName,row.englishName])if(name)names.add(W.clean(name));
        }
      }
      return names.has(q);
    }
    function route(input,prior){
      const page=ui.page();
      const searchPage=page==="schools"||page==="overview";
      return intent.messageMode(input,{page,prior,hasResults:finder.hasQuery(),
        knownName:searchPage && knownName(input),hasSubject:searchPage && window.UniPathFinder.subjectsIn(input).length>0});
    }
    function action(label,fn,primary=false) {
      const id="up-action-"+(++serial);
      handles.set(id,fn);
      if(handles.size>420)handles.delete(handles.keys().next().value);
      return {id,label,primary};
    }
    function move(target){
      panel.close();
      ui.go(target);
    }
    function current(){
      const page=ui.page(),s=ui.state,tab=ui.currentPlanTab();
      const app=W.byId(s);
      const targets=window.UniPathComparison.current(s.saved);
      const scope=page==="essay"?[page,s.activeEssay,writerTab()].join("/"):
        page==="plan"?[page,s.activeApplication,tab].join("/"):
        page==="compare"?[page,...targets.map(x=>x.id)].join("/") : page;
      return {page,s,tab,app,scope,targets};
    }
    function describe(){
      const {page,tab,app,scope,targets}=current();
      const search=page==="schools", home=page==="overview";
      const ready=ui.connected();
      const desc={scope,label:t("Overview"),mode:"general",canGeneral:true,
        canSearch:search||home,enabled:ready,
        disabledReason:status(),maxLength:800,
        notice:L("Only this question and recent turns in this chat.","仅发送本次问题和本页最近的对话。","只傳送本次問題及這一頁最近的對話。"),
        prompts:[],placeholder:""};
      if(home){
        desc.notice=L("Uses progress counts or the current school results.","参考申请进度数量或本次搜校结果。","參考申請進度數字或本次搜尋結果。");
        desc.prompts=[
          ask(L("What should I do next?","我下一步该做什么？","我下一步該做甚麼？")),
          ask(L("How do I narrow my shortlist?","怎么缩小选校范围？","怎樣縮小選校範圍？")),
          ask(L("Public universities in Canada with computer science","加拿大公立大学，想学计算机科学","加拿大公立大學，想讀電腦科學"),"search"),
        ];
      }else if(search){
        desc.label=t("Find schools");
        desc.placeholder=L("e.g. Engineering in Germany or Japan","例如，德国或日本的工程专业","例如，德國或日本的工程專業");
        desc.notice=L("Uses filters and up to four school records.","参考当前筛选和前四条院校记录。","參考目前篩選和首四筆院校資料。");
        desc.prompts=[
          ask(L("Computer science in Canada","加拿大的计算机科学专业","加拿大的電腦科學課程"),"search"),
          ask(L("Public universities in Japan or Germany","日本或德国的公立大学","日本或德國的公立大學"),"search"),
          ask(L("Which of these schools should I check first?","这些学校先看哪所？","這些院校先看哪一所？")),
          ask(L("What still needs verification?","还有哪些条件待核实？","還有哪些條件待核實？")),
        ];
      }else if(page==="majors"){
        desc.label=t("Explore majors");
        desc.notice=L("Uses interests, school year, quiz and selected majors.","参考兴趣、年级、测评和所选专业。","參考興趣、年級、測評及所選專業。");
        desc.prompts=[
          ask(L("Which two subjects fit my interests?","我的兴趣更适合哪两个专业？","我的興趣較適合哪兩個專業？")),
          ask(L("Compare the actual coursework of the first two.","前两个专业实际学的东西有什么不同？","首兩個專業的實際課程有甚麼不同？")),
          ask(L("What could I try in one afternoon?","一个下午能试做什么？","一個下午能試做甚麼？")),
        ];
      }else if(page==="essay"){
        desc.label=writerTab()==="outline"?t("Outline"):t("Essay coach");
        desc.notice=L("Chat excludes drafts, outlines and files. Use Review to send your draft.","小窗不会附带草稿、提纲或文件。请在写作区主动发起原文点评。","小窗不會附帶草稿、提綱或檔案。請在寫作區主動發起原文點評。");
        desc.prompts=[
          ask(L("How should I choose one true story?","怎么挑一段真实经历？","怎樣挑一段真實經歷？")),
          ask(L("What makes an opening specific?","怎样把开头写得更具体？","怎樣把開頭寫得更具體？")),
          ask(L("Give me a short revision checklist.","给我一份简短的修改清单。","給我一份簡短的修改清單。")),
        ];
      }else if(page==="compare"){
        desc.label=t("Compare schools");
        if(targets.length>1)desc.notice=L("Uses comparison schools, criteria and cost estimates.","参考正在比较的学校、偏好和费用估算。","參考正在比較的院校、偏好及費用估算。");
        desc.prompts=[ask(L("What is the biggest difference?","最大的差别是什么？","最大的差異是甚麼？")),
          ask(L("Are costs comparable yet?","费用能直接比较吗？","費用可以直接比較嗎？"))];
      }else if(page==="plan"){
        desc.label=app?W.appName(app,true):t("Application plan");
        desc.notice=tab==="aid"?L("Uses this application's cost estimates.","参考这份申请的费用估算。","參考這份申請的費用估算。"):
          tab==="activities"?L("Uses school year, interests and activity ideas.","参考年级、兴趣和活动建议。","參考年級、興趣及活動建議。"):
          L("Uses today and up to five unfinished tasks with their dates.","仅参考今天和最多五项未完成任务及其日期。","只參考今天和最多五項未完成工作及其日期。");
        desc.prompts=tab==="aid"?[ask(L("Which expenses are missing?","还漏了哪些费用？","還漏了哪些費用？")),ask(L("How large is the budget gap?","预算还差多少？","預算還差多少？"))]:
          tab==="activities"?[ask(L("Suggest a weekend project.","推荐一个周末能做的项目。","推薦一個週末能做的項目。"))]:
          [ask(L("What should I do today?","今天先做哪件事？","今天先做哪件事？")),ask(L("Which step could hold things up?","哪些任务可能拖慢进度？","哪些任務可能拖慢進度？"))];
      }
      desc.prompts.unshift(ask(L("Tell me a short joke","讲个短笑话吧","講個短笑話吧"),"general"));
      return desc;
    }

    function card(row){
      const school=row.school, id=school.id;
      const match=row.criteria.filter(c=>c.status==="matched").map(c=>c.label);
      const missing=row.criteria.filter(c=>c.status==="unknown"||c.status==="listed").map(c=>c.label);
      const example=finder.preferred(id);
      const detail=[
        example?.title,
        match.length?L("Matched","已匹配","已符合")+" · "+match.slice(0,2).join(" / "):"",
        missing.length?L("Check","待核实","待核實")+" · "+missing.slice(0,2).join(" / "):
          school.worldDirectory?L("Directory entry · confirm the program","基础名录，需核实专业","基本名錄，需核實課程"):"",
      ].filter(Boolean).join("\n");
      const buttons=[action(L("Details","查看详情","查看詳情"),()=>ui.showSchool(id),true)];
      if(!ui.state.saved.includes(id))buttons.push(action(L("Save","收藏","收藏"),()=>{
        if(!A.getSchool(id))return;
        if(!ui.state.saved.includes(id)){ui.state.saved.push(id);ui.save();ui.render();}
        return {done:true,label:t("Saved")};
      }));
      return {title:school.name,meta:ui.location(school),detail,actions:buttons};
    }
    function searchEvidence(result){
      return {page:"schools",matches:result.count,pending:result.unverified,
        filters:result.labels.slice(0,20).map(v=>cap(v,160)),
        results:result.items.slice(0,4).map(row=>{
          const school=row.school;
          if(school.personal)return {name:L("User-added school","手动添加的院校","手動新增的院校"),status:"verify"};
          const record={name:cap(school.name,220),location:cap(ui.location(school),300),
            status:row.pending?"verify":"matched",type:school.type,setting:school.setting,
            programs:[...new Set([finder.preferred(school.id)?.title,...(row.criteria.some(c=>["topic","program"].includes(c.key))?[]:A.programsFor(school.id).map(r=>r.title))].filter(Boolean))].slice(0,3).map(x=>cap(x,300))};
          const tags=values=>row.criteria.filter(c=>values.includes(c.status)).map(c=>cap(c.label,160));
          return {...record,matches:tags(["matched"]).slice(0,8),unknown:tags(["listed","unknown"]).slice(0,10)};
        })};
    }
    function overviewEvidence(s){
      const x=window.UniPathOverview.summarize(s);
      return {page:"overview",progress:{saved:s.saved.length,applications:x.applications.length,
        submitted:x.submitted.length,done:x.prep?.done??x.done,total:x.prep?.total??x.total}};
    }
    function resultsLink(){
      return action(L("See results","查看列表","查看清單"),()=>{
        move("schools");
        requestAnimationFrame(()=>ui.main.querySelector("#school-count")?.scrollIntoView({block:"center"}));
      });
    }
    function searchReply(result){
      const n=number(result.count),m=number(result.unverified);
      const total=result.count+result.unverified;
      const line=result.count?L(`${n} results`,`找到 ${n} 条结果`,`找到 ${n} 筆結果`):total?
        L("No fully verified matches","暂无完全核实的匹配","暫無完全核實的結果"):L("No matches. Try fewer filters.","没有匹配结果，试试减少筛选条件。","沒有相符結果，試試減少篩選條件。");
      const labels=result.labels.filter(label=>!result.regions.some(x=>x.name===label)).join(" · ");
      const byRegion=result.regions.map(x=>L(
        x.name+" · "+number(x.matches)+" matches, "+number(x.pending)+" to verify",
        x.name+" · "+number(x.matches)+" 条匹配，"+number(x.pending)+" 条待核实",
        x.name+" · "+number(x.matches)+" 筆符合，"+number(x.pending)+" 筆待核實"));
      const totals=line+(result.unverified?L(` · ${m} need verification`,` · ${m} 条待核实`,` · ${m} 筆待核實`):"");
      const text=[labels,...(byRegion.length?byRegion:[totals]),result.warning].filter(Boolean).join("\n");
      const actions=[resultsLink()];
      if(result.unverified && result.count)actions.push(action(L("To verify","查看待核实","查看待核實"),()=>{
        move("schools");
        requestAnimationFrame(()=>{
          const target=ui.main.querySelector("#up-pending");
          if(target){target.open=true;target.scrollIntoView({block:"start"});}
        });
      }));
      if(result.undo)actions.push(action(L("Undo search","撤销搜索","撤銷搜尋"),()=>{
        return {done:true,label:finder.undo(result.revision)?
          L("Search restored","已恢复上次搜索","已恢復上次搜尋"):
          L("Filters have changed","筛选条件已更新","篩選條件已更新")};
      }));
      const suggestions=[];
      if(total)suggestions.push(ask(L("Which result should I check first?","先核实哪一所？","先核實哪一所？")),
        ui.filters.type==="public"?ask(L("What is still unknown?","还有哪些信息需要核对？","還有哪些資料需要核對？")):
        ask(L("Only public universities","只看公立大学","只看公立大學"),"search"));
      else suggestions.push(ask(L("How can I broaden this search?","怎么放宽条件？","怎樣放寬條件？")));
      return {text,locale:I.locale,cards:result.items.map(card),actions,suggestions};
    }
    function chatActions(info,ctx){
      const {page,s}=info;
      if(ctx.page==="schools")return s.saved.length?[resultsLink(),action(L("Saved schools","院校收藏","院校收藏"),()=>{panel.close();ui.savedSchools();})]:[resultsLink()];
      if(page==="overview")return [
        action(L("Find schools","查找院校","查找院校"),()=>move("schools"),true),
        action(t("Open checklist"),()=>move("plan"))];
      if(page==="plan")return [action(L("Calendar","查看日历","查看日曆"),()=>{
        panel.close();ui.plan("calendar");ui.go("plan");
      }),action(t("Open checklist"),()=>{panel.close();ui.plan("checklist");ui.go("plan");})];
      if(page==="essay")return [action(L("Writing studio","返回写作区","返回寫作區"),()=>{
        panel.close();ui.main.querySelector("#essay-draft,[data-outline]")?.focus();
      }),...(s.draft.trim()&&writerTab()==="draft"?[action(L("Send draft for review","发送草稿点评","傳送草稿點評"),()=>{panel.close();review();},true)]:[])];
      if(page==="compare")return [action(t("Find schools"),()=>move("schools"))];
      return [];
    }
    async function respond({scope,text,mode,history,signal,onStatus,onPreview}){
      const info=current();
      if(signal.aborted||scope!==info.scope)throw stopped();
      if(mode==="general"){
        const ctrl=new AbortController(),stop=()=>ctrl.abort();
        const timer=setTimeout(stop,38000);
        signal.addEventListener("abort",stop,{once:true});
        try{
          const result=await answer({task:"conversation",context:{},question:text,history},ctrl.signal,value=>{
            if(!ctrl.signal.aborted && current().scope===scope)onPreview?.(value);
          });
          if(signal.aborted || current().scope!==scope)throw stopped();
          if(ctrl.signal.aborted)throw new Error("timeout");
          return {text:result.text,locale:result.locale};
        }catch(error){
          if(signal.aborted)throw stopped();
          if(ctrl.signal.aborted)throw new Error("timeout");
          throw error;
        }finally{clearTimeout(timer);signal.removeEventListener("abort",stop);}
      }
      if(mode==="search" && ["schools","overview"].includes(info.page)){
        const out=await finder.search(text,{signal,onStatus,fromPanel:true});
        if(!out || signal.aborted)throw stopped();
        if(info.page==="overview")homeSearch={revision:out.revision,question:text};
        return searchReply(out);
      }
      const {page,s,tab,targets}=info;
      let task="advisor",ctx={page},directions=[],list=null;
      if(page==="schools" && A.ready===false)await A.ensureDirectory();
      if(signal.aborted||scope!==current().scope)throw stopped();
      if(page==="schools" || page==="overview" && homeSearch && finder.hasQuery() && history.some(x=>x.question===homeSearch.question) && finder.summary().revision===homeSearch.revision){
        list=finder.summary();ctx=searchEvidence(list);
      }else if(page==="overview")ctx=overviewEvidence(s);
      else if(page==="plan"){
        if(tab==="activities"||tab==="aid"){
          task=tab;ctx=material(task);
        }else{
          const plan=material("plan");
          ctx={page:"plan",today:plan.today,steps:plan.unfinished.slice(0,5)};
        }
      }else if(page==="compare"&&targets.length>1){
        task="compare";ctx=material(task);
      }else if(page==="majors"){
        task="majors";ctx={grade:material(task).grade,...majors.modelData(text)};
        if(/前[两兩二2]|first (?:two|2)/i.test(text))ctx.directions=ctx.directions.slice(0,2);
        directions=majors.choices(text);
      }
      const ctrl=new AbortController();
      const stop=()=>ctrl.abort();
      signal.addEventListener("abort",stop,{once:true});
      const timer=setTimeout(stop,96000);
      try{
        onStatus?.(ctx.page==="schools"&&ctx.results.length?
          L("Reviewing "+ctx.results.length+" listings…","正在核对 "+ctx.results.length+" 条院校记录…","正在核對 "+ctx.results.length+" 筆院校資料…"):
          task==="majors"?L("Comparing coursework and projects…","正在对照课程和项目…","正在比較課程和項目…"):
          L("Checking the details…","正在核对资料…","正在核對資料…"));
        const result=await answer({task,context:ctx,question:text,preset:false,detailed:false,history},ctrl.signal,value=>{
          if(!ctrl.signal.aborted && current().scope===scope){
            onPreview?.(value);
            onStatus?.(L("Writing…","正在回答…","正在回答…"));
          }
        });
        if(signal.aborted || current().scope!==scope || list && list.revision!==finder.summary().revision)throw stopped();
        const actions=chatActions(info,ctx);
        const cards=directions.slice(0,2).map(({s:subject})=>({
          title:M.label(subject),meta:L(...subject.concept),
          actions:[action(L("Explore","了解专业","認識專業"),()=>majors.actions["topic-detail"]({dataset:{topic:subject.id}}),true),
            action(L("Find schools","查找院校","查找院校"),()=>{panel.close();ui.explore([subject.id]);})],
        }));
        if(list && Number.isInteger(result.pick) && list.items[result.pick-1])cards.push(card(list.items[result.pick-1]));
        return {...result,actions,cards};
      }catch(error){
        if(signal.aborted)throw stopped();
        if(ctrl.signal.aborted)throw new Error("timeout");
        throw error;
      }finally{
        clearTimeout(timer);signal.removeEventListener("abort",stop);
      }
    }
    panel=window.UniPathAssistant.create({describe,route,conversational:intent.conversational,ask:respond,reconnect,error:ui.serviceError,
      runAction:id=>{if(!handles.has(id))throw new Error("expired");return handles.get(id)();}});
    return {refresh:panel.refresh,open:panel.open,close:panel.close,fromSearchBar:panel.fromSearchBar,
      reset(){homeSearch=null;handles.clear();panel.reset();},destroy(){handles.clear();panel.destroy();}};
  }
  window.UniPathAssistantBridge={create};
})();
