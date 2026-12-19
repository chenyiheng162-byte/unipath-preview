(() => {
  "use strict";

  const majors = [
    {
      id: "computer-science", name: "Computer Science",
      description: "Study how software works and how to solve problems with code, data, and algorithms.",
      subjects: ["Math", "Computer science"],
      careers: ["Software development", "Data analysis", "Cybersecurity"],
      interests: ["coding", "technology", "math", "games", "data", "problem solving"],
    },
    {
      id: "engineering", name: "Engineering",
      description: "Use math and science to design, build, and improve things people use.",
      subjects: ["Math", "Physics", "Design technology"],
      careers: ["Product engineering", "Civil engineering", "Energy systems"],
      interests: ["building", "robotics", "physics", "math", "design", "environment"],
    },
    {
      id: "business", name: "Business & Economics",
      description: "Explore how people and organizations make decisions about money, work, and resources.",
      subjects: ["Economics", "Math", "Business"],
      careers: ["Business operations", "Market research", "Economic analysis"],
      interests: ["business", "money", "math", "leadership", "entrepreneurship", "data"],
    },
    {
      id: "life-sciences", name: "Life Sciences",
      description: "Explore how living things work, from molecules and cells to whole ecosystems.",
      subjects: ["Biology", "Chemistry", "Math"],
      careers: ["Laboratory research", "Biotechnology", "Conservation"],
      interests: ["biology", "animals", "chemistry", "health", "environment", "research"],
    },
    {
      id: "social-sciences", name: "Social Sciences",
      description: "Study people, communities, and institutions through research, evidence, and debate.",
      subjects: ["History", "Psychology", "English"],
      careers: ["Social research", "Public policy", "Community programs"],
      interests: ["people", "psychology", "debate", "history", "writing", "community"],
    },
    {
      id: "arts-design", name: "Arts & Design",
      description: "Develop ideas and communicate them through images, objects, spaces, or digital media.",
      subjects: ["Visual art", "Design", "Media studies"],
      careers: ["Visual communication", "Interaction design", "Creative production"],
      interests: ["art", "drawing", "design", "games", "film", "storytelling"],
    },
  ];

  const facts = window.UniPathFacts;
  majors.push(
    {id:"mathematics",name:"Mathematics & Statistics",description:"Explore patterns and uncertainty.",subjects:["Math"],careers:["Data analysis"],interests:["statistics","math","probability"]},
    {id:"physical",name:"Physical Sciences",description:"Study matter, energy and Earth.",subjects:["Physics","Chemistry"],careers:["Research"],interests:["physics","chemistry","astronomy"]},
    {id:"health",name:"Health Sciences",description:"Study health and care.",subjects:["Biology","Chemistry"],careers:["Public health"],interests:["health","medicine","care"]},
    {id:"humanities",name:"Humanities",description:"Examine language, ideas and culture.",subjects:["History","English"],careers:["Writing"],interests:["writing","history","philosophy"]}
  );

  const originalSchools = [
    {
      id: "mit", name: "Massachusetts Institute of Technology", shortName: "MIT",
      city: "Cambridge", state: "MA", region: "northeast", setting: "urban", type: "private",
      majorIds: ["computer-science", "engineering", "life-sciences"],
      description: "Explore computing, engineering, and science in Cambridge, across the river from Boston.",
      application: "MIT’s own application portal",
      admissionsUrl: "https://mitadmissions.org/apply/firstyear/deadlines-requirements/",
      aidUrl: "https://sfs.mit.edu/undergraduate-students/apply-for-aid/deadlines-process/",
    },
    {
      id: "stanford", name: "Stanford University", shortName: "Stanford",
      city: "Stanford", state: "CA", region: "west", setting: "suburban", type: "private",
      majorIds: ["computer-science", "engineering", "business", "life-sciences"],
      description: "Explore technology, economics, and science on a campus in the San Francisco Bay Area.",
      application: "Common App",
      admissionsUrl: "https://admission.stanford.edu/apply/first-year/",
      aidUrl: "https://financialaid.stanford.edu/undergrad/",
    },
    {
      id: "uc-berkeley", name: "University of California, Berkeley", shortName: "UC Berkeley",
      city: "Berkeley", state: "CA", region: "west", setting: "urban", type: "public",
      majorIds: ["computer-science", "engineering", "business", "social-sciences"],
      description: "Explore technology, economics, and the social sciences at a public university in the Bay Area.",
      application: "University of California application",
      admissionsUrl: "https://admissions.berkeley.edu/apply-to-berkeley/first-year-applicants-uc-berkeley/",
      aidUrl: "https://financialaid.berkeley.edu/",
    },
    {
      id: "michigan", name: "University of Michigan", shortName: "Michigan",
      city: "Ann Arbor", state: "MI", region: "midwest", setting: "college-town", type: "public",
      aliases: "umich u-m",
      majorIds: ["computer-science", "engineering", "business", "social-sciences", "arts-design"],
      description: "Explore engineering, business, and design in a college-town setting in Ann Arbor.",
      application: "Common App",
      admissionsUrl: "https://admissions.umich.edu/apply/first-year-applicants",
      aidUrl: "https://finaid.umich.edu/",
    },
    {
      id: "georgia-tech", name: "Georgia Institute of Technology", shortName: "Georgia Tech",
      city: "Atlanta", state: "GA", region: "south", setting: "urban", type: "public",
      majorIds: ["computer-science", "engineering", "business", "arts-design"],
      description: "Explore computing, engineering, business, and industrial design in Atlanta.",
      application: "Common App",
      admissionsUrl: "https://admission.gatech.edu/first-year/",
      aidUrl: "https://finaid.gatech.edu/",
    },
    {
      id: "uw", name: "University of Washington", shortName: "UW Seattle",
      city: "Seattle", state: "WA", region: "west", setting: "urban", type: "public",
      majorIds: ["computer-science", "engineering", "life-sciences", "social-sciences"],
      description: "Explore computing, biology, and the social sciences at the Seattle campus.",
      admissionsUrl: "https://admit.washington.edu/apply/first-year/",
      aidUrl: "https://www.washington.edu/financialaid/",
    },
    {
      id: "carnegie-mellon", name: "Carnegie Mellon University", shortName: "Carnegie Mellon",
      city: "Pittsburgh", state: "PA", region: "northeast", setting: "urban", type: "private",
      aliases: "cmu",
      majorIds: ["computer-science", "engineering", "business", "arts-design"],
      description: "Explore computing and creative disciplines, including art, design, and drama, in Pittsburgh.",
      application: "Common App",
      admissionsUrl: "https://www.cmu.edu/admission/admission/undergraduate-admission-requirements",
      aidUrl: "https://www.cmu.edu/sfs/financial-aid/",
    },
    {
      id: "cornell", name: "Cornell University", shortName: "Cornell",
      city: "Ithaca", state: "NY", region: "northeast", setting: "college-town", type: "private",
      majorIds: ["engineering", "business", "life-sciences", "arts-design"],
      description: "Explore engineering, agriculture, architecture, or applied economics on the Ithaca campus.",
      application: "Common App",
      admissionsUrl: "https://admissions.cornell.edu/how-to-apply/first-year-applicants",
      aidUrl: "https://finaid.cornell.edu/",
    },
    {
      id: "illinois", name: "University of Illinois Urbana-Champaign", shortName: "Illinois",
      city: "Urbana-Champaign", state: "IL", region: "midwest", setting: "college-town", type: "public",
      aliases: "uiuc",
      majorIds: ["computer-science", "engineering", "business", "arts-design"],
      description: "Explore computing, engineering, and design across the Urbana and Champaign campus.",
      admissionsUrl: "https://www.admissions.illinois.edu/first-year/",
      aidUrl: "https://www.osfa.illinois.edu/",
    },
    {
      id: "arizona-state", name: "Arizona State University", shortName: "Arizona State",
      city: "Tempe", state: "AZ", region: "west", setting: "urban", type: "public",
      aliases: "asu",
      majorIds: ["computer-science", "engineering", "business", "social-sciences", "arts-design"],
      description: "Explore engineering, business, and creative programs around the Phoenix metro area.",
      admissionsUrl: "https://admission.asu.edu/apply/first-year/admission",
      aidUrl: "https://tuition.asu.edu/financial-aid",
    },
    {
      id: "oregon-state", name: "Oregon State University", shortName: "Oregon State",
      city: "Corvallis", state: "OR", region: "west", setting: "college-town", type: "public",
      majorIds: ["computer-science", "engineering", "life-sciences", "business"],
      description: "Explore engineering, biology, and natural resources at the Corvallis campus.",
      admissionsUrl: "https://admissions.oregonstate.edu/first-year-students",
      aidUrl: "https://financialaid.oregonstate.edu/",
    },
  ];

  const originalIds = new Set(originalSchools.map(school => school.id));
  const extendedRecords = [
    ...(window.UniPathExtendedCatalog ?? []),
    ...(window.UniPathInternationalCatalog ?? []),
    ...(window.UniPathUS?.added ?? []),
    ...(window.UniPathAdditionalSchools ?? []),
  ].filter(school => !originalIds.has(school.id));
  const extendedCopy = new Map(extendedRecords.map(({ id, name, shortName, note }) => [
    id, { name, shortName, description: note },
  ]));
  const schools = [
    ...originalSchools.map(school => ({ ...school, country: "US" })),
    ...extendedRecords.map(({ name, shortName, note, ...school }) => ({
      country: "US", ...school, name: name[0], shortName: shortName[0], description: note[0],
    })),
  ];
  const programIndex = new Map();
  for (const program of window.UniPathPrograms) {
    if (!programIndex.has(program.schoolId)) programIndex.set(program.schoolId, []);
    programIndex.get(program.schoolId).push(program);
  }
  for (const school of schools) {
    const examples = programIndex.get(school.id) ?? [];
    school.majorIds = [...new Set([...school.majorIds, ...examples.map(item => item.majorId)])];
    school.pastAreas = [...new Set((facts?.history(school.id) || []).flatMap(x => x.areas))];
  }
  // Program history and curated evidence apply only to the original catalog.
  const curated = schools.slice();
  let globe=window.UniPathWorld?.catalog;
  if(globe)for(const school of globe.all)schools.push(school);
  const schoolById = new Map(schools.map(school => [school.id, school]));
  const countrySchools=new Map();
  for (const school of schools) {
    if(!countrySchools.has(school.country))countrySchools.set(school.country,[]);
    countrySchools.get(school.country).push(school);
  }

  const regions = {
    northeast: "Northeast", midwest: "Midwest", south: "South", west: "West",
  };
  const countryLabels = {
    US: ["United States", "美国", "美國"],
    GB: ["United Kingdom", "英国", "英國"],
    CA: ["Canada", "加拿大", "加拿大"],
    AU: ["Australia", "澳大利亚", "澳洲"],
    HK: ["Hong Kong", "香港", "香港"],
    SG: ["Singapore", "新加坡", "新加坡"],
    ...window.UniPathWorld?.labels,
  };
  const countryAliases = {
    US: "USA U.S.",
    GB: "UK Britain Great Britain",
    AU: "澳洲 澳大利亞",
    HK: "Hongkong 香港 Hong Kong",
  };
  const internationalAreas = {
    England: ["England", "英格兰", "英格蘭"],
    Wales: ["Wales", "威尔士", "威爾斯"],
    "Northern Ireland": ["Northern Ireland", "北爱尔兰", "北愛爾蘭"],
    "Nova Scotia": ["Nova Scotia","新斯科舍省","新斯科舍省"],
    "New Brunswick": ["New Brunswick","新不伦瑞克省","新不倫瑞克省"],
    "Newfoundland and Labrador": ["Newfoundland and Labrador","纽芬兰与拉布拉多省","紐芬蘭與拉布拉多省"],
    "Prince Edward Island": ["Prince Edward Island","爱德华王子岛省","愛德華王子島省"],
    Manitoba:["Manitoba","曼尼托巴省","曼尼托巴省"],
    Saskatchewan:["Saskatchewan","萨斯喀彻温省","薩斯喀徹溫省"],
    Yukon:["Yukon","育空地区","育空地區"],
    "Western Australia":["Western Australia","西澳大利亚州","西澳洲"],
    "South Australia":["South Australia","南澳大利亚州","南澳洲"],
    "Northern Territory":["Northern Territory","北领地","北領地"],
    Tasmania:["Tasmania","塔斯马尼亚州","塔斯曼尼亞州"],
    "Shek Kip Mei":["Shek Kip Mei","石硖尾","石硤尾"],
    "Ma On Shan":["Ma On Shan","马鞍山","馬鞍山"],
    "Wan Chai":["Wan Chai","湾仔","灣仔"],
    "Ho Man Tin":["Ho Man Tin","何文田","何文田"],
    "Sham Shui Po":["Sham Shui Po","深水埗","深水埗"],
    "North Point":["North Point","北角","北角"],
    "Tseung Kwan O":["Tseung Kwan O","将军澳","將軍澳"],
    "Chai Wan":["Chai Wan","柴湾","柴灣"],
    "Tai Wai":["Tai Wai","大围","大圍"],
    "Sai Kung":["Sai Kung","西贡","西貢"],
    Aberdeen:["Aberdeen","香港仔","香港仔"],
    "Hong Kong":["Hong Kong","香港","香港"],
    Singapore:["Singapore","新加坡","新加坡"],
    "Tuen Mun":["Tuen Mun","屯门","屯門"],
    "Tai Po":["Tai Po","大埔","大埔"],
    Punggol:["Punggol","榜鹅","榜鵝"],
    Clementi:["Clementi","金文泰","金文泰"],
    "Upper Changi":["Upper Changi","樟宜上段","樟宜上段"],
    Scotland: ["Scotland", "苏格兰", "蘇格蘭"],
    Ontario: ["Ontario", "安大略省", "安大略省"],
    Quebec: ["Quebec", "魁北克省", "魁北克省"],
    Alberta: ["Alberta", "艾伯塔省", "亞伯達省"],
    "British Columbia": ["British Columbia", "不列颠哥伦比亚省", "卑詩省"],
    Victoria: ["Victoria", "维多利亚州", "維多利亞州"],
    "New South Wales": ["New South Wales", "新南威尔士州", "新南威爾斯州"],
    Queensland: ["Queensland", "昆士兰州", "昆士蘭州"],
    "Australian Capital Territory": ["Australian Capital Territory", "澳大利亚首都领地", "澳洲首都領地"],
    "Clear Water Bay": ["Clear Water Bay", "清水湾", "清水灣"],
    "Hung Hom": ["Hung Hom", "红磡", "紅磡"],
    "Kowloon Tong": ["Kowloon Tong", "九龙塘", "九龍塘"],
    "Pok Fu Lam": ["Pok Fu Lam", "薄扶林", "薄扶林"],
    "Sha Tin": ["Sha Tin", "沙田", "沙田"],
    "Bras Basah": ["Bras Basah", "勿拉士巴沙", "勿拉士巴沙"],
    "Kent Ridge": ["Kent Ridge", "肯特岗", "肯特崗"],
    "Yunnan Garden": ["Yunnan Garden", "云南园", "雲南園"],
  };
  const stateLabels = {
    AL: ["Alabama", "阿拉巴马州", "阿拉巴馬州"],
    AK: ["Alaska", "阿拉斯加州", "阿拉斯加州"],
    AZ: ["Arizona", "亚利桑那州", "亞利桑那州"],
    AR: ["Arkansas", "阿肯色州", "阿肯色州"],
    CA: ["California", "加利福尼亚州", "加利福尼亞州"],
    CO: ["Colorado", "科罗拉多州", "科羅拉多州"],
    CT: ["Connecticut", "康涅狄格州", "康涅狄格州"],
    DE: ["Delaware", "特拉华州", "特拉華州"],
    DC: ["District of Columbia", "哥伦比亚特区", "哥倫比亞特區"],
    FL: ["Florida", "佛罗里达州", "佛羅里達州"],
    GA: ["Georgia", "佐治亚州", "佐治亞州"],
    HI: ["Hawaii", "夏威夷州", "夏威夷州"],
    ID: ["Idaho", "爱达荷州", "愛達荷州"],
    IL: ["Illinois", "伊利诺伊州", "伊利諾伊州"],
    IN: ["Indiana", "印第安纳州", "印第安納州"],
    IA: ["Iowa", "艾奥瓦州", "艾奧瓦州"],
    KS: ["Kansas", "堪萨斯州", "堪薩斯州"],
    KY: ["Kentucky", "肯塔基州", "肯塔基州"],
    LA: ["Louisiana", "路易斯安那州", "路易斯安那州"],
    ME: ["Maine", "缅因州", "緬因州"],
    MD: ["Maryland", "马里兰州", "馬里蘭州"],
    MA: ["Massachusetts", "马萨诸塞州", "麻薩諸塞州"],
    MI: ["Michigan", "密歇根州", "密歇根州"],
    MN: ["Minnesota", "明尼苏达州", "明尼蘇達州"],
    MS: ["Mississippi", "密西西比州", "密西西比州"],
    MO: ["Missouri", "密苏里州", "密蘇里州"],
    MT: ["Montana", "蒙大拿州", "蒙大拿州"],
    NE: ["Nebraska", "内布拉斯加州", "內布拉斯加州"],
    NV: ["Nevada", "内华达州", "內華達州"],
    NH: ["New Hampshire", "新罕布什尔州", "新罕布什爾州"],
    NJ: ["New Jersey", "新泽西州", "新澤西州"],
    NM: ["New Mexico", "新墨西哥州", "新墨西哥州"],
    NY: ["New York", "纽约州", "紐約州"],
    NC: ["North Carolina", "北卡罗来纳州", "北卡羅來納州"],
    ND: ["North Dakota", "北达科他州", "北達科他州"],
    OH: ["Ohio", "俄亥俄州", "俄亥俄州"],
    OK: ["Oklahoma", "俄克拉何马州", "俄克拉何馬州"],
    OR: ["Oregon", "俄勒冈州", "俄勒岡州"],
    PA: ["Pennsylvania", "宾夕法尼亚州", "賓夕法尼亞州"],
    RI: ["Rhode Island", "罗得岛州", "羅德島州"],
    SC: ["South Carolina", "南卡罗来纳州", "南卡羅來納州"],
    SD: ["South Dakota", "南达科他州", "南達科他州"],
    TN: ["Tennessee", "田纳西州", "田納西州"],
    TX: ["Texas", "得克萨斯州", "德克薩斯州"],
    UT: ["Utah", "犹他州", "猶他州"],
    VT: ["Vermont", "佛蒙特州", "佛蒙特州"],
    VA: ["Virginia", "弗吉尼亚州", "維珍尼亞州"],
    WA: ["Washington", "华盛顿州", "華盛頓州"],
    WV: ["West Virginia", "西弗吉尼亚州", "西維珍尼亞州"],
    WI: ["Wisconsin", "威斯康星州", "威斯康星州"],
    WY: ["Wyoming", "怀俄明州", "懷俄明州"],
  };
  let catalogStates = [...new Set(schools.filter(school => school.country === "US").map(school => school.state))]
    .filter(code => Object.hasOwn(stateLabels, code))
    .sort((first, second) => stateLabels[first][0].localeCompare(stateLabels[second][0], "en-US"));

  const settings = {
    urban: "urban campus", suburban: "suburban campus", "college-town": "college-town campus",
    town:"town campus", rural:"rural campus",
  };
  const types = { public: "public university", private: "private university" };
  const schoolAliases = {
    mit: "麻省理工大学 麻省理工大學",
    "toronto-st-george": "UofT UToronto U of T 多大 多伦多大学 多倫多大學",
    "ubc-vancouver": "UBC UBCV 英属哥伦比亚大学 英屬哥倫比亞大學",
    "university-of-sydney": "USYD 悉大",
    northeastern: "NEU Northeastern Marymount Manhattan College MMC 玛丽蒙特曼哈顿学院 瑪麗蒙特曼哈頓學院",
    stanford: "史丹佛大学 史丹佛大學 斯坦福大學",
    "uc-berkeley": "UCB Cal 伯克利加州大學 伯克利加州大学 加州大學伯克利分校 加州大学柏克莱分校",
    michigan: "密西根大学 密西根大學 密西根州",
    "georgia-tech": "GT 乔治亚理工 喬治亞理工",
    uw: "UW 华盛顿大学西雅图分校 華盛頓大學西雅圖分校",
    "carnegie-mellon": "CMU 卡耐基梅隆 卡內基美隆 卡梅",
    "boston-college":"BC Boston College",
    bu:"BU Boston University 波士顿大学 波士頓大學",
    "us-122612":"USF USFCA University of San Francisco",
    "us-137351":"USF University of South Florida",
    "us-174914":"UST Twin Cities Saint Paul",
    "us-227863":"UST Houston",
    columbia:"Columbia 哥大 Columbia University in the City of New York",
    cornell: "康乃尔 康奈爾",
    illinois: "伊利诺大学 伊利諾大學 伊利诺伊大学香槟分校 伊利諾伊大學香檳分校",
    "arizona-state": "菲尼克斯 鳳凰城 凤凰城",
  };
  const interestAliases = {
    coding: ["写代码", "寫程式", "程式設計", "程序设计"],
    building: ["动手", "動手", "製作", "制作"],
    robotics: ["機器人", "機械人", "机器人"],
    leadership: ["領導力", "领导能力"],
    psychology: ["心理"],
    people: ["人际关系", "人際關係"],
    storytelling: ["讲故事", "講故事", "说故事"],
  };

  function languageIndex() {
    switch (window.UniPathI18n?.locale) {
      case "zh-Hans": return 0;
      case "zh-Hant": return 1;
      default: return -1;
    }
  }

  function localize(english, simplified, traditional) {
    // Catalog extensions may supply a whole translation tuple as a label.
    if (Array.isArray(english)) [english, simplified, traditional] = english;
    const index = languageIndex();
    if (index === -1) return english;
    const pair = simplified === undefined ? translations[english] : [simplified, traditional];
    return pair?.[index] ?? english;
  }

  const localized = [new Map(),new Map()];
  const englishWorld=new Map();
  const destinationCache=new Map();
  const catalogByLanguage = new Map();
  const optionsByLocation = new Map();
  function localizedSchool(school) {
    if (!school) return school;
    const lang=languageIndex();
    if (lang===-1&&!school.worldDirectory)return school;
    const cache = lang===-1?englishWorld:localized[lang];
    if (cache.has(school.id)) return cache.get(school.id);
    if(school.worldDirectory){
      const result=globe.localized(school,lang);
      cache.set(school.id,result);
      return result;
    }
    const copy = extendedCopy.get(school.id);
    const result = {
      ...school,
      name: copy ? localize(...copy.name) : localize(school.name),
      englishName: school.name,
      shortName: copy ? localize(...copy.shortName) : localize(school.shortName),
      city: localize(school.city),
      state: localizedArea(school.country, school.state),
      description: copy ? localize(...copy.description) : localize(school.description),
    };
    cache.set(school.id,result);
    return result;
  }

  function localizedArea(country, area) {
    const labels = country === "US" ? stateLabels[area] : internationalAreas[area];
    return labels ? localize(...labels) : localize(area);
  }

  function destinationOptions() {
    // During a rolling publish the older six-button UI can get the new
    // catalog. Do not turn all 250 regions into quick buttons in that UI.
    const capable=typeof document==="undefined" || !!window.UniPathDestinations;
    const key=languageIndex()+"/"+capable;
    if(!destinationCache.has(key))destinationCache.set(key,Object.freeze(Object.fromEntries(
      Object.entries(countryLabels).filter(([code])=>capable||["US","GB","CA","AU","HK","SG"].includes(code))
        .map(([code,names])=>[code,localize(...names)]))));
    return destinationCache.get(key);
  }

  function locationKey(school) {
    if (!school.state) return "";
    if (school.country === "US") return `state:${school.state}`;
    return `area:${school.country}:${school.state}`;
  }

  function locationsFor(country = "") {
    const key=languageIndex()+"/"+country;
    if (optionsByLocation.has(key)) return optionsByLocation.get(key);
    const homeLocations = !country || country === "US" ? [
      ...Object.entries(regions).map(([id, name]) => [id, localize(name)]),
      ...catalogStates.map(code => ["state:" + code, localize(...stateLabels[code])]),
    ] : [];
    const otherLocations = (country?countrySchools.get(country)||[]:schools)
      .filter(school => school.country !== "US" && school.state && (!country || school.country === country))
      .map(school => [locationKey(school), localizedArea(school.country, school.state)]);
    const all = Object.fromEntries([...homeLocations,...otherLocations]);
    optionsByLocation.set(key,all);
    return all;
  }

  function locationLabel(school, includeCountry = true) {
    const country = countryLabels[school.country];
    const regionLabel = school.country === "US" ? school.state : localizedArea(school.country, school.state);
    const countryName = country ? localize(...country) : "";
    const city = school.city === countryName ? "" : school.city;
    const parts = [...new Set([city, regionLabel, includeCountry ? countryName : ""].filter(Boolean))];
    return parts.join(languageIndex() === -1 ? ", " : "，");
  }

  function localizedMajor(major) {
    if (languageIndex() === -1) return major;
    return {
      ...major,
      name: localize(major.name),
      englishName: major.name,
      description: localize(major.description),
      subjects: major.subjects.map(item => localize(item)),
      careers: major.careers.map(item => localize(item)),
      interests: major.interests.map(item => localize(item)),
    };
  }

  function localizedResource(resource) {
    return { ...resource, title: localize(resource.title), description: localize(resource.description) };
  }

  // The public directory is immutable. A student can register a missing
  // institution in the current workspace without changing the shared snapshot.
  let personal=new Map();
  function usePersonal(records) {
    personal=new Map();
    for(const rec of records || []){
      if(!/^personal-[a-z0-9-]{8,72}$/.test(rec.id) || !Object.hasOwn(countryLabels,rec.country))continue;
      const s={...rec,personal:true,worldDirectory:true,directoryOnly:true,majorIds:[],pastAreas:[],
        shortName:rec.name,englishName:rec.name,state:"",admissionsUrl:rec.website,description:""};
      personal.set(s.id,{school:s,index:schoolTerms(s)});
    }
  }
  function withPersonal(records,fn){
    const original=personal;
    try{usePersonal(records);return fn();}finally{personal=original;}
  }
  function getSchool(id) {
    return personal.get(id)?.school||localizedSchool(schoolById.get(id));
  }

  function words(value) {
    return String(value ?? "").normalize("NFKC").toLowerCase().match(/[a-z0-9]+|[\p{Script=Han}]+/gu) ?? [];
  }

  // Keep subject and school searches separate. A school description mentioning a
  // nearby city or another university must never outrank the institution itself.
  function schoolWords(value) {
    return String(value || "").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase()
      .replace(/['’]/g,"").replace(/&/g," and ").replace(/\bst[. ]+(?=\w)/gi,"saint ")
      .match(/[\p{L}\p{N}]+/gu) || [];
  }
  function schoolTerms(school) {
    const copy = extendedCopy.get(school.id);
    const labels = [school.name,school.shortName,...(copy?.name || []),...(copy?.shortName || []),
      ...(translations[school.name] || []),...(translations[school.shortName] || [])].filter(Boolean);
    const aliases = [school.aliases,schoolAliases[school.id],...(globe?.extras[school.id]||[]),school.id.startsWith("us-") ? school.id.slice(3) : school.id];
    const city = [school.city,...(translations[school.city] || [])];
    const place = [school.state,school.type,school.region,school.setting,types[school.type],regions[school.region],
      settings[school.setting],stateLabels[school.state],countryLabels[school.country],countryAliases[school.country],
      internationalAreas[school.state]].flat().filter(Boolean);
    const canonical=labels.map(x=>schoolWords(x).join(" "));
    const other=schoolWords(aliases.join(" "));
    return {
      terms:[...new Set([...schoolWords([...labels,...aliases,...city].join(" ")),
        ...words(place.flatMap(x=>[x,...(translations[x] || [])]).join(" "))])],
      stems:canonical.map(x=>x.replace(/ in the city of .+$/,"").replace(/^(?:the )?university of | (?:university|college)$/g,"")),
      preferredAbbreviations:(schoolAliases[school.id] || "").split(" ").filter(x=>/^[A-Z]{2,7}$/.test(x)).map(x=>x.toLowerCase()),
      literal:labels.map(x=>x.normalize("NFKC").toLowerCase().replace(/['’]/g,"")), canonical, other, aliasText:" "+other.join(" ")+" ", cities:city.filter(Boolean).map(x=>schoolWords(x).join(" ")),
    };
  }
  function searchPriority(index,term,literal) {
    if (!term) return 0;
    if (index.literal.includes(literal)) return 10;
    if (index.canonical.includes(term)) return 9;
    if (index.preferredAbbreviations.includes(term)) return 8.5;
    if (index.stems.includes(term) || (term.includes(" ") && index.aliasText.includes(" "+term+" "))) return 8;
    if (index.other.includes(term) && term.length<=5) return 7.5;
    if (index.canonical.some(n=>n.startsWith(term))) return 7;
    if (index.canonical.some(n=>n.endsWith(" "+term))) return 6;
    if (index.other.includes(term)) return 5;
    if (index.cities.includes(term)) return 3;
    if (index.canonical.some(n=>n.includes(term))) return 2;
    return 1;
  }

  const subjectAliases = {
    "computer-science": "CS computing computer science 计算机 计算机科学 电脑科学 電腦科學 計算機科學",
    "life-sciences": "life sciences 生命科学 生命科學",
    "social-sciences": "social sciences 社会科学 社會科學",
    "arts-design": "arts 艺术 藝術",
    engineering: "engineering 工程",
    business: "business 商科",
  };

  function containsTerms(terms, search, exactShort) {
    return search.every((word,position) => {
      if (!exactShort && position<search.length-1 && /^[a-z0-9]+$/.test(word)) return terms.includes(word);
      const short = /^[a-z0-9]{1,3}$/.test(word);
      if (exactShort && short) return terms.includes(word);
      if (short || (exactShort && /^[a-z0-9]/.test(word))) return terms.some(term => term.startsWith(word));
      return terms.some(term => term.includes(word));
    });
  }

  function programWords(text) {
    return words(text.replace(/\ba[\s‐‑–-]*levels?\b/gi, "alevel").replace(/\bco[\s‐‑–-]*op\b/gi, "coop"));
  }

  function programsFor(schoolId, majorId = "", programQuery = "") {
    const search = programWords(programQuery);
    if (programQuery.trim() && !search.length) return [];
    return (programIndex.get(schoolId) ?? [])
      .filter(item => (!majorId || item.majorId === majorId) && containsTerms(programTerms.get(item), search, true))
      .map(item => ({ ...item, detail: localize(...item.detail) }));
  }

  const habitNames = {
    research: ["Hands-on research & labs", "动手研究与实验室", "動手研究與實驗室"],
    "small-classes": ["Small seminars & close mentorship", "小班研讨与导师指导", "小班研討與導師指導"],
    coop: ["Co-op, internships & career focus", "带薪实习与职业导向", "帶薪實習與職業導向"],
    "campus-life": ["Vibrant residential campus & clubs", "活跃的住校生活与社团", "活躍的住校生活與社團"],
    "city-access": ["City access & independent living", "城市资源与独立生活", "城市資源與獨立生活"],
    flexible: ["Interdisciplinary & flexible curriculum", "跨学科与灵活课程", "跨學科與靈活課程"],
  };
  const habitOptions = Object.freeze(Object.fromEntries(Object.entries(habitNames).map(([key, labels]) => [key, labels[0]])));

  function matchesHabit(school, habitId) {
    if (!habitId) return false;
    const text = [
      ...(school.summary || []),
      ...(school.tags || []).flat(),
      ...(school.facts || []).map(f => `${f.label?.[0] || ""} ${f.value?.[0] || ""}`),
      ...(programIndex.get(school.id) || []).map(p => `${p.title} ${(p.detail || []).join(" ")}`),
    ].join(" ").toLowerCase();
    if (habitId === "research") return /\b(research|lab|labs|laboratory|institute|stem|science|engineering|innovation)\b/.test(text);
    if (habitId === "small-classes") return school.type === "private" || school.setting === "college-town" || /\b(small|seminar|liberal arts|tutorial|mentor|undergraduate)\b/.test(text);
    if (habitId === "coop") return /\b(co-op|coop|internship|career|industry|practical|placement|clinical)\b/.test(text);
    if (habitId === "campus-life") return school.setting === "college-town" || school.setting === "suburban" || /\b(campus|residential|club|athletic|community)\b/.test(text);
    if (habitId === "city-access") return school.setting === "urban";
    if (habitId === "flexible") return /\b(interdisciplinary|flexible|open curriculum|double major|liberal arts|elective)\b/.test(text);
    return false;
  }

  function rankSchools(profile = {}, requiredFields = []) {
    const major = majors.find(item => item.id === profile.major);
    const search = schoolWords(profile.query);
    const term = search.join(" ");
    const literal=String(profile.query || "").normalize("NFKC").trim().toLowerCase().replace(/[\u0027’]/g,"");
    const locations = locationsFor(profile.country);
    const hasProgramFilter = Boolean(profile.programQuery?.trim());
    const isSpecificLocation = typeof profile.region === "string" && profile.region.includes(":");
    const required = new Set(requiredFields);
    const rules = [
      { key: "major", label: localize(major?.name), matches: school => programIndex.get(school.id)?.some(item => item.majorId === profile.major) },
      { key: "region", label: locations[profile.region], matches: school => isSpecificLocation ? locationKey(school) === profile.region : school.region === profile.region },
      { key: "setting", label: localize(settings[profile.setting]), matches: school => school.setting === profile.setting },
      { key: "type", label: localize(types[profile.type]), matches: school => school.type === profile.type },
      { key: "habit", label: localize(habitNames[profile.habit]), matches: school => matchesHabit(school, profile.habit) },
    ].filter(rule => typeof rule.label === "string");
    const collator = new Intl.Collator(window.UniPathI18n?.locale ?? "en", { sensitivity: "base" });
    function evidenceFor(school, rule) {
      if (rule.matches(school)) return "matched";
      if (rule.key === "major") return school.majorIds.includes(profile.major) || school.pastAreas.includes(profile.major) ? "listed" : "unknown";
      if (rule.key === "setting" && !school.setting) return "unknown";
      if (rule.key === "type" && !school.type) return "unknown";
      if (rule.key === "region" && school.worldDirectory && !school.state) return "unknown";
      return "different";
    }

    const academicPriority = result => {
      const subject = result.criteria.find(criterion => criterion.key === "major");
      if (!subject) return 0;
      if (subject.status === "matched") return 2;
      return subject.status === "listed" ? 1 : 0;
    };

    const subset=!profile.country && Array.isArray(profile.countries) && profile.countries.length
      ? new Set(profile.countries.filter(cc=>Object.hasOwn(countryLabels,cc))) : null;
    const restrict=profile.onlyIds instanceof Set ? profile.onlyIds : null;
    const candidates = profile.onlyId ? [schoolById.get(profile.onlyId)].filter(Boolean) :
      restrict ? [...restrict].map(id=>schoolById.get(id)).filter(Boolean) :
      profile.country ? countrySchools.get(profile.country)||[] :
      subset ? [...subset].flatMap(cc=>countrySchools.get(cc)||[]) : schools;
    const filtered=[],priority=new Map();
    let best=0;
    for(const school of candidates){
      if((profile.country && school.country!==profile.country) || (subset && !subset.has(school.country)))continue;
      if(profile.route && ["HK","SG"].includes(profile.country) && window.UniPathRoutes.routeOf(school)!==profile.route)continue;
      // A name listing without course data is never evidence of a degree.
      if(school.worldDirectory && hasProgramFilter && !profile.includeUnknownPrograms)continue;
      let score=0;
      if(term){
        if(school.worldDirectory){
          score=globe.priority(school,search,term,literal);
          if(score<0)continue;
        }else{
          const info=schoolSearchIndex.get(school.id);
          if(!containsTerms(info.terms,search,false))continue;
          score=searchPriority(info,term,literal);
        }
        priority.set(school.id,score);
        best=Math.max(best,score);
      }
      filtered.push(school);
    }
    for(const {school,index} of personal.values()){
      if(restrict && !restrict.has(school.id) || profile.onlyId && school.id!==profile.onlyId || subset && !subset.has(school.country) || profile.country && profile.country!==school.country ||
         profile.route || (hasProgramFilter&&!profile.includeUnknownPrograms) || !containsTerms(index.terms,search,false))continue;
      const score=term?searchPriority(index,term,literal):0;
      best=Math.max(best,score);priority.set(school.id,score);filtered.push(school);
    }
    const initialism = /^[A-Z]{3,7}$/.test(String(profile.query || "").trim()) || /^[a-z]{3,4}$/.test(term) && best>=9;
    // A complete acronym or university name should not return unrelated partial matches.
    const exact = best>=7.5 && initialism || best>=8 && /(^u of [a-z]$|\b(?:university|college|institute)\b|大[学學]|[学學]院)/.test(term);
    const results=filtered
      .filter(school => !exact || priority.get(school.id)>=Math.min(7.5,best))
      .filter(school => !hasProgramFilter || (profile.includeUnknownPrograms && school.worldDirectory) || programsFor(school.id, major?.id, profile.programQuery).length || facts?.history(school.id,major?.id,profile.programQuery).length)
      .map(school => {
        const criteria = rules.map(rule => ({
          key: rule.key,
          label: rule.label,
          status: evidenceFor(school, rule),
        }));
        return {
          school: school.personal ? school : localizedSchool(school),
          priority: priority.get(school.id)||0,
          matched: criteria.filter(criterion => criterion.status === "matched").length,
          total: criteria.length,
          criteria,
        };
      })
      .filter(result => result.criteria.every(criterion => !required.has(criterion.key) || criterion.status === "matched"));
    // The finder has its own evidence-aware comparison. Avoid two full sorts.
    if(profile.deferSort)return results;
    return results.sort((first, second) =>
        second.priority - first.priority || second.matched - first.matched ||
        academicPriority(second) - academicPriority(first) ||
        collator.compare(first.school.name, second.school.name) ||
        first.school.id.localeCompare(second.school.id)
      );
  }

  function recommendMajors(interests = []) {
    const chosen = (Array.isArray(interests) ? interests : [interests])
      .map(interest => words(interest).join(" ")).filter(Boolean);
    return majors.map(major => {
      const reasons = major.interests.filter(interest => {
        const keywords = [interest, ...(translations[interest] ?? []), ...(interestAliases[interest] ?? [])];
        return chosen.some(choice => keywords.some(keyword =>
          /\p{Script=Han}/u.test(keyword)
            ? choice.includes(keyword.normalize("NFKC"))
            : ` ${choice} `.includes(` ${keyword} `)
        ));
      }).map(interest => localize(interest));
      return { major: localizedMajor(major), score: reasons.length, reasons };
    }).sort((first, second) => second.score - first.score);
  }

  function applicationSteps(schoolId) {
    const school = getSchool(schoolId);
    const schoolName = school?.shortName ?? localize("your school", "目标学校", "目標大學");
    const admissionsUrl = school?.admissionsUrl;
    const pathway = window.UniPathInternationalPaths?.get(school?.country)?.checklist;
    const route = school?.application
      ? localize(
        `Open ${school.application} through the official admissions page.`,
        `通过官方招生页面进入 ${school.application}。`,
        `透過官方招生頁面進入 ${school.application}。`
      )
      : localize("Follow the application link on the school’s first-year admissions page.");

    return [
      {
        id: "requirements", title: "Confirm requirements",
        description: localize(
          `Check ${schoolName}’s deadline, application plan, program selection, and required materials for your entry year.`,
          `查看${schoolName}在你入学年份的申请截止日期、申请计划、专业选择和所需材料。`,
          `查看${schoolName}在你入學年份的申請截止日期、申請計劃、課程選擇和所需文件。`
        ),
        url: admissionsUrl,
      },
      {
        id: "start", title: "Start your application",
        description: pathway?.start ?? (route + (languageIndex() === -1 ? " " : "") + localize("Select the right entry term and applicant type.")),
        url: admissionsUrl,
      },
      {
        id: "records", title: "Prepare school documents",
        description: pathway?.records ?? "Collect academic records and test results. If the school asks for recommendations, ask your teachers or counselor early.",
      },
      {
        id: "essay", title: "Draft essays and activities",
        description: pathway?.essay ?? "Answer each assigned prompt using your own experiences. Check the prompt, word limit, activities list, and any special materials before submitting.",
      },
      {
        id: "aid", title: "Check financial-aid steps",
        description: pathway?.aid ?? "Look up which aid forms apply to you, when they are due, and whether the school has a separate scholarship application.",
        url: school?.aidUrl ?? (pathway ? school?.costsUrl : undefined),
      },
      {
        id: "submit", title: "Submit and follow up",
        description: "Review the application, follow the school’s submission instructions, and save the confirmation. Check the applicant portal for missing materials.",
      },
    ].map(localizedResource);
  }

  const activityLibrary = {
    "computer-science": [
      { title: "Build a tool for your school", description: "Interview a few classmates, build one useful feature, and improve it after they try it." },
      { title: "Work with public data", description: "Ask one question about a community you know, analyze a public dataset, and share your finding alongside the limits of the data." },
    ],
    engineering: [
      { title: "Prototype a simple improvement", description: "Find a practical problem, make a low-cost prototype, and test it against a clear success criterion." },
      { title: "Run a design challenge", description: "Form a small team, compare two designs, and document how each version performed." },
    ],
    business: [
      { title: "Budget a student event", description: "Estimate expenses, compare actual spending, and explain one trade-off you made with your team." },
      { title: "Research a local need", description: "Interview potential users, test an idea on a small scale, and describe what changed based on feedback." },
    ],
    "life-sciences": [
      { title: "Track biodiversity in one place", description: "Observe species in a public outdoor area over several visits and compare your recorded observations." },
      { title: "Explain a health or science topic", description: "Check reliable sources and create a short lesson, then ask classmates what made it easier to understand." },
    ],
    "social-sciences": [
      { title: "Research a school issue", description: "Compare different views on a school policy and propose a change based on the evidence you can collect." },
      { title: "Help run an existing community project", description: "Take ownership of one task and record what you learned about the people the project serves." },
    ],
    "arts-design": [
      { title: "Design for a real audience", description: "Create a poster, short film, or layout for a school group. Keep early drafts and explain how feedback shaped your final work." },
      { title: "Build a small exhibition", description: "Curate a series around one question, invite viewers to respond, and use their responses to revise one piece." },
    ],
  };

  function activityIdeas(majorId) {
    return (activityLibrary[majorId] ?? [
      { title: "Take responsibility in an activity you already enjoy", description: "Choose a specific goal, spend time on it regularly, and record your contribution and one thing you learned." },
      { title: "Try a small project before committing", description: "Talk to someone who does work you’re curious about, try one related task, and reflect on what you enjoyed." },
    ]).map(localizedResource);
  }

  const aidSteps = [
    {
      id: "school-aid", title: "Start with the school’s aid office",
      description: "Check aid for your applicant category. If you are an international applicant, ask about institutional aid and scholarships for international students.",
    },
    {
      id: "net-price", title: "Estimate what you would pay",
      description: "Use the school’s net price calculator if it supports your situation. Include housing, meals, travel, and other expenses when comparing schools.",
    },
    {
      id: "fa-federal", title: "Check federal aid eligibility",
      description: "Review the federal eligibility rules. If you qualify, check the FAFSA deadline for your entry year and each school’s priority date.",
      url: "https://studentaid.gov/understand-aid/eligibility/requirements",
    },
    {
      id: "css-profile", title: "Check the CSS Profile and school forms",
      description: "See whether the college requests the CSS Profile or its own forms, and which documents it needs from you.",
      url: "https://cssprofile.collegeboard.org/",
    },
    {
      id: "offer", title: "Compare offers and scholarship terms",
      description: "Compare out-of-pocket costs, grants, scholarships, and loans. Ask each school what you must do to keep the aid in later years.",
    },
  ];

  const translations = {
    "Mathematics & Statistics":["数学与统计","數學與統計"],
    "Physical Sciences":["物理科学","物理科學"],
    "Health Sciences":["健康科学","健康科學"],
    "Humanities":["人文学科","人文學科"],
    "Explore patterns and uncertainty.":["研究规律和不确定性。","研究規律及不確定性。"],
    "Study matter, energy and Earth.":["研究物质、能量与地球。","研究物質、能量與地球。"],
    "Study health and care.":["研究健康与照护。","研究健康與照護。"],
    "Examine language, ideas and culture.":["探究语言、思想和文化。","探究語言、思想和文化。"],
    "Computer Science": ["计算机科学", "電腦科學"],
    "Engineering": ["工程学", "工程學"],
    "Business & Economics": ["商学与经济学", "商學與經濟學"],
    "Life Sciences": ["生命科学", "生命科學"],
    "Social Sciences": ["社会科学", "社會科學"],
    "Arts & Design": ["艺术与设计", "藝術與設計"],
    "Study how software works and how to solve problems with code, data, and algorithms.": [
      "了解软件如何运作，并学习用代码、数据和算法解决问题。",
      "了解軟件如何運作，並學習用程式碼、數據和演算法解決問題。",
    ],
    "Use math and science to design, build, and improve things people use.": [
      "运用数学和科学知识，设计、制造并改进人们使用的产品。",
      "運用數學和科學知識，設計、製造並改良人們使用的產品。",
    ],
    "Explore how people and organizations make decisions about money, work, and resources.": [
      "探究个人和组织如何就资金、工作与资源作出决策。",
      "探究個人和機構如何就資金、工作與資源作出決策。",
    ],
    "Explore how living things work, from molecules and cells to whole ecosystems.": [
      "探索生命如何运作，涵盖分子、细胞和整个生态系统。",
      "探索生命如何運作，涵蓋分子、細胞和整個生態系統。",
    ],
    "Study people, communities, and institutions through research, evidence, and debate.": [
      "通过研究、证据与讨论，理解个人、社群与社会制度。",
      "透過研究、證據與討論，理解個人、社群與社會制度。",
    ],
    "Develop ideas and communicate them through images, objects, spaces, or digital media.": [
      "发展创意，并用图像、物件、空间或数字媒体表达。",
      "發展創意，並用圖像、物件、空間或數碼媒體表達。",
    ],
    "Math": ["数学", "數學"],
    "Computer science": ["计算机科学", "電腦科學"],
    "Physics": ["物理", "物理"],
    "Design technology": ["设计技术", "設計科技"],
    "Economics": ["经济学", "經濟學"],
    "Business": ["商学", "商學"],
    "Biology": ["生物", "生物"],
    "Chemistry": ["化学", "化學"],
    "History": ["历史", "歷史"],
    "Psychology": ["心理学", "心理學"],
    "English": ["英语", "英語"],
    "Visual art": ["视觉艺术", "視覺藝術"],
    "Design": ["设计", "設計"],
    "Media studies": ["媒体研究", "媒體研究"],
    "Software development": ["软件开发", "軟件開發"],
    "Data analysis": ["数据分析", "數據分析"],
    "Cybersecurity": ["网络安全", "網絡安全"],
    "Product engineering": ["产品工程", "產品工程"],
    "Civil engineering": ["土木工程", "土木工程"],
    "Energy systems": ["能源系统", "能源系統"],
    "Business operations": ["商业运营", "商業營運"],
    "Market research": ["市场调研", "市場研究"],
    "Economic analysis": ["经济分析", "經濟分析"],
    "Laboratory research": ["实验研究", "實驗室研究"],
    "Biotechnology": ["生物技术", "生物科技"],
    "Conservation": ["自然保护", "自然保育"],
    "Social research": ["社会研究", "社會研究"],
    "Public policy": ["公共政策", "公共政策"],
    "Community programs": ["社区项目", "社區項目"],
    "Visual communication": ["视觉传达", "視覺傳意"],
    "Interaction design": ["交互设计", "互動設計"],
    "Creative production": ["创意制作", "創意製作"],

    "Brisbane": ["布里斯班", "布里斯本"],
    "Bristol": ["布里斯托", "布里斯托"],
    "Burnaby": ["本拿比", "本拿比"],
    "Canberra": ["堪培拉", "坎培拉"],
    "Coventry": ["考文垂", "高雲地利"],
    "Edinburgh": ["爱丁堡", "愛丁堡"],
    "Edmonton": ["埃德蒙顿", "愛民頓"],
    "Hong Kong": ["香港", "香港"],
    "London": ["伦敦", "倫敦"],
    "Calgary":["卡尔加里","卡加利"], "Edmonton":["埃德蒙顿","愛民頓"],
    "Victoria":["维多利亚","維多利亞"], "Ottawa":["渥太华","渥太華"],
    "Halifax":["哈利法克斯","哈利法克斯"], "Hamilton":["汉密尔顿","漢密爾頓"],
    "Winnipeg":["温尼伯","溫尼伯"], "Regina":["里贾纳","里賈納"], "Kingston":["金斯顿","金斯頓"],
    "Saskatoon":["萨斯卡通","薩斯卡通"], "Quebec City":["魁北克市","魁北克市"],
    "Birmingham":["伯明翰","伯明翰"], "Glasgow":["格拉斯哥","格拉斯哥"],
    "Belfast":["贝尔法斯特","貝爾法斯特"], "Cardiff":["卡迪夫","卡迪夫"],
    "Liverpool":["利物浦","利物浦"], "Newcastle upon Tyne":["纽卡斯尔","紐卡斯爾"],
    "Leeds":["利兹","列斯"], "Sheffield":["谢菲尔德","謝菲爾德"],
    "Bath":["巴斯","巴斯"], "York":["约克","約克"], "Nottingham":["诺丁汉","諾丁漢"],
    "Perth":["珀斯","珀斯"], "Adelaide":["阿德莱德","阿德萊德"], "Gold Coast":["黄金海岸","黃金海岸"],
    "New York":["纽约","紐約"], "Boston":["波士顿","波士頓"], "San Francisco":["旧金山","三藩市"],
    "Portland":["波特兰","波特蘭"], "Dallas":["达拉斯","達拉斯"], "Houston":["休斯顿","休斯頓"],
    "San Diego":["圣迭戈","聖地牙哥"], "Denver":["丹佛","丹佛"], "Austin":["奥斯汀","奧斯汀"],
    "Washington":["华盛顿","華盛頓"], "Philadelphia":["费城","費城"], "Miami":["迈阿密","邁阿密"],
    "Manchester": ["曼彻斯特", "曼徹斯特"],
    "Melbourne": ["墨尔本", "墨爾本"],
    "Montreal": ["蒙特利尔", "蒙特利爾"],
    "Oxford": ["牛津", "牛津"],
    "Singapore": ["新加坡", "新加坡"],
    "Sydney": ["悉尼", "悉尼"],
    "Toronto": ["多伦多", "多倫多"],
    "Vancouver": ["温哥华", "溫哥華"],
    "Waterloo": ["滑铁卢", "滑鐵盧"],

    "Massachusetts Institute of Technology": ["麻省理工学院", "麻省理工學院"],
    "MIT": ["麻省理工", "麻省理工"],
    "Cambridge": ["剑桥", "劍橋"],
    "MA": ["马萨诸塞州", "麻薩諸塞州"],
    "Explore computing, engineering, and science in Cambridge, across the river from Boston.": [
      "在与波士顿隔河相望的剑桥探索计算机、工程与科学。",
      "在與波士頓隔河相望的劍橋探索電腦科學、工程與科學。",
    ],
    "Stanford University": ["斯坦福大学", "史丹福大學"],
    "Stanford": ["斯坦福", "史丹福"],
    "CA": ["加利福尼亚州", "加利福尼亞州"],
    "Explore technology, economics, and science on a campus in the San Francisco Bay Area.": [
      "在旧金山湾区的校园探索科技、经济学与科学。",
      "在三藩市灣區的校園探索科技、經濟學與科學。",
    ],
    "University of California, Berkeley": ["加州大学伯克利分校", "加州大學柏克萊分校"],
    "UC Berkeley": ["加州大学伯克利", "加州大學柏克萊"],
    "Berkeley": ["伯克利", "柏克萊"],
    "Explore technology, economics, and the social sciences at a public university in the Bay Area.": [
      "在湾区的一所公立大学探索科技、经济学与社会科学。",
      "在灣區的一所公立大學探索科技、經濟學與社會科學。",
    ],
    "University of Michigan": ["密歇根大学", "密歇根大學"],
    "Michigan": ["密歇根大学", "密歇根大學"],
    "Ann Arbor": ["安娜堡", "安娜堡"],
    "MI": ["密歇根州", "密歇根州"],
    "Explore engineering, business, and design in a college-town setting in Ann Arbor.": [
      "在安娜堡这座大学城探索工程、商学和设计。",
      "在安娜堡這座大學城探索工程、商學和設計。",
    ],
    "Georgia Institute of Technology": ["佐治亚理工学院", "佐治亞理工學院"],
    "Georgia Tech": ["佐治亚理工", "佐治亞理工"],
    "Atlanta": ["亚特兰大", "亞特蘭大"],
    "GA": ["佐治亚州", "佐治亞州"],
    "Explore computing, engineering, business, and industrial design in Atlanta.": [
      "在亚特兰大探索计算机、工程、商学与工业设计。",
      "在亞特蘭大探索電腦科學、工程、商學與工業設計。",
    ],
    "University of Washington": ["华盛顿大学", "華盛頓大學"],
    "UW Seattle": ["华盛顿大学西雅图", "華盛頓大學西雅圖"],
    "Seattle": ["西雅图", "西雅圖"],
    "WA": ["华盛顿州", "華盛頓州"],
    "Explore computing, biology, and the social sciences at the Seattle campus.": [
      "在西雅图校区探索计算机、生物学和社会科学。",
      "在西雅圖校區探索電腦科學、生物學和社會科學。",
    ],
    "Carnegie Mellon University": ["卡内基梅隆大学", "卡內基梅隆大學"],
    "Carnegie Mellon": ["卡内基梅隆", "卡內基梅隆"],
    "Pittsburgh": ["匹兹堡", "匹茲堡"],
    "PA": ["宾夕法尼亚州", "賓夕法尼亞州"],
    "Explore computing and creative disciplines, including art, design, and drama, in Pittsburgh.": [
      "在匹兹堡探索计算机与创意学科，包括艺术、设计和戏剧。",
      "在匹茲堡探索電腦科學與創意學科，包括藝術、設計和戲劇。",
    ],
    "Cornell University": ["康奈尔大学", "康乃爾大學"],
    "Cornell": ["康奈尔", "康乃爾"],
    "Ithaca": ["伊萨卡", "伊薩卡"],
    "NY": ["纽约州", "紐約州"],
    "Explore engineering, agriculture, architecture, or applied economics on the Ithaca campus.": [
      "在伊萨卡校区探索工程、农业、建筑或应用经济学。",
      "在伊薩卡校區探索工程、農業、建築或應用經濟學。",
    ],
    "University of Illinois Urbana-Champaign": ["伊利诺伊大学厄巴纳-香槟分校", "伊利諾伊大學厄巴納－香檳分校"],
    "Illinois": ["伊利诺伊大学香槟分校", "伊利諾伊大學香檳分校"],
    "Urbana-Champaign": ["厄巴纳－香槟", "厄巴納－香檳"],
    "IL": ["伊利诺伊州", "伊利諾伊州"],
    "Explore computing, engineering, and design across the Urbana and Champaign campus.": [
      "在横跨厄巴纳和香槟的校园探索计算机、工程和设计。",
      "在橫跨厄巴納和香檳的校園探索電腦科學、工程和設計。",
    ],
    "Arizona State University": ["亚利桑那州立大学", "亞利桑那州立大學"],
    "Arizona State": ["亚利桑那州立", "亞利桑那州立"],
    "Tempe": ["坦佩", "坦佩"],
    "AZ": ["亚利桑那州", "亞利桑那州"],
    "Explore engineering, business, and creative programs around the Phoenix metro area.": [
      "在菲尼克斯都会区探索工程、商学和创意类课程。",
      "在鳳凰城都會區探索工程、商學和創意類課程。",
    ],
    "Oregon State University": ["俄勒冈州立大学", "俄勒岡州立大學"],
    "Oregon State": ["俄勒冈州立", "俄勒岡州立"],
    "Corvallis": ["科瓦利斯", "科瓦利斯"],
    "OR": ["俄勒冈州", "俄勒岡州"],
    "Explore engineering, biology, and natural resources at the Corvallis campus.": [
      "在科瓦利斯校区探索工程、生物学和自然资源。",
      "在科瓦利斯校區探索工程、生物學和自然資源。",
    ],

    "Northeast": ["东北部", "東北部"],
    "Midwest": ["中西部", "中西部"],
    "South": ["南部", "南部"],
    "West": ["西部", "西部"],
    "town campus": ["城镇校园","城鎮校園"],
    "rural campus": ["乡村校园","鄉村校園"],
    "urban campus": ["城市校园", "市區校園"],
    "suburban campus": ["郊区校园", "郊區校園"],
    "college-town campus": ["大学城校园", "大學城校園"],
    "public university": ["公立大学", "公立大學"],
    "private university": ["私立大学", "私立大學"],

    "coding": ["编程", "編程"],
    "technology": ["科技", "科技"],
    "math": ["数学", "數學"],
    "games": ["游戏", "遊戲"],
    "data": ["数据", "數據"],
    "problem solving": ["解决问题", "解決問題"],
    "building": ["动手制作", "動手製作"],
    "robotics": ["机器人", "機械人"],
    "physics": ["物理", "物理"],
    "design": ["设计", "設計"],
    "environment": ["环境", "環境"],
    "business": ["商业", "商業"],
    "money": ["金钱", "金錢"],
    "leadership": ["领导力", "領導能力"],
    "entrepreneurship": ["创业", "創業"],
    "biology": ["生物", "生物"],
    "animals": ["动物", "動物"],
    "chemistry": ["化学", "化學"],
    "health": ["健康", "健康"],
    "research": ["研究", "研究"],
    "people": ["人与社会", "人與社會"],
    "psychology": ["心理学", "心理學"],
    "debate": ["辩论", "辯論"],
    "history": ["历史", "歷史"],
    "writing": ["写作", "寫作"],
    "community": ["社区", "社區"],
    "art": ["艺术", "藝術"],
    "drawing": ["绘画", "繪畫"],
    "film": ["电影", "電影"],
    "storytelling": ["讲故事", "說故事"],

    "Confirm requirements": ["确认申请要求", "確認申請要求"],
    "Start your application": ["开始填写申请", "開始填寫申請"],
    "Prepare school documents": ["准备申请材料", "準備申請文件"],
    "Draft essays and activities": ["起草文书及活动经历", "起草申請文書及活動經歷"],
    "Check financial-aid steps": ["了解助学金申请步骤", "了解資助申請步驟"],
    "Submit and follow up": ["提交并跟进申请", "遞交並跟進申請"],
    "Follow the application link on the school’s first-year admissions page.": [
      "通过学校本科新生招生页面的链接进入申请系统。",
      "透過大學本科新生招生頁面的連結進入申請系統。",
    ],
    "Select the right entry term and applicant type.": [
      "选择正确的入学学期和申请类别。",
      "選擇正確的入學學期及申請類別。",
    ],
    "Collect academic records and test results. If the school asks for recommendations, ask your teachers or counselor early.": [
      "整理成绩单和考试成绩。如果学校要求推荐信，请尽早联系老师或升学顾问。",
      "整理成績表和考試成績。如果大學要求推薦信，請及早聯絡老師或升學輔導員。",
    ],
    "Answer each assigned prompt using your own experiences. Check the prompt, word limit, activities list, and any special materials before submitting.": [
      "用亲身经历回答每道文书题目。提交前确认题目、字数限制、活动清单及其他指定材料。",
      "用親身經歷回答每道文書題目。遞交前確認題目、字數限制、活動列表及其他指定文件。",
    ],
    "Look up which aid forms apply to you, when they are due, and whether the school has a separate scholarship application.": [
      "了解你需要填写哪些资助表格、提交期限，以及学校是否要求单独申请奖学金。",
      "了解你需要填寫哪些資助表格、遞交限期，以及大學是否要求另外申請獎學金。",
    ],
    "Review the application, follow the school’s submission instructions, and save the confirmation. Check the applicant portal for missing materials.": [
      "检查申请，按学校指示提交并保存确认回执。登录申请系统查看是否缺少材料。",
      "檢查申請，按大學指示遞交並保存確認紀錄。登入申請系統查看是否欠缺文件。",
    ],

    "Build a tool for your school": ["为学校做一个实用工具", "為學校做一個實用工具"],
    "Interview a few classmates, build one useful feature, and improve it after they try it.": [
      "采访几位同学，开发一项实用功能，再根据他们的试用反馈改进。",
      "訪問幾位同學，開發一項實用功能，再根據他們的試用意見改良。",
    ],
    "Work with public data": ["用公开数据做研究", "用公開數據做研究"],
    "Ask one question about a community you know, analyze a public dataset, and share your finding alongside the limits of the data.": [
      "围绕熟悉的社区提出一个问题，分析公开数据，再分享发现以及数据的局限。",
      "圍繞熟悉的社區提出一條問題，分析公開數據，再分享發現以及數據的局限。",
    ],
    "Prototype a simple improvement": ["制作一个改进方案的原型", "製作一個改良方案的原型"],
    "Find a practical problem, make a low-cost prototype, and test it against a clear success criterion.": [
      "找出一个实际问题，制作低成本原型，并用明确的标准测试它。",
      "找出一個實際問題，製作低成本原型，並用明確的準則測試它。",
    ],
    "Run a design challenge": ["组织一次设计挑战", "籌辦一次設計挑戰"],
    "Form a small team, compare two designs, and document how each version performed.": [
      "组建一个小团队，比较两种设计，并记录各自的表现。",
      "組成一個小組，比較兩款設計，並記錄各自的表現。",
    ],
    "Budget a student event": ["为学生活动制定预算", "為學生活動制定預算"],
    "Estimate expenses, compare actual spending, and explain one trade-off you made with your team.": [
      "估算开支，对照实际支出，并说明你和团队作出的一项取舍。",
      "估算開支，對照實際支出，並說明你和團隊作出的一項取捨。",
    ],
    "Research a local need": ["调查身边的一项需求", "調查身邊的一項需要"],
    "Interview potential users, test an idea on a small scale, and describe what changed based on feedback.": [
      "采访潜在用户，小规模测试一个想法，再说明你如何根据反馈作出调整。",
      "訪問潛在用戶，小規模測試一個構思，再說明你如何根據意見作出調整。",
    ],
    "Track biodiversity in one place": ["记录一个地点的生物多样性", "記錄一個地點的生物多樣性"],
    "Observe species in a public outdoor area over several visits and compare your recorded observations.": [
      "多次到同一个公共户外场所观察物种，并比较你的观察记录。",
      "多次到同一個公共戶外地方觀察物種，並比較你的觀察紀錄。",
    ],
    "Explain a health or science topic": ["讲解一个健康或科学主题", "講解一個健康或科學主題"],
    "Check reliable sources and create a short lesson, then ask classmates what made it easier to understand.": [
      "查阅可靠资料，设计一节短课，再问同学哪些地方让内容更容易理解。",
      "查閱可靠資料，設計一節短課，再問同學哪些地方令內容更容易理解。",
    ],
    "Research a school issue": ["研究一项校园议题", "研究一項校園議題"],
    "Compare different views on a school policy and propose a change based on the evidence you can collect.": [
      "比较大家对一项学校规定的不同看法，并根据搜集到的证据提出改进建议。",
      "比較大家對一項學校規定的不同看法，並根據搜集到的證據提出改善建議。",
    ],
    "Help run an existing community project": ["参与一个已有的社区项目", "參與一個現有的社區項目"],
    "Take ownership of one task and record what you learned about the people the project serves.": [
      "主动负责一项任务，并记录你对项目服务对象有了哪些认识。",
      "主動負責一項任務，並記錄你對項目服務對象有了哪些認識。",
    ],
    "Design for a real audience": ["为真实受众做设计", "為實際受眾做設計"],
    "Create a poster, short film, or layout for a school group. Keep early drafts and explain how feedback shaped your final work.": [
      "为学校团体制作海报、短片或版面设计。保留早期草稿，并说明反馈如何影响最终作品。",
      "為學校團體製作海報、短片或版面設計。保留早期草稿，並說明意見如何影響最終作品。",
    ],
    "Build a small exhibition": ["策划一场小型展览", "策劃一場小型展覽"],
    "Curate a series around one question, invite viewers to respond, and use their responses to revise one piece.": [
      "围绕一个问题策划一组作品，邀请观众反馈，并根据意见修改其中一件作品。",
      "圍繞一條問題策劃一組作品，邀請觀眾提出意見，再據此修改其中一件作品。",
    ],
    "Take responsibility in an activity you already enjoy": ["在感兴趣的活动中承担更多责任", "在感興趣的活動中承擔更多責任"],
    "Choose a specific goal, spend time on it regularly, and record your contribution and one thing you learned.": [
      "选一个具体目标，定期投入时间，并记录你的贡献和一项收获。",
      "選一個具體目標，定期投入時間，並記錄你的貢獻和一項得着。",
    ],
    "Try a small project before committing": ["先做一个小项目试试看", "先做一個小項目試試看"],
    "Talk to someone who does work you’re curious about, try one related task, and reflect on what you enjoyed.": [
      "和从事你感兴趣工作的人聊聊，尝试一项相关任务，想想自己喜欢其中的哪些部分。",
      "和從事你感興趣工作的人聊聊，試做一項相關任務，想想自己喜歡其中哪些部分。",
    ],

    "Start with the school’s aid office": ["先联系学校的资助办公室", "先聯絡大學的資助辦事處"],
    "Check aid for your applicant category. If you are an international applicant, ask about institutional aid and scholarships for international students.": [
      "查询你的申请类别可获得的资助。国际申请者可询问学校提供给国际学生的资助与奖学金。",
      "查詢你的申請類別可獲得的資助。國際申請者可查詢大學提供予國際學生的資助與獎學金。",
    ],
    "Estimate what you would pay": ["估算实际就读费用", "估算實際就讀開支"],
    "Use the school’s net price calculator if it supports your situation. Include housing, meals, travel, and other expenses when comparing schools.": [
      "如果条件适用，使用学校的净费用计算器。比较学校时，把住宿、餐饮、交通和其他开支也算进去。",
      "如情況適用，可使用大學的淨費用計算機。比較大學時，把住宿、膳食、交通和其他開支也算進去。",
    ],
    "Check federal aid eligibility": ["确认美国联邦学生资助资格", "確認美國聯邦學生資助資格"],
    "Review the federal eligibility rules. If you qualify, check the FAFSA deadline for your entry year and each school’s priority date.": [
      "查阅美国联邦学生资助的资格要求。如果符合条件，请查看你入学年份的 FAFSA 截止日期和各校的优先申请日期。",
      "查閱美國聯邦學生資助的資格要求。如符合資格，請查看你入學年份的 FAFSA 截止日期和各校的優先申請日期。",
    ],
    "Check the CSS Profile and school forms": ["确认 CSS Profile 和学校表格", "確認 CSS Profile 和大學表格"],
    "See whether the college requests the CSS Profile or its own forms, and which documents it needs from you.": [
      "确认学校是否要求提交 CSS Profile 或校方表格，以及需要附上哪些材料。",
      "確認大學是否要求遞交 CSS Profile 或校方表格，以及需要附上哪些文件。",
    ],
    "Compare offers and scholarship terms": ["比较资助方案和奖学金条款", "比較資助方案和獎學金條款"],
    "Compare out-of-pocket costs, grants, scholarships, and loans. Ask each school what you must do to keep the aid in later years.": [
      "比较自付费用、补助金、奖学金和贷款。询问各校，之后学年继续领取资助需要符合哪些条件。",
      "比較自付費用、補助金、獎學金和貸款。詢問各校，往後學年繼續領取資助需要符合哪些條件。",
    ],
  };

  const programTerms = new Map(window.UniPathPrograms.map(item => [
    item, programWords([item.title, ...item.detail, subjectAliases[item.majorId], item.keywords].join(" ")),
  ]));
  const schoolSearchIndex = new Map(curated.map(school => [school.id, schoolTerms(school)]));
  // The hosted overview can start with the curated records. Append the
  // directory once, then invalidate every view derived from catalog contents.
  async function ensureDirectory(){
    if(globe)return;
    const data=await window.UniPathWorld.deferred();
    if(globe)return;
    globe=data;
    for(const school of data.all){
      schools.push(school);schoolById.set(school.id,school);
      if(!countrySchools.has(school.country))countrySchools.set(school.country,[]);
      countrySchools.get(school.country).push(school);
    }
    catalogStates=[...new Set(countrySchools.get("US").map(row=>row.state))]
      .filter(key=>Object.hasOwn(stateLabels,key)).sort((a,b)=>stateLabels[a][0].localeCompare(stateLabels[b][0],"en-US"));
    for(const school of curated)if(globe.extras[school.id])schoolSearchIndex.set(school.id,schoolTerms(school));
    catalogByLanguage.clear();
    optionsByLocation.clear();
  }
  const counts={};
  for(const school of curated)counts[school.country]=(counts[school.country]||0)+1;
  if(globe){
    for(const school of globe.all)counts[school.country]=(counts[school.country]||0)+1;
  }else for(const [cc,n] of Object.entries(window.UniPathDirectoryLoad?.counts||{}))counts[cc]=(counts[cc]||0)+n;
  const size=Object.values(counts).reduce((a,b)=>a+b,0);

  window.Admissions = {
    ensureDirectory, get ready(){return Boolean(globe);},
    counts:Object.freeze(counts),size,worldSize:size-curated.length,
    get schools() {
      const language=languageIndex();
      if (!catalogByLanguage.has(language)) catalogByLanguage.set(language,Object.freeze(schools.map(localizedSchool)));
      return catalogByLanguage.get(language);
    },
    get majors() { return majors.map(localizedMajor); },
    get aidSteps() { return aidSteps.map(localizedResource); },
    get locationOptions() { return locationsFor(); },
    get countryOptions() { return destinationOptions(); },
    habitOptions,
    locationsFor,
    locationLabel,
    rankSchools,
    programsFor,
    recommendMajors,
    getSchool, usePersonal, withPersonal,
    applicationSteps,
    activityIdeas,
  };
})();
