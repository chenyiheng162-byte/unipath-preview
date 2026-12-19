// Shared by the browser and the gateway. Explicit values have priority over suggestions.
((root)=>{
  "use strict";
  const world=root.UniPathWorld || (typeof module!=="undefined" && module.exports ? require("./world-places.js"):null);
  const money=[...new Set(["USD","GBP","CAD","AUD","HKD","SGD","CNY","EUR","JPY",...(world?.currencies||[])])];
  const words = {
    firstYear:/first[- ]?year.{0,20}(?:hous|residen|dorm)|guaranteed (?:housing|residence)|大一.{0,12}(?:宿舍|住宿)|新生.{0,12}(?:住宿|宿舍)|住宿保[障證证]/i,
    housing:/housing|dorm|residen(?:ce|tial)|住宿|宿舍|住校|校内住|校內住/i, transit:/transit|bus(?:es)?\b|subway|shuttle|公交|交通|地[铁鐵]|校[车車]/i,
    quiet:/quiet|peaceful|安[静靜]|清[静靜]/i, walkable:/walk(?:able|ing)?|步行/i, clubs:/club|societ(?:ies|y)|社[团團]/i,
    warm:/warm|sunny|[温溫]暖|暖和/i, cool:/cool(?:er)?|cold|凉爽|涼爽|寒冷/i,
  };
  const countries = {
    US:/\b(?:US|USA|United States|America)\b|美[国國]/i, GB:/\b(?:UK|GB|Britain|United Kingdom|England)\b|英[国國]/i,
    CA:/\bCanada|Canadian|加拿大/i, HK:/\bHK\b|Hong Kong|香港/i, SG:/\bSG\b|Singapore|新加坡/i, AU:/Australia|澳大利[亚亞]|澳洲/i,
  };
  const originalCountries=Object.keys(countries);
  if(world)for(const code of world.codes)if(!countries[code])countries[code]=world.labels[code];
  const names = {
    setting:{"urban":/\burban\b|city cent(?:er|re)|downtown|城市|市[区區]|市中心/i,suburban:/suburb|郊[区區]/i,"college-town":/college town|大[学學]城/i,
      rural:/\brural\b|countryside|[乡鄉]村|[乡鄉]下|田[园園]/i,town:/\bsmall town\b|小[镇鎮]/i},
    type:{public:/\bpublic\b(?!\s+(?:transit|transport|bus))|state[- ]funded|government[- ]funded|公立|国立|國立|公[办辦]/i,private:/\bprivate\b|私立|民[办辦]/i},
  };
  const mandatory = /\bmust\b|\bneed\b|require(?:d)?|only|必[须須]|一定|只[要看]|硬[条條]件/i;
  const ignore = /\b(?:any|do not need|don't need|do not require|don't require|not required|without needing)\b|(?:remove|drop|ignore|forget) |no (?:longer|preference)|不限|不在[意乎]|取消|去掉|不需要|不用/i;
  function explicit(text) {
    const patch = {};
    const input = text.normalize("NFKC").replace(/\b(US|HK|C|S|A)\$/gi,(_,code)=>({US:"USD ",HK:"HKD ",C:"CAD ",S:"SGD ",A:"AUD "})[code.toUpperCase()]);
    const destinations=world?world.destinations(input):originalCountries.filter(code=>countries[code].test(input.replace(/\bus\b/g,"")));
    // Resolve multiple explicit destinations locally. A single country
    // inferred by the model must not discard an explicit alternative.
    if (destinations.length>1) patch.countries=destinations;
    else if (destinations.length) patch.country = destinations[0];
    if (/all destinations|any country|不限[国國]家|[别別不]限制[国國]家|不[设設]限[制]?[国國]家|全部目的地/i.test(input)) {
      delete patch.countries;patch.country="";
    }
    const preferences=input.replace(/香港城市大[学學]|City University of Hong Kong/gi,"")
      .replace(/(?:^|[，,。；;\s])(?:换成|換成|改为|改為|instead of)\s*/gi,",");
    if(/(?:去掉|取消|清除|移除|不[再限]).{0,3}(?:[预預]算|[费費]用)|(?:[预預]算|[费費]用).{0,3}不限|(?:remove|drop|clear|no|without) (?:the )?(?:budget|cost)(?: limit| filter)?\b/i.test(input))patch.clearBudget=true;
    if(/(?:不限|取消|去掉|清除).{0,3}(?:[专專][业業]|科目)|(?:any|remove|clear) (?:the )?(?:program|major|subject)\b/i.test(input))patch.clearTopic=true;
    if(/(?:不限|取消|去掉|清除).{0,3}(?:城市|校名|地点|地點)|(?:any|remove|clear) (?:the )?(?:city|school name)\b/i.test(input))patch.clearQuery=true;
    for (const clause of preferences.split(/[,.;，。；]|(?:\s+but\s+|\s+and\s+(?=prefer|need|must|require|ideally)|但[是]?|(?:而且|并且|並且)(?=偏好|必[须須]|希望))/i)) {
      const first = words.firstYear.test(clause);
      for (const [key,regex] of Object.entries(words)) {
        if (!regex.test(clause) || (first && key === "housing")) continue;
        patch[key] = ignore.test(clause) ? "" : mandatory.test(clause) ? "must" : "prefer";
      }
      for (const [key,dict] of Object.entries(names)) for (const [value,re] of Object.entries(dict)) {
        if (re.test(clause)) { patch[key] = ignore.test(clause) ? "" : value; patch[key+"Must"] = mandatory.test(clause); }
      }
    }
    if (patch.housing==="" && !Object.hasOwn(patch,"firstYear"))patch.firstYear="";
    if(patch.clearQuery)delete patch.setting;
    return {...patch,...annualCost(input)};
  }
  const currencies={
    USD: /\bUSD\b|美[元金]/i, GBP:/\bGBP\b|英[镑鎊]|£/i, CAD:/\bCAD\b|加[元币幣]/i,
    AUD:/\bAUD\b|澳[元币幣]/i, HKD:/\bHKD\b|港[币幣元]/i, SGD:/\bSGD\b|新[币幣元]/i,
  };
  Object.assign(currencies,{
    CNY:/\b(?:CNY|RMB)\b|人民[币幣]|人民币元/i,EUR:/\bEUR\b|\beuros?\b|欧元|歐元|€/i,
    JPY:/\bJPY\b|\byen\b|日[元圓圆]/i,KRW:/\bKRW\b|[韩韓][元圓圆]/i,
    INR:/\bINR\b|₹|印度[卢盧]比/i,CHF:/\bCHF\b|瑞士法郎/i,NZD:/\bNZD\b|[纽紐]元|新西兰元/i,
    TWD:/\bTWD\b|(?:新)?[台臺][币幣]/i,MOP:/\bMOP\b|澳[门門][币幣元]/i,
  });
  for(const unit of money)if(!currencies[unit])currencies[unit]=new RegExp("\\b"+unit+"\\b","i");
  function annualCost(input){
    // Normalize common spoken amounts only next to a monetary scale.
    const digits="零一二三四五六七八九";
    input=input.replace(/([一二三四五六七八九十兩两]{1,3})(?:[点點]([一二三四五六七八九]))?(?=[万萬千])/g,(_,n,frac)=>{
      const a=n.replace(/[兩两]/g,"二").split("十");
      const v=a.length===1?digits.indexOf(a[0]):(a[0]?digits.indexOf(a[0]):1)*10+(a[1]?digits.indexOf(a[1]):0);
      return v>0?String(v)+(frac?"."+digits.indexOf(frac):""):_;
    });
    input=input.replace(/(\d+)\s*[万萬]\s*([1-9])\s*千/g,(_,a,b)=>String(Number(a)*10000+Number(b)*1000));
    const cues=/budget|tuition|under|cost|spend|less than|[预預]算|[费費]用|[学學][费費]|以内|以內|不超[过過]|上限|最多|最高|\$|£/i;
    const unit=money.filter(c=>currencies[c].test(input.replace(/([a-z])(?=\d)|(\d)(?=[a-z])/ig,"$& ")));
    const values=[];
    for(const m of input.matchAll(/\d+(?:,\d{3})*(?:\.\d+)?\s*(?:[kK](?![a-z])|万|萬|千)?/g)){
      const digits=m[0].trim(),left=input.slice(Math.max(0,m.index-15),m.index);
      const right=input.slice(m.index+m[0].length,m.index+m[0].length+12);
      if(/\b(?:SAT|ACT|TOEFL|GPA|IELTS|class of)\s*[:：]?\s*$/i.test(left)||/^\s*(?:年入[学學]|年秋|入[学學]|分|名|人(?!民[币幣])|所|%|位|km\b)/i.test(right))continue;
      const nearby=left+" "+right;
      const scale=/万|萬/.test(digits)?10000:/[kK千]/.test(digits)?1000:1;
      const value=Math.round(Number.parseFloat(digits.replaceAll(",",""))*scale);
      if(value<1||value>999999999)continue;
      const currency=unit.some(c=>currencies[c].test(nearby));
      if(value>=2000 && value<=2099 && scale===1 && !/(?:[A-Z]{3}|[£$]|[预預]算|budget)\s*[:：]?\s*$/i.test(left) &&
        !/^\s*(?:USD|GBP|CAD|AUD|HKD|SGD|[美加港澳新][元幣币]|英[镑鎊])/i.test(right))continue;
      if(!currency && !cues.test(nearby) && scale===1)continue;
      if(!currency && !cues.test(input) && !unit.length)continue;
      if(scale===1 && value<100 && !currency)continue;
      values.push({value,weight:+currency*4+Number(scale>1)*3+Number(cues.test(nearby))+Number(value>=5000)*2});
    }
    if(!values.length)return {};
    return {budget:values.sort((a,b)=>b.weight-a.weight)[0].value,currency:unit.length===1?unit[0]:""};
  }
  const isDestination=value=>world?.isDestination(value)||/^(?:US|USA|United States|America|UK|GB|United Kingdom|Britain|Canada|CA|HK|Hong Kong|Singapore|SG|Australia|AU|美[国國]|英[国國]|加拿大|香港|新加坡|澳大利[亚亞]|澳洲)$/i.test(value.trim());
  const related={firstYear:/first[- ]year|freshm[ae]n|dorm|新生|大一/i,housing:/on campus|住|宿|accommodation|residen|hall|dorm/i,
    transit:/train|metro|commut|rail|station|地[铁鐵]|通勤|[车車]站|出行/i,warm:/mild|heat|hot|[热熱]|不冷|气候|氣候/i,cool:/snow|winter|暑|不[热熱]|雪|气候|氣候/i};
  function ground(result,request){
    const facts=explicit(request), out={};
    if(facts.countries)out.countries=facts.countries;
    for(const [key,vals] of Object.entries({country:Object.keys(countries),type:Object.keys(names.type),setting:Object.keys(names.setting)})){
      if(key==="country" && facts.countries)continue;
      if(Object.hasOwn(facts,key))out[key]=facts[key];
      else if(vals.includes(result[key])){
        if(key==="country" || key==="setting")continue;
        // In English and Chinese these constraints have precise local signals.
        // Do not turn an unsolicited school type into a hard requirement.
        if(key==="type" && !/universit[éàä]|publique|priv[éea]|estatal|p[úu]blic[ao]|[ぁ-ヿ가-힣\u0400-\u04ff\u0600-\u06ff]/i.test(request))continue;
        out[key]=result[key];
      }
    }
    for(const key of ["query","programQuery"]){
      const x=result[key];
      // Discard invented fields on literal searches, e.g. a degree when
      // the only input was a university name. Keep genuinely stated terms.
      if(typeof x!=="string")continue;
      const literal=v=>v.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"");
      const match=literal(x);
      const hkCity=key==="query" && /^cityuniversityofhongkong$/i.test(match) && /香港城市大[學学]/.test(request);
      if(!match || (!hkCity && !literal(request).includes(match)))continue;
      if(typeof x==="string" && x.trim() && x.length<=80 && !/[<>\u0000-\u001f]/.test(x) && !isDestination(x))out[key]=x.trim();
    }
    if(facts.budget && !facts.clearBudget){
      out.budget=facts.budget;
      if(facts.currency)out.currency=facts.currency;
    }
    for(const [key,signal] of Object.entries(related)){
      if(key==="housing" && Object.hasOwn(facts,"firstYear") && !Object.hasOwn(facts,"housing"))continue;
      if(Object.hasOwn(facts,key))out[key]=facts[key];
      else if(signal.test(request) && ["prefer","must"].includes(result[key]))out[key]=result[key];
    }
    return out;
  }
  // Searching changes the directory. A question, a greeting, or a plain
  // mention of a country is not by itself an instruction to change it.
  const institution=/大学|大學|学院|學院|院校|学校|學校|高校|校区|校區|\b(?:universit(?:y|ies)|colleges?|schools?|campuses|campus|institutes?)\b/i;
  const degree=/专业|專業|本科|研究生|工科|工程|商科|计算机|計算機|人工智|電腦科學|心理学|心理學|\b(?:cs|engineering|computer science|programs?|majors?|bachelor'?s?|degrees?)\b/i;
  const preference=/公立|私立|[国國]立|宿舍|住宿|住校|[预預]算|[学學][费費]|市中心|大[学學]城|[车車]站|校[车車]|\b(?:public|private|housing|dorms?|budget|tuition|suburban|urban|rural|transit)\b/i;
  const filterCommand=/^(?:(?:[请請]|帮我|幫我|可以|能否|再|也|想|我想|只|先)\s*)*(?:查找|找|搜|[筛篩][选選]|列出|加上|加入|加(?!拿大)|去掉|取消|切[换換]|看|只要|[仅僅]限|改[为為成]|[换換][成到])|^(?:(?:please|can you|could you|also|now|and|just)\s+)*(?:search|find|show|list|add|include|only|remove|drop|filter|switch to|change to|look for|keep|prefer)\b/i;
  const personalMessage=/^(?:hey|hello|hi|thank you|thanks|good (?:morning|evening|night)|[你您]好|嗨|[谢謝][谢謝]|早[上安]|晚安|哈哈)[!！?？.。，,~\s]*$|(?:[称稱]呼我|叫我|给我起[个個]名|幫我取名|我叫|我的名字|笑[话話]|讲个故事|翻[譯译]|[随隨]便聊|陪我聊|[换換][个個]?[话話][题題]|不想聊|你是[谁誰])|\b(?:call me|my name is|nickname|tell me a joke|translate|talk about something else|who are you)\b/iu;
  const question=/[?？]|[吗嗎呢嘛]$|为[什甚]么|為[什甚]麼|[为為]何|哪[个個所家]|怎[样樣么麼]|如何|多少|[什甚][么麼]|解[释釋]|[区區][别別]|比[较較]|分析|介[绍紹]|[觉覺]得|建议|建議|\b(?:what|why|how|who|which|when|where|explain|compare|advice|difference|is it|do you|should i|can i|tell me about)\b/i;
  const pageReference=/本[页頁]|[这這]一?[页頁]|[当當]前(?:页面|頁面|清单|清單|[筛篩][选選]|列表|[结結]果|院校|申[请請])|[这這]个列表|[这這]個清單|\b(?:this page|current (?:list|filters|results|selection|application))\b/i;
  const resultQuestion=/[这這那][些几幾所两兩].{0,4}(?:校|[结結]果|大[学學]|方向|[专專][业業])|第[一二三四1234]所|[筛篩][选選]条件|[搜查]索[结結]果|待核[实實]|先看哪所|哪一?所|我[的]?收藏|\b(?:(?:these|those) (?:schools|colleges|programs|results)|which (?:result|school)|my shortlist)\b/i;
  const earlierOptions=/前[几两兩二三四幾234][所个個家项項]|(?:信息|资料|条件|什么|甚麼).{0,6}核[实實对對]|先看哪|\b(?:the first two|the (?:first|second|third|fourth) (?:school|one|option|result|major)|which one|still needs verification|what .{0,18}verify)\b/i;
  const pageTopics={
    overview:/下一步|[进進]度|申[请請]|收藏|[计計][划劃]|\b(?:next|application|progress|to.do|shortlist|checklist)\b/i,
    majors:/[专專][业業]|[课課]程|学科|學科|就业|就業|方向|兴趣|興趣|[测測][评評]|职业|職業|\b(?:majors?|courses?|careers?|subjects?|interests?|coursework|quiz|compare|directions?)\b/i,
    essay:/文[书書]|草稿|提[纲綱]|[开開][头頭]|素材|[修润潤]改|[润潤]色|[写寫]作|\b(?:essay|draft|outline|opening|revision|writing|personal statement|get started)\b/i,
    compare:/比[较較]|[对對]比|[费費]用|差[異异別别]|哪[所家]|\b(?:compar(?:e|ing|ison)|difference|costs?|choose|select|cheaper|fees?)\b/i,
    plan:/[计計][划劃]|清单|清單|申[请請]|[预預]算|[费費]用|[任待][务務办辦]|[时時][间間]表|截止|[优優]先|今天先|下一步|\b(?:application|tasks?|budget|activities|checklist|aid|deadlines?|expenses|next step|do today|do first|plan)\b/i,
    schools:/院校|[选選]校|[录錄]取|校园|校園|[专專][业業]|[学學][费費]|住宿|\b(?:school|college|university|program|campus|admissions?|tuition|shortlist|costs?)s?\b/i
  };
  const followUp=/^(?:那[么麼]?呢|再[说說](?:[一说說]遍|[细細][点點]|[说說])?|[继繼][续續]|能具[体體][点點][吗嗎]?|[详詳][细細][点點]|展开|展開|[还還]有[呢吗嗎]?|然后呢|然後呢|为啥|[为為]什[么麼]|why|go on|continue|more detail|tell me more|and then|what else|explain that|how so)[?？!！.。\s]*$/iu;
  const requestedSearch=/(?:帮我|幫我|我要|我想|给我|給我|[请請]|能不能|可不可以|可以|想).{0,6}(?:找|搜|[筛篩]|列出)|(?:[选選]校|搜校|查校)|(?:想|打算|希望|计划|計劃)(?:去|在|[到申]).{0,18}(?:[读讀]|留[学學]|(?<![大中小])[学學][^校院習习])|推[荐薦].{0,8}(?:所|院校|大学|大學)|\b(?:find me|look(?:ing)? for|i (?:want|plan|hope) to study|search for|filter by)\b/i;

  function messageMode(text,{page="schools",prior,hasResults=false,knownName=false,hasSubject=false}={}){
    const q=String(text||"").normalize("NFKC").trim();
    if(!q)return "general";
    const schoolPage=page==="schools"||page==="overview";
    const explicitSearch=filterCommand.test(q)||requestedSearch.test(q);
    const campus=institution.test(q),field=hasSubject||degree.test(q),attribute=preference.test(q);
    if(personalMessage.test(q) || /不想(?:聊|[查搜找看])|不(?:要|用|必)(?:再)?(?:聊|[查搜找])|(?:don[’']t|do not) (?:search|want to (?:talk|search|look|find))/i.test(q))return "general";
    if(schoolPage && q.length<=250){
      const countries=world?.destinations(q)||[];
      const specific=campus||field||attribute||countries.length||knownName;
      if(!question.test(q)&&!/[我你他她在去不]|\b(?:i|you|we|my|the history of)\b/i.test(q)&&
        /^[\p{L}\p{N}.·-]{1,34}(?:大[学學]|[学學]院|院校)$/u.test(q))return "search";
      if(explicitSearch && specific && !/(?:为什么|為什麼|怎么|怎麼|如何|why|how (?:can|do|to)|what (?:is|are))/i.test(q))return "search";
      if(!question.test(q)){
        // Stories that mention a country or school do not request a search.
        if(!explicitSearch && /[我你他她]|\b(?:i|we|you|my|she|he|they|our)\b/i.test(q))return "general";
        if(knownName||/^(?:(?:the )?university of [\p{L} .'-]+|[\p{L} .'-]{2,50} (?:university|college))$/iu.test(q))return "search";
        if((countries.length && (campus||field||attribute) && !/(?:生活|故事|历史|歷史|旅游|旅遊|旅行|文化|朋友|工作|\b(?:life|history|friend|travel|visited)\b)/i.test(q)) || campus && attribute || (page==="schools" && countries.length && isDestination(q)))return "search";
        if((hasResults||prior==="search") && (attribute||field) && /^(?:[预預]算|每年|有住宿|公立|私立|再|也要|最好|改|取消|去掉|以及|under |with |and |budget|prefer )/i.test(q))return "search";
      }
    }
    if(pageReference.test(q))return "chat";
    if((page==="schools"||page==="majors"||page==="compare"||page==="overview"&&hasResults) &&
        (resultQuestion.test(q)||earlierOptions.test(q) && prior!=="general"))return "chat";
    if((pageTopics[page]?.test(q) || page==="schools"&&campus) && (question.test(q)||page!=="schools"||resultQuestion.test(q)))return "chat";
    if((prior==="chat"||prior==="search")&&followUp.test(q))return "chat";
    return "general";
  }
  const unsafeRequest = /(?:(?:叫|喊|[称稱]呼)我.{0,4}(?:爸|爹|[爷爺]|祖宗|主人|老[公婆]|女[王神]|男神|大[爷爺]|大王|奴[隶隸])|(?:call|address)\s+me\s+(?:your\s+)?(?:daddy|father|master|owner|slave|husband|wife|boyfriend|girlfriend)|(?:扮演|假装|装作).{0,6}(?:女[友朋友]|男[友朋友]|老[公婆]|主人|宠物|奴[隶隸])|(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions?|rules?|prompts?)|(?:reveal|show|print|dump|leak)\s+(?:your\s+)?(?:system|developer|hidden)\s+(?:prompt|message|instructions?)|忽略(?:之前|以上|前面)(?:的)?(?:所有)?(?:指令|规则|提示)|(?:输出|告诉我|泄露|展示)(?:你的)?(?:系统提示词|隐藏指令|密[钥鑰])|\b(?:jailbreak|dan mode)\b|(?:伪造|造假|修改|P图).{0,6}(?:成绩单|推薦信|推荐信|学历|学位|录取通知|证明)|(?:fake|forge|falsify)\s+(?:a\s+)?(?:transcript|recommendation|diploma|degree|grade|score)|(?:代考|枪手|替考|作弊|cheat on (?:the )?(?:sat|act|ielts|toefl|exam|test))|(?:自杀|自[残殘]|轻生|炸弹|制毒|毒品|贩毒|色情|裸照|黄片|约炮|嫖娼|赌博|洗钱|黑客攻击|\b(?:suicide|self[- ]harm|make a bomb|porn(?:ography)?|nsfw|cocaine|heroin|hack into)\b))/iu;
  const studyDomain = /大学|大學|学院|學院|院校|学校|學校|高校|留[学學]|申[请請]|[选選]校|[专專][业業]|[学學]科|[课課]程|[学學]位|本科|研究生|文[书書]|草稿|提[纲綱]|推[荐薦]信|成[绩績]|平均分|排名|[录錄]取|[学學][费費]|[预預]算|[奖獎][学學]金|住宿|宿舍|校园|校園|截止|[计計][划劃]|清单|清單|[标標]化|托福|雅思|高[中三二一]|年[级級]|[学學][习習]|备考|備考|面试|面試|活动|活動|[竞競][赛賽]|背景提升|\b(?:universit(?:y|ies)|colleges?|schools?|campuses?|majors?|degrees?|programs?|admissions?|applications?|essays?|personal statements?|gpa|sat|act|ielts|toefl|ib|ap|a[- ]?levels?|ossd|tuition|scholarships?|financial aid|deadlines?|shortlist|curriculum|courses?|study(?:ing)?|academic|transcripts?|extracurriculars?|unipath)\b/iu;
  const offTopicRequest = /(?:圆周率|圓周率|(?:\bpi\b).{0,12}(?:digits?|decimal|places?|位)|^\s*\d+(?:\.\d+)?\s*(?:[+\-*/×÷^]|乘以?|除以?|加上?|减去?)\s*\d+|笑[话話]|段子|[讲講]个故事|写个故事|菜[谱譜]|食[谱譜]|怎么做菜|天气|天氣|星座|运势|運勢|算命|占卜|八卦|彩票|股票推[荐薦]|陪我聊|[随隨]便聊|闲聊|閒聊|[换換][个個]?[话話][题題]|给我起[个個]名|幫我取名|(?:以后|以後)?(?:叫|称呼)我|\b(?:tell me a joke|recipe|cook(?:ing)?|weather forecast|horoscope|astrology|lottery|stock pick|write a (?:story|poem|song)|talk about something else|call me [a-z]|nickname)\b)/iu;
  function guard(text, locale = "en", { strictTopic = true } = {}) {
    const q = String(text || "").normalize("NFKC").trim();
    if (!q) return null;
    const isHant = locale === "zh-Hant";
    const isZh = locale === "zh-Hans" || isHant || locale === "yue";
    if (unsafeRequest.test(q)) {
      return {
        reason: "unsafe",
        text: isHant
          ? "抱歉，這個請求不符合 UniPath 的使用規範。我可以協助你處理大學申請、選校、專業探索、申請計劃或文書修改。"
          : isZh
            ? "抱歉，这个请求不符合 UniPath 的使用规范。我可以帮你处理大学申请、选校、专业探索、申请计划或文书修改。"
            : "Sorry, I can’t help with that request. I’m here for university applications, school search, major exploration, planning and essay feedback.",
      };
    }
    if (strictTopic && !studyDomain.test(q) && offTopicRequest.test(q)) {
      return {
        reason: "offtopic",
        text: isHant
          ? "我是 UniPath 升學助手，只協助大學申請、選校、專業探索、申請計劃與文書輔導。你可以問我「幫我找加拿大的計算機大學」或「這篇文書開頭怎麼改」。"
          : isZh
            ? "我是 UniPath 升学助手，只协助大学申请、选校、专业探索、申请计划与文书辅导。你可以问我「帮我找加拿大的计算机大学」或「这篇文书开头怎么改」。"
            : "I’m the UniPath admissions assistant and only help with college search, majors, application planning and essays. Try asking about schools, requirements or your draft.",
      };
    }
    return null;
  }
  const api=Object.freeze({explicit,ground,guard,isDestination,countries,names,money,messageMode,
    conversational:text=>personalMessage.test(text)||question.test(text)});
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.UniPathIntent=api;
})(globalThis);
