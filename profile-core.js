// Shared record checks for the form, local extraction and the signed service.
((root)=>{
  "use strict";
  const limits=Object.freeze({
    displayName:56,currentSchool:120,curriculum:80,schoolLocation:90,graduationYear:4,
    gpa:60,satScore:40,actScore:32,englishTest:120,otherTests:360,
    certifications:800,achievements:1200,activities:1200,entryYear:4,goalNotes:480,interests:200,
  });
  const approved=new Set(["currentSchool","curriculum","graduationYear","year","gpa","satScore","actScore",
    "englishTest","otherTests","certifications","achievements","activities","grade"]);
  const additive=new Set(["otherTests","certifications","achievements","activities"]);
  const seasons=["fall","winter","spring","summer"];
  const currencies=[...new Set(["USD","GBP","AUD","CAD","HKD","SGD","CNY","EUR","JPY",...(root.UniPathWorld?.currencies||[])])];
  const destinations=new Set(root.UniPathWorld?.codes||["US","GB","CA","AU","HK","SG"]);
  const string=(v,limit)=>typeof v==="string"?v.trim().slice(0,limit):"";
  const clean=v=>string(v,16000).normalize("NFKC").toLowerCase().replace(/[\s,，。:：|]/gu,"");
  const unique=(v,n,accept)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==="string"&&accept(x)))].slice(0,n):[];
  function grade(raw) {
    return {subject:string(raw?.subject,90),score:string(raw?.score,55),term:string(raw?.term,60)};
  }
  function normalize(p) {
    const result={...p};
    for(const [k,n] of Object.entries(limits))if(Object.hasOwn(result,k))result[k]=string(p[k],n);
    if("entrySeason" in result&&!seasons.includes(p.entrySeason))result.entrySeason="";
    if("currency" in result&&!currencies.includes(p.currency))result.currency="";
    if("annualBudget" in result)result.annualBudget=/^\d{1,9}$/.test(p.annualBudget)?String(p.annualBudget):"";
    for(const key of ["graduationYear","entryYear"])if(result[key] && !/^20\d{2}$/.test(result[key]))result[key]="";
    if("targetSubjects" in result)result.targetSubjects=unique(p.targetSubjects,6,id=>root.UniPathSubjects?.some(s=>s.id===id));
    if("destinations" in result)result.destinations=unique(p.destinations,6,x=>destinations.has(x));
    if("campusPriorities" in result)result.campusPriorities=unique(p.campusPriorities,6,x=>["firstYear","housing","transit","warm","cool"].includes(x));
    if("subjectGrades" in result)result.subjectGrades=Array.isArray(p.subjectGrades)?p.subjectGrades.slice(0,90).map(grade).filter(g=>g.subject&&g.score):[];
    if("setupVersion" in result && p.setupVersion!==1)delete result.setupVersion;
    if("recordSources" in result) result.recordSources=Array.isArray(p.recordSources)?p.recordSources.slice(0,120).filter(s=>approved.has(s?.key)).map(s=>({
      key:s.key,name:string(s.name,160),value:string(s.value,400),subject:string(s.subject,90),term:string(s.term,60)
    })):[];
    return result;
  }
  function plausible(key,value) {
    if(!value || /[\u0000-\u0008\u000e-\u001f<>]|https?:\/\/|[\w.+-]+@[\w.-]+\.\w+/i.test(value))return false;
    if(key==="year")return ["9","10","11","12"].includes(value);
    if(key==="graduationYear")return /^20\d{2}$/.test(value);
    if(key==="satScore"||key==="actScore") {
      const sat=key==="satScore",n=value.match(sat?/(?:^|\D)(\d{3,4})(?!\d)/:/(?:^|\D)(\d{1,2})(?!\d)/);
      return !!n && (sat ? +n[1]>=400 && +n[1]<=1600 : +n[1]>=1 && +n[1]<=36);
    }
    if(key==="gpa" || key==="englishTest")return /\d/.test(value);
    if(key==="grade")return /^[\p{L}\d%+.,/()'" —–−-]{1,55}$/u.test(value) && !/\d{6}/.test(value);
    return !/\d{9}/.test(value);
  }
  // A text result needs a verbatim supporting excerpt from the cited page.
  // Image results are explicitly marked for human checking against the preview.
  function verify(raw,documents) {
    const records=[],seen=new Set();
    if(!Array.isArray(raw?.records))return records;
    for(const v of raw.records.slice(0,100)) {
      const key=v?.key;
      if(!approved.has(key) || !Number.isInteger(v.source) || v.source<1 || v.source>documents.length)continue;
      const doc=documents[v.source-1];
      const proof=string(v.evidence,240);
      const value=string(v.value,key==="grade"?55:Math.min(limits[key]||2,260));
      const subject=key==="grade"?string(v.subject,90):"";
      const term=key==="grade"?string(v.term,60):"";
      if(!proof || !plausible(key,value) || (key==="grade" && (!subject || !plausible("subject",subject))))continue;
      if(!doc.image) {
        const excerpt=clean(proof);
        const body=clean(doc.text);
        const claimed=clean(value);
        if(!excerpt || !claimed || !body.includes(excerpt) || !excerpt.includes(claimed))continue;
        if(/\d/.test(claimed)){
          // Do not accept fragments such as "3.8" from 3.89 or "95" from 195.
          const parts=value.normalize("NFKC").match(/\d+(?:\.\d+)?/g)||[];
          const written=proof.normalize("NFKC").match(/\d+(?:\.\d+)?/g)||[];
          const onPage=doc.text.normalize("NFKC").match(/\d+(?:\.\d+)?/g)||[];
          if(parts.some(n=>!written.includes(n)||!onPage.includes(n)))continue;
        }
        if(subject && !excerpt.includes(clean(subject)))continue;
        if(term && !body.includes(clean(term)))continue;
      }
      const row={key,value,subject,term,evidence:proof,source:v.source};
      const id=JSON.stringify([key,clean(value),clean(subject),clean(term),v.source]);
      if(!seen.has(id)){records.push(row);seen.add(id);}
    }
    return records;
  }
  function proposalKey(v) {
    if (v.key==="grade")return "grade|"+clean(v.subject)+"|"+clean(v.term);
    return additive.has(v.key)?v.key+"|"+clean(v.value):v.key;
  }
  function existing(p,v) {
    if (v.key==="grade")return p.subjectGrades?.find(g=>proposalKey({...g,key:"grade"})===proposalKey(v))?.score||"";
    if (additive.has(v.key))return clean(p[v.key]).includes(clean(v.value))?v.value:"";
    return p[v.key]||"";
  }
  function plan(p,records,documents) {
    const options=[];
    for(const row of records){
      const id=proposalKey(row);
      const duplicate=options.find(x=>x.group===id && clean(x.value)===clean(row.value));
      if(duplicate){duplicate.citations.push(row);continue;}
      const before=existing(p,row);
      options.push({...row,group:id,citations:[row],before,unchanged:!!before && clean(before)===clean(row.value)});
    }
    for(const opt of options){
      opt.conflict=options.some(x=>x!==opt && x.group===opt.group) || !!opt.before&&!opt.unchanged;
      opt.chosen=!opt.conflict && !opt.unchanged && opt.citations.some(x=>!documents[x.source-1].image);
    }
    const groups=new Map();
    for(const x of options){
      if(!groups.has(x.group))groups.set(x.group,[]);
      groups.get(x.group).push(x);
    }
    return [...groups.values()].sort((a,b)=>Number(b.some(x=>x.conflict))-Number(a.some(x=>x.conflict))).flat();
  }
  function apply(p,choices,documents) {
    const out={...p,subjectGrades:(p.subjectGrades||[]).filter(g=>g.subject||g.score||g.term),recordSources:[...(p.recordSources||[])]};
    const seen=new Set();
    for(const x of choices){
      if(!x.chosen||x.unchanged||seen.has(x.group))continue;
      seen.add(x.group);
      if(x.key==="grade"){
        const i=out.subjectGrades.findIndex(g=>proposalKey({...g,key:"grade"})===x.group);
        const g=grade({subject:x.subject,term:x.term,score:x.value});
        if(i!==-1)out.subjectGrades[i]=g;
        else if(out.subjectGrades.length<90)out.subjectGrades.push(g);
        else throw new Error("capacity");
      }else if(additive.has(x.key)){
        const next=[out[x.key],x.value].filter(Boolean).join("\n");
        if(next.length>limits[x.key])throw new Error("capacity");
        out[x.key]=next;
      }else out[x.key]=x.value;
      out.recordSources=out.recordSources.filter(s=>proposalKey(s)!==x.group);
      for(const r of x.citations){
        out.recordSources.unshift({key:x.key,subject:x.subject,term:x.term,value:x.value,name:documents[r.source-1].name});
      }
    }
    return out;
  }
  const data={limits,approved,additive,seasons,currencies,normalize,grade,clean,verify,plan,apply,existing,proposalKey};
  if(typeof module!=="undefined" && module.exports)module.exports=data;
  else root.UniPathProfileCore=data;
})(globalThis);
