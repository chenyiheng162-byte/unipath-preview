// Join the supplemental directory to the original catalog without changing any legacy IDs.
(() => {
  "use strict";
  const directory=window.UniPathDirectory;
  const snapshot=window.UniPathDirectoryEvidence;
  const us=window.UniPathUS;
  const origins={
    GB:"https://www.universitiesuk.ac.uk/about-us/our-members",
    CA:"https://univcan.ca/about-universities-canada/our-members/",
    AU:"https://www.studyaustralia.gov.au/en/plan-your-studies/list-of-australian-universities",
    HK:"https://www.studyinhongkong.edu.hk/en/hong-kong-education/programme-list.php",
  };
  const homePages=new Set();
  const routeLabels={
    local:["Local degree institution","本地学位院校","本地學位院校"],
    branch:["Overseas campus","海外大学校区","海外大學校區"],
    partner:["Partner provision","合作办学","合作辦學"],
    arts:["Arts college · UAS","艺术大学成员学院","藝術大學成員學院"],
    top:["Top-up route","学位衔接","學位銜接"],
    part:["Part-time route","兼读课程","兼讀課程"],
  };
  const routeOf=school=>school.route||(["HK","SG"].includes(school.country)?"local":"");
  const routeLabel=school=>{
    const labels=routeLabels[routeOf(school)];
    return labels?window.UniPathI18n.localize(...labels):"";
  };
  function pathAdvice(school) {
    const localize=window.UniPathI18n.localize;
    switch(routeOf(school)) {
      case "top":return localize("Top-up example. A prior diploma or associate degree is typically required. Confirm entry year and credit transfer.",
        "这是学位衔接示例，通常需已有文凭或副学士学位。请先核对入学年级和可转学分。",
        "這是學位銜接示例，通常須已有文憑或副學士學位。請先核對入學年級和可轉學分。");
      case "part":return localize("Part-time example. Verify prior qualifications, work experience and eligibility for your study status.",
        "此示例为兼读课程。请核对前置学历、工作经验及学生身份限制。","此示例為兼讀課程。請核對前置學歷、工作經驗及學生身分限制。");
      case "partner":return localize("Teaching provider. Check which university awards your chosen degree and whether prior study is required.",
        "此处为授课机构。请核对所选项目的学位颁授院校和前置学历要求。","此處為授課機構。請核對所選課程的學位頒授院校及前置學歷要求。");
      case "arts":return localize("University of the Arts Singapore member college. Confirm the award for your course and intake.",
        "新加坡艺术大学成员学院。按具体专业及入学年份核对学位颁授方。","新加坡藝術大學成員學院。按具體課程及入學年份核對學位頒授方。");
      case "branch":return localize("Confirm this campus offers the full program and check any required time overseas.",
        "请确认此校区能否读完整个项目，以及是否需要跨国学习。","請確認此校區能否讀完整個課程，以及是否需要跨國學習。");
      default:return "";
    }
  }
  window.UniPathRoutes={routeOf,routeLabel,pathAdvice};
  const institutions=Object.entries(directory.schools).map(([id,card])=>{
    const record=snapshot.schools[id];
    if (card.country==="US" && !record) throw new Error("Missing US directory evidence for "+id);
    const count=record?.fields?.length;
    const source=card.directorySource || (card.route ? card.programsUrl : null) || (record ? "https://nces.ed.gov/collegenavigator/?id="+record.unit : origins[card.country] || card.website);
    const note=record ? [
      `IPEDS lists ${count} fields with bachelor’s degrees awarded here in 2023–24. Check current availability.`,
      `IPEDS 记录了该校在 2023–24 学年授予学士学位的 ${count} 个领域。请核对当季招生情况。`,
      `IPEDS 記錄了該校在 2023–24 學年授予學士學位的 ${count} 個領域。請核對當季招生情況。`,
    ] : [
      "Check the undergraduate options for your campus and entry year. The location shown is one study location.",
      "所示城市为一处办学地点。请按具体校区和入学年份核对本科项目。",
      "所示城市為一處辦學地點。請按具體校區及入學年份核對本科課程。",
    ];
    if (!card.admissionsUrl) homePages.add(card.website);
    return {
      ...card, id, shortName:card.name, majorIds:[], note, noteUrl:source, directoryOnly:true,
      admissionsUrl:card.admissionsUrl || card.website,
      type:record?.type, region:record?.region, setting:record?.setting,
    };
  });
  for (const [id,record] of Object.entries(snapshot.schools)) {
    if (us.schools[id]) throw new Error("Duplicate directory ID "+id);
    us.schools[id]={...record,checked:snapshot.checked};
  }
  Object.assign(us.labels,snapshot.labels);
  window.UniPathAdditionalSchools=institutions;
  window.UniPathHomePages=homePages;
})();
