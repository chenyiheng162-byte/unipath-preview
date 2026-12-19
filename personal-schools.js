// Optional, workspace-local records for destinations and campuses not yet listed.
(() => {
  "use strict";
  const A=window.Admissions, W=window.UniPathWorkspace;
  const {localize:L}=window.UniPathI18n;
  const string=(v,n)=>typeof v==="string"?v.replace(/[\x00-\x1F<>]/g,"").trim().slice(0,n):"";
  function website(value){
    if(!value)return "";
    try{
      const url=new URL(value);
      if(!W.safeUrl(value)||url.port||url.search||url.hash||url.href.length>360 ||
        !/^(?:[a-z0-9-]+\.)+[a-z]{2,30}$/.test(url.hostname)||
        /\.(?:local|internal|localhost|test|invalid)$/.test(url.hostname))return "";
      return url.href;
    }catch{return "";}
  }
  function normalize(rows){
    if(!Array.isArray(rows))return [];
    const records=new Map();
    for(const raw of rows){
      if(!raw||!/^personal-[a-z0-9-]{8,72}$/.test(raw.id) || typeof raw.id!=="string" ||
          typeof raw.country!=="string" || !Object.hasOwn(A.countryOptions,raw.country))continue;
      const item={id:raw.id,country:raw.country,name:string(raw.name,145),city:string(raw.city,78),website:website(raw.website)};
      if(item.name && (!raw.website || item.website))records.set(item.id,item);
    }
    return [...records.values()];
  }
  function create(ui){
    const {e,btn,dialog}=ui;
    const all=()=>ui.state.personalSchools||[];
    function show(id){
      const row=all().find(v=>v.id===id);
      const initial=row||{name:ui.filters.query||"",country:ui.country,city:"",website:""};
      const countries=Object.fromEntries(Object.entries(A.countryOptions).sort((a,b)=>a[1].localeCompare(b[1],window.UniPathI18n.locale)));
      const title=L("My school entries","我补充的院校","我補充的院校");
      const locked=row && ui.state.applications.some(a=>a.schoolId===id);
      const label=L("School or campus name","学校或校区名称","學校或校區名稱");
      const hint=L("Saved in this browser and in your backups. Other visitors won’t see this entry. Verify the school and degree before applying.",
        "仅保存在此浏览器和你的备份中，其他访客看不到。申请前请自行核对学校和学位资质。","只儲存在此瀏覽器和你的備份，其他訪客看不到。申請前請自行核對院校和學位資格。");
      const remove=locked?L("This entry is linked to an application. You can edit it without losing your work.","已关联申请，暂不能移除。修改名称不会影响计划。","已連結申請，暫不能移除。修改名稱不會影響計劃。"):"";
      ui.open({type:"personal-school",id:row?.id||""},row?L("Edit school entry","修改院校","修改院校"):L("Add a missing school","补充院校","補充院校"),`
        <p class="note">${hint}</p>
        <form class="up-stack personal-school-form" id="personal-school">
          <label class="field"><span>${label}</span><input name="schoolName" maxlength="145" required value="${e(initial.name)}" autocomplete="off"></label>
          ${ui.selectField("personalCountry",L("Country or region","国家或地区","國家或地區"),countries,initial.country,L("Select a destination","选择目的地","選擇目的地"))}
          <label class="field"><span>${L("City (optional)","城市（可选）","城市（可選）")}</span><input name="city" maxlength="78" value="${e(initial.city)}"></label>
          <label class="field"><span>${L("Institution website (optional)","学校官网（可选）","學校官網（可選）")}</span><input type="url" name="website" placeholder="https://" maxlength="360" value="${e(initial.website)}"></label>
          <div class="personal-alert" role="status"></div>
          <div class="button-row">
            <button type="submit" class="button button-dark">${row?L("Save changes","保存修改","儲存修改"):L("Save to shortlist","加入收藏","加入收藏")}</button>
            ${row&&!locked?btn("remove-personal",L("Remove from workspace","从工作区移除","從工作區移除"),{school:id}):""}
            ${btn("close-dialog",L("Cancel","取消","取消"))}
          </div>
          ${remove?`<p class="note">${remove}</p>`:""}
        </form>
        ${all().length?`<section class="personal-list"><h3>${title} · ${all().length}</h3>
        ${all().map(x=>`<div class="up-between"><span>${e(x.name)} · ${e(A.countryOptions[x.country])}</span>
          <div class="up-meta">${btn("school-detail",L("Open","查看","查看"),{school:x.id})}${btn("personal-school",L("Edit","修改","修改"),{school:x.id})}</div></div>`).join("")}</section>`:""}`);
      dialog.querySelector('[name="schoolName"]')?.focus({preventScroll:true});
    }
    function save(form){
      if(ui.context?.type!=="personal-school"||!form.reportValidity())return;
      const fields=new FormData(form),id=ui.context.id||"personal-"+crypto.randomUUID();
      const item={id,name:string(fields.get("schoolName"),145),country:fields.get("personalCountry"),
        city:string(fields.get("city"),78),website:website(fields.get("website"))};
      const note=form.querySelector(".personal-alert");
      if(!item.name||!item.country || !Object.hasOwn(A.countryOptions,item.country)){
        note.textContent=L("Enter a name and select a destination.","填写校名并选择目的地。","填寫校名並選擇目的地。");return;
      }
      if(fields.get("website")&&!item.website){
        note.textContent=L("Use an HTTPS homepage without sign-in or query parameters.","请填写不带登录信息或查询参数的 HTTPS 官网地址。","請填寫不含登入資訊或查詢參數的 HTTPS 官網網址。");return;
      }
      const same=s=>s.id!==id&&s.country===item.country&&[s.name,s.englishName].some(n=>W.clean(n)===W.clean(item.name))
        &&(!item.city || !s.city || W.clean(s.city)===W.clean(item.city));
      const duplicate=all().find(same)||A.schools.find(same);
      if(duplicate){
        note.innerHTML=`${L("A matching entry already exists.","已有同名学校。","已有同名院校。")} ${btn("school-detail",L("View school","查看院校","查看院校"),{school:duplicate.id},"outline")}`;return;
      }
      const copy=all().filter(x=>x.id!==id);copy.push(item);
      ui.state.personalSchools=copy;
      A.usePersonal(copy);
      if(!ui.context.id&&!ui.state.saved.includes(id))ui.state.saved.push(id);
      ui.save();dialog.close();ui.render();ui.showSchool(id);
    }
    function remove(button){
      const id=button.dataset.school;
      if(!all().some(s=>s.id===id)||ui.state.applications.some(a=>a.schoolId===id))return;
      if(!window.confirm(L("Remove this school from your entries and shortlist?","从我的院校和收藏中移除这所学校？","從我的院校及收藏移除這所學校？")))return;
      ui.state.personalSchools=all().filter(s=>s.id!==id);ui.state.saved=ui.state.saved.filter(v=>v!==id);
      delete ui.state.life[id];
      A.usePersonal(all());ui.save();dialog.close();ui.render();
    }
    return {actions:{"personal-school":b=>show(b.dataset.school),"remove-personal":remove},forms:{"personal-school":save}};
  }
  window.UniPathPersonalSchools={create,normalize};
})();
