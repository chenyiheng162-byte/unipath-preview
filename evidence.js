(() => {
  "use strict";
  const {localize:L} = window.UniPathI18n;
  const us = window.UniPathUS;
  const records = window.UniPathCourseNotes || [];
  const sources = window.UniPathSourceStatus;
  const lookup = new Map();
  const published = new Map();
  const uc = new Set(["uc-berkeley","ucla","uc-san-diego","uc-irvine","uc-davis","ucsb","ucsc","ucr","uc-merced"]);
  const families = {
    "computer-science":["11","30.3101","30.7001","14.0903"],
    engineering:["14","15"],
    business:["52","45.06","30.7102","30.7104","30.4901","27.0305"],
    "life-sciences":["01","03","26","30.2701","30.3201"],
    "social-sciences":["04.03","05","09","12.04","13","19","22","42","43","44","45","30.20","30.25","30.51"],
    "arts-design":["04.02","04.06","04.09","10","50","11.0801","11.0803"],
    mathematics:["27","30.0801","30.3001","30.7001","14.3701"],
    physical:["40","30.1801","30.3501","30.3801"],
    health:["51","30.1901","31.0505"],
    humanities:["16","23","24","30.13","30.22","30.52","38","39","54"],
  };
  function groups(code) {
    return Object.keys(families).filter(key => families[key].some(prefix => code.startsWith(prefix)));
  }
  const terms = text => String(text || "").normalize("NFKC").toLowerCase().match(/[a-z0-9]+|[\p{Script=Han}]+/gu) || [];
  const index = new Map(Object.entries(us.labels).map(([code,label])=>{
    const topics = (window.UniPathSubjects || []).filter(x => x.cip.includes(code));
    return [code,{code,label,areas:groups(code),topics:topics.map(x=>x.id),
      terms:terms([label,...topics.flatMap(t=>[...t.name,t.alias || ""])].join(" "))}];
  }));
  for (const [id,data] of Object.entries(us.schools)) lookup.set(id, data.fields.map(code => index.get(code)));
  const timeline = id => us.schools[id];
  const nav = (id,hash="") => us.schools[id] ? "https://nces.ed.gov/collegenavigator/?id="+us.schools[id].unit+hash : "";
  const scorecard = id => us.schools[id] ? "https://collegescorecard.ed.gov/school/?"+us.schools[id].unit : "";
  const idFor = (id,title) => id+"\n"+title;
  const directoryIndex = new Map();
  const directories = window.UniPathDirectories;
  const listings = new Map(Object.entries(directories?.schools || {}));
  for (const [id,programs] of Object.entries(window.UniPathDirectoryPrograms?.schools || {})) {
    if (listings.has(id)) throw new Error("Repeated campus directory "+id);
    listings.set(id, {
      checked:window.UniPathDirectoryPrograms.checked,
      topics:programs.map(([topic])=>topic),
      titles:Object.fromEntries(programs.map(([topic,title])=>[topic,title])),
      links:Object.fromEntries(programs.map(([topic,,url])=>[topic,url])),
    });
  }
  for (const [schoolId, listing] of listings) {
    for (const id of listing.topics) {
      const subject = window.UniPathSubjects.find(v=>v.id===id);
      if (!subject) throw new Error("Unknown subject "+id);
      const title = listing.titles?.[id] || subject.name[0];
      const url = listing.links?.[id] || listing.url;
      const detail = [
        "Field guide · "+subject.concept[0]+".",
        "学科简介 · "+subject.concept[1]+"。",
        "學科簡介 · "+subject.concept[2]+"。",
      ];
      const source = {id, title, url, scope:listing.scope || "", checked:listing.checked || directories.checked};
      directoryIndex.set(idFor(schoolId,title),source);
      window.UniPathPrograms.push({schoolId,title,url,detail,majorId:subject.area,topicId:id,
        keywords:[subject.alias,...subject.name,source.scope].join(" ")});
    }
  }
  const directory = (id,title) => directoryIndex.get(idFor(id,title));
  for (const note of records) {
    let program = window.UniPathPrograms.find(p=>p.schoolId === note.schoolId && p.title === note.title);
    if (!program) {
      program = {schoolId:note.schoolId,title:note.title,majorId:note.majorId,detail:note.detail,url:note.source,keywords:note.keywords};
      window.UniPathPrograms.push(program);
    }
    published.set(idFor(note.schoolId,note.title),note);
    program.keywords = [program.keywords, note.route, ...note.requirement].filter(Boolean).join(" ");
  }
  function course(id,title) { return published.get(idFor(id,title)); }
  let lastQuery = "", lastMatches = new Set();
  const history = (id,major,query) => {
    const words = terms(query);
    if (query?.trim() && !words.length) return [];
    const list = lookup.get(id) || [];
    if (!major && !words.length) return list.slice();
    if (words.length && lastQuery !== words.join(" ")) {
      // Each distinct CIP field is matched once per query, even if many campuses report it.
      lastQuery=words.join(" ");
      lastMatches=new Set([...index.values()].filter(x=>words.every(w=>x.terms.some(term=>
        /^[a-z0-9]{1,3}$/.test(w) ? term===w : term.includes(w)))));
    }
    return list.filter(x=>(!major || x.areas.includes(major)) && (!words.length || lastMatches.has(x)));
  };
  function fitsTopic(subject, item) {
    if (item.topicId) return subject.id===item.topicId;
    const title = item.title.toLowerCase();
    return [subject.name[0],...(subject.direct || [])].some(label => new RegExp("(^|[^a-z])"+label.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"([^a-z]|$)").test(title));
  }
  function evidenceForTopic(id,subject) {
    const example = window.Admissions.programsFor(id).find(p=>fitsTopic(subject,p));
    const record = (lookup.get(id) || []).find(x => x.topics.includes(subject.id));
    return { example, record };
  }
  const entry = (url,en,zh,tw,cycle="") => ({url,note:L(en,zh,tw),cycle,date:"2026-12-11",value:"yes"});
  function publishedLife(id) {
    const first = {
      mit: entry("https://housing.mit.edu/housing-information/living-campus/housing-eligibility",
        "MIT lists guaranteed housing for eligible registered undergraduates. Check the conditions.",
        "MIT 为符合条件的注册本科生提供住宿保障，请核对资格。","MIT 為符合條件的註冊本科生提供住宿保障，請核對資格。"),
      stanford:entry("https://facts.stanford.edu/campus-life",
        "Stanford lists a four-year housing guarantee for entering first-year undergraduates.",
        "斯坦福列出本科新生四年住宿保障。","史丹福列出本科新生四年住宿保障。"),
      oxford:entry("https://www.ox.ac.uk/students/life/accommodation",
        "Colleges provide accommodation in first year and at least one further year.",
        "学院为本科第一年和至少另外一年提供住宿。","學院為本科第一年及至少另外一年提供住宿。"),
      "ubc-vancouver":entry("https://vancouver.housing.ubc.ca/apply/get-ready-to-apply/eligibility/first-year-guarantee/",
        "Conditional first-year housing guarantee. Check campus, eligibility and separate housing deadlines.",
        "新生住宿保障有条件，需核对校区、资格和单独的住宿截止日。","新生住宿保障有條件，需核對校區、資格及獨立的住宿截止日。","2027"),
      waterloo:entry("https://uwaterloo.ca/future-students/residence/guarantee",
        "Conditional guarantee. Meet the offer, housing form and deposit deadlines.",
        "有条件保障。请分别核对接受录取、填表和交订金的日期。","有條件保障。請分別核對接受錄取、填表及繳付訂金的日期。","2027"),
    }[id];
    const transit = {
      stanford:entry("https://transportation.stanford.edu/getting-stanford/marguerite",
        "The Marguerite shuttle connects campus and the Palo Alto Transit Center.",
        "Marguerite 接驳车连接校园与帕洛阿尔托交通中心。","Marguerite 接駁車連接校園與帕洛阿爾托交通中心。"),
      "ubc-vancouver":entry("https://planning.ubc.ca/transportation/transit/u-pass-compass-card",
        "U-Pass BC offers regional transit to eligible students. Check fees and your route.",
        "符合资格的学生可用 U-Pass BC 搭乘区域公交，请核对费用和路线。","符合資格的學生可用 U-Pass BC 乘搭區域公共交通，請核對費用及路線。"),
    }[id];
    const record = timeline(id);
    const housing = record?.housing == null ? null : {
      value:record.housing ? "yes" : "no", historical:true, url:nav(id,"#general"),date:record.checked || us.checked,cycle:"2023–24",
      note:L("Historical institution-managed housing, on or off campus. Recheck availability.",
        "历史记录包含校内或校外由学校管理的住房，请核对当前供应。","歷史記錄包括校內或校外由學校管理的住房，請核對現時供應。"),
    };
    return {firstYear:first,housing:first || housing,transit};
  }
  function climate(id) {
    const normal = timeline(id)?.climate;
    return normal && { ...normal, date:timeline(id).checked || us.checked, cycle:"1991–2020",
      url:"https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/access/"+normal.station+".csv",
      note:normal.celsius+" °C · "+normal.name+" · "+normal.km+" km"};
  }
  function fact(state,id,key) {
    const mine = state.life[id]?.[key];
    const station = climate(id);
    const built = key === "warm" || key === "cool" ? station && {...station,value:(key === "warm" ? station.celsius >= 16 : station.celsius <= 12) ? "yes" : "no"} :
      publishedLife(id)[key];
    if (mine && built && !built.historical && built.value !== mine.value) return {...mine,conflict:built,value:"unknown",mine:true};
    return mine ? {...mine,mine:true} : built;
  }
  function writing(id) {
    if (uc.has(id)) return {source:"https://admission.universityofcalifornia.edu/how-to-apply/applying-as-a-first-year/personal-insight-questions.html", limit:350,
      detail:L("UC first-year applicants choose four of eight questions. Check the current prompts.","UC 本科新生申请从八题中选四题，请核对当季原题。","UC 本科新生申請從八題中選四題，請核對當季原題。"),
      topics:L(["Leadership","Creativity","Talent","Educational opportunity or barrier","Challenge","Academic interest","Community","What else sets you apart"],
        ["领导力","创造力","特长","教育机会或阻碍","重大挑战","学术兴趣","社区贡献","其他独特之处"],
        ["領導力","創造力","專長","教育機會或阻礙","重大挑戰","學術興趣","社區貢獻","其他獨特之處"])};
    if (id === "stanford") return {source:"https://admission.stanford.edu/apply/first-year/apply.html",
      detail:L("Stanford first-year questions 1–5 take 3–50 words each. The three longer essays take 100–250 words each. Confirm the prompt in your account.",
        "斯坦福本科新生前五题每题 3–50 词，三篇短文每篇 100–250 词。请在申请系统核对原题。",
        "史丹福本科新生前五題每題 3–50 詞，三篇短文每篇 100–250 詞。請在申請系統核對原題。"),
      limits:[50,50,50,50,50,250,250,250],
      topics:L(["Society","Summers","History","Responsibility","Five priorities","Curiosity","Roommate","Contribution"],
        ["社会问题","两年暑假","历史时刻","个人职责","五个重要事物","好奇心","室友","独特贡献"],
        ["社會問題","兩年暑假","歷史時刻","個人職責","五個重要事物","好奇心","室友","獨特貢獻"])};
    if (id === "mit") return {source:"https://mitadmissions.org/apply/firstyear/essays-activities-academics/",
      detail:L("MIT 2026–27 short responses vary in length. Confirm each limit in your portal.","MIT 2026–27 短答长度各异，请在系统中核对每题字数。","MIT 2026–27 短答長度各異，請在系統中核對每題字數。"),
      topics:L(["Academic direction","Learning your own way","Future impact","Unexpected challenge"],
        ["学术方向","自己的学习路径","未来影响","意外挑战"],["學術方向","自己的學習路徑","未來影響","意外挑戰"])};
    return null;
  }
  // Institution-level rules have a separate source and scope from course-level notes.
  const tests = {
    mit:"https://mitadmissions.org/apply/firstyear/tests-scores/",
    stanford:"https://admission.stanford.edu/apply/first-year/testing.html",
    yale:"https://admissions.yale.edu/standardized-testing",
    brown:"https://admission.brown.edu/first-year/standardized-tests",
    caltech:"https://www.admissions.caltech.edu/apply/first-year-applicants/standardized-tests",
    cornell:"https://admissions.cornell.edu/policies/standardized-testing-policy",
    "johns-hopkins":"https://apply.jhu.edu/how-to-apply/application-deadlines-requirements/standardized-testing/",
  };
  function schoolRule(id) {
    const rule = (url, en, zh, tw, otherSource) => ({url, note:L(en,zh,tw), otherSource, date:"2026-12-12"});
    if (uc.has(id)) return rule("https://admission.universityofcalifornia.edu/admission-requirements/first-year-requirements/",
      "UC’s A–G route requires at least 15 courses, 11 before senior year, all with grades of C or higher. Minimum A–G GPA is 3.0 for California residents and 3.4 for nonresidents. Check your school system. UC excludes SAT and ACT scores from selection.",
      "UC 的 A–G 路径至少需 15 门课，最后一学年开始前完成其中 11 门，单科不低于 C。加州居民 A–G GPA 最低 3.0，非居民 3.4。请核对所在课程体系。录取评审不计 SAT 或 ACT。",
      "UC 的 A–G 路徑至少需 15 門課，最後一學年開始前完成其中 11 門，單科不低於 C。加州居民 A–G GPA 最低 3.0，非居民 3.4。請核對所屬課程體系。取錄評審不計 SAT 或 ACT。",
      "https://admission.universityofcalifornia.edu/how-to-apply/applying-as-a-first-year/filling-out-the-application.html");
    if (id==="princeton") return rule("https://admission.princeton.edu/apply/standardized-testing",
      "Fall 2027 entry is test optional. For fall 2028 entry, Princeton requires SAT or ACT scores, with an exception for active military personnel.",
      "2027 秋季入学可自选是否交标化成绩。2028 秋季入学须交 SAT 或 ACT，现役军人有例外。",
      "2027 秋季入學可自選是否提交標準化成績。2028 秋季入學須交 SAT 或 ACT，現役軍人有例外。");
    if (id==="harvard") return rule("https://college.harvard.edu/admissions/apply/application-requirements",
      "Plan for the SAT or ACT. Harvard lists alternative tests only for exceptional access barriers.",
      "通常须交 SAT 或 ACT。仅在无法参加考试等特殊情况下，哈佛才列出替代考试方案。",
      "通常須交 SAT 或 ACT。僅在無法參加考試等特殊情況下，哈佛才列出替代考試方案。");
    if (id==="upenn") return rule("https://admissions.upenn.edu/how-to-apply/preparing-your-application/testing",
      "Penn requests the SAT or ACT for 2026–27. A hardship waiver is available. Check the last eligible test date for your round.",
      "宾大在 2026–27 申请季要求 SAT 或 ACT。因困难无法参加考试时可申请豁免。请核对本轮认可的最后考试日期。",
      "賓大在 2026–27 申請季要求 SAT 或 ACT。因困難無法參加考試時可申請豁免。請核對本輪認可的最後考試日期。");
    if (id==="dartmouth") return rule("https://admissions.dartmouth.edu/apply/testing-policy",
      "US high school students need an SAT or ACT score. Students attending school outside the US can also check AP, IB Diploma, A Level or national exam routes.",
      "就读美国高中的学生须交 SAT 或 ACT。就读美国以外高中的学生还可核对 AP、IB 文凭、A Level 或国家考试路径。",
      "就讀美國高中的學生須交 SAT 或 ACT。就讀美國以外高中的學生還可核對 AP、IB 文憑、A Level 或國家考試途徑。");
    return Object.hasOwn(tests,id) ? rule(tests[id],
      "SAT or ACT required. Verify score submission instructions for your round.",
      "须交 SAT 或 ACT。请核对本轮的报分方式与截止日。","須交 SAT 或 ACT。請核對本輪的報分方式與截止日。") : null;
  }
  for (const program of window.UniPathPrograms) {
    const rule=schoolRule(program.schoolId);
    if (rule) program.keywords=[program.keywords,rule.note,uc.has(program.schoolId)?"GPA A-G":""].filter(Boolean).join(" ");
  }
  window.UniPathFacts = {us,timeline,nav,scorecard,course,directory,history,evidenceForTopic,fitsTopic,groups,publishedLife,climate,fact,writing,schoolRule,
    status:url => sources?.urls?.[url], linkDate:sources?.checked, historyCount:[...lookup.values()].reduce((sum,a)=>sum+a.length,0)};
})();
