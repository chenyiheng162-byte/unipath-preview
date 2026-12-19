// The core catalog remains curated. This layer adds sourced directory entries.
// A registry entry provides identity and location, never admission requirements.
(() => {
  "use strict";
  const world=window.UniPathWorld, loader=window.UniPathDirectoryLoad;
  if(!world)return;
  if(!window.UniPathWorldData){
    if(loader)world.deferred=async()=>{
      const data=await loader.load();
      if(!world.catalog)install(data);
      return world.catalog;
    };
    return;
  }
  install(window.UniPathWorldData);

  function install(data){
    const {localize:L}=window.UniPathI18n;
    const moe="https://www.moe.gov.cn/jyb_xxgk/s5743/s5744/202606/t20260618_1441074.html";
    const origins={
      "p-mim":"https://es.dsedj.gov.mo/studyinmacau/en/institutions.html",
      "p-esfsm":"https://es.dsedj.gov.mo/studyinmacau/en/institutions.html",
    };
    const empty=Object.freeze([]);
    const regions={northeast:"CT MA ME NH NJ NY PA RI VT",midwest:"IA IL IN KS MI MN MO ND NE OH SD WI",south:"AL AR DC DE FL GA KY LA MD MS NC OK SC TN TX VA WV",west:"AK AZ CA CO HI ID MT NM NV OR UT WA WY"};
    const usAreas=new Map(Object.entries(regions).flatMap(([key,s])=>s.split(" ").map(code=>[code,key])));
    const sourceFor=(key,site)=>key[0]==="c"?moe:key[0]==="r"?"https://ror.org/"+key.slice(1):
      key[0]==="u"?"https://nces.ed.gov/collegenavigator/?id="+key.slice(1):
      key[0]==="w"?"https://www.wikidata.org/wiki/"+key.slice(1):
      key.startsWith("p-usp-")?"https://www.usp.ac.fj/handbookandcalendar2026/regional-campus-contact-details-copy/":
      origins[key] || (key[0]==="h"?"https://github.com/Hipo/university-domains-list":site);
    function description(s){
      const level=s.worldLevel;
      const k=s.id.slice(2);
      if(k[0]==="c"){
        const category=level==="b"?L("undergraduate institution","普通本科院校","普通本科院校"):
          level==="v"?L("higher vocational / short-cycle college","普通专科院校","普通專科院校"):
          L("adult higher education","成人高等学校","成人高等學校");
        return L("China Ministry of Education, June 2026","教育部全国高等学校名单，2026 年 6 月","教育部全國高等學校名單，2026 年 6 月")+" · "+category+" · "+k.slice(1);
      }
      if(k[0]==="u")return "IPEDS 2024 · "+(level==="g"?L("Graduate programs only in this snapshot","该快照仅列研究生课程","該快照僅列研究生課程"):
        level==="j"?L("Two-year institution","两年制院校","兩年制院校"):L("Four-year or longer institution","四年制及以上院校","四年制及以上院校"));
      if(k.startsWith("p-usp-"))return L("Regional campus of the University of the South Pacific. Check which courses are delivered here.","南太平洋大学区域校区，请核对在当地开设的课程。","南太平洋大學區域校區，請核對在當地開設的課程。");
      const provider=k[0]==="r"?"ROR":k[0]==="w"?"Wikidata":k[0]==="h"?"Hipo":L("Provider directory","院校名录","院校名錄");
      return provider+" · "+L("Check program availability, degree issuer and admission requirements with the institution.","请向院校核对当季招生项目、学位授予方和入学要求。","請向院校核對當季招生課程、學位頒授方及入學要求。");
    }
    const rows=new Map(),all=[];
    for(const [cc,list] of Object.entries(data.rows)){
      for(const row of list){
        // id, display name, city, homepage, Chinese name, aliases, region, level,
        // linked record or admissions page, traditional Chinese, city in Chinese.
        const [key,name,city,site,zh,aliases,area="",flags="",ref=""]=row;
        const id="w-"+key;
        const university=site?"https://"+site:"";
        const admissions=key[0]==="u" && ref?"https://"+ref:university;
        const school={id,country:cc,name,shortName:name,englishName:name,city,state:area,website:university,
          admissionsUrl:admissions,noteUrl:sourceFor(key,university),directoryOnly:true,worldDirectory:true,
          majorIds:empty,pastAreas:empty,worldLevel:flags.slice(0,1),
          region:cc==="US"?usAreas.get(area):undefined,
          type:flags[1]==="p"?"private":flags[1]==="s"?"public":undefined};
        if(admissions===university && university)window.UniPathHomePages?.add(university);
        rows.set(id,row);all.push(school);
      }
    }
    // Country labels stay out of each record's search string. This avoids
    // making a prefix like "US" match every place containing those letters.
    const fold=s=>String(s||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase()
      .replace(/['’]/g,"").replace(/&/g," and ").replace(/[^\p{L}\p{N}]+/gu," ").replace(/(\p{Script=Han}) +(?=\p{Script=Han})/gu,"$1").trim();
    const labels=new Map();
    const perCountry=new Map();
    for(const [code,names] of Object.entries(world.labels)) {
      const group=[...names,...(world.aliases[code]||[])];
      perCountry.set(code,fold(group.join(" ")));
    }
    function index(s){
      let record=labels.get(s.id);
      if(record)return record;
      const r=rows.get(s.id);
      const direct=[...new Set([r[1],r[4],r[9]].filter(Boolean).map(fold))];
      const aliases=(r[5]||"").split("|").filter(Boolean).map(fold);
      const city=[r[2],r[10],r[6]].filter(Boolean).map(fold);
      const combined=" "+[...direct,...aliases,...city].join(" ");
      record={direct,aliases,city,combined};labels.set(s.id,record);return record;
    }
    function priority(s,terms,term,literal){
      if(!term)return 0;
      const record=index(s);
      const country=perCountry.get(s.country);
      for(let i=0;i<terms.length;i++){
        const word=terms[i];
        if(record.combined.includes(word) || country?.includes(word))continue;
        return -1;
      }
      const {direct,aliases,city}=record;
      if(direct.includes(term))return direct[0]===term?9.75:9.5;
      if(direct.includes("the "+term))return 9.25;
      if(aliases.includes(term))return 8.25;
      if(direct.some(v=>v.startsWith(term)))return 7;
      if(direct.some(v=>v.endsWith(" "+term)))return 6;
      if(aliases.some(v=>v.startsWith(term)))return 5;
      if(city.includes(term))return 3;
      if(direct.some(v=>v.includes(term)))return 2;
      if(terms.some((w,i)=>/^[a-z0-9]{1,3}$/.test(w)&&!record.combined.includes(" "+w)&&!country?.includes(w)))return -1;
      return 1;
    }
    function localized(s,language) {
      const row=rows.get(s.id);
      const label=language===1?(row[9]||row[4]):language===0?row[4]:"";
      const city=language>=0&&row[10]?row[10]:row[2];
      return {...s,name:label||s.name,shortName:label||s.name,city,description:description(s)};
    }
    world.catalog={all,localized,priority,description,extras:data.aliases};
  }
})();
