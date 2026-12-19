(() => {
  "use strict";

  const paths = {
    GB: {
      summary: [
        "Start with the exact courses you want to study, then check the UCAS route and each course’s entry requirements.",
        "先选定想申请的具体课程，再核对 UCAS 申请方式和各课程的入学要求。",
        "先選定想報讀的課程，再核對 UCAS 申請途徑及各課程的入學要求。",
      ],
      checklist: {
        start: [
          "Find the university and course codes in UCAS. Check each course’s deadline and whether the university asks for a separate form or admissions test.",
          "在 UCAS 核对院校和课程代码。查看各课程的截止时间，以及院校是否要求额外表格或入学考试。",
          "在 UCAS 核對院校及課程編號。查看各課程的截止日期，並確認院校有否要求額外表格或入學試。",
        ],
        records: [
          "Add your completed and pending qualifications. Ask your school or referee about the UCAS reference and predicted grades for pending qualifications.",
          "填写已取得和正在修读的学历。向学校或推荐人确认 UCAS 推荐信，以及尚未取得的资格成绩如何提供预估分。",
          "填寫已取得及正在修讀的資歷。向學校或推薦人確認 UCAS 推薦信，並了解未考取的資歷如何提供預測成績。",
        ],
        essay: [
          "Draft answers to UCAS’s personal statement questions. Show why you chose the subject, how your studies prepared you, and what you did outside class.",
          "起草 UCAS 个人陈述各题的回答。写清为什么选择该学科、课程给了你什么准备，以及你在课堂之外做过什么。",
          "起草 UCAS 個人陳述各題的答案。寫清楚為何選擇該學科、修讀科目如何幫你準備，以及你在課堂以外做過甚麼。",
        ],
        aid: [
          "Check tuition for your fee status, then compare accommodation and living costs. Read the eligibility and deadlines for each undergraduate award.",
          "按你的学费类别查询费用，再比较住宿和生活开支。逐项查看本科奖学金的资格及截止时间。",
          "按你的學費類別查閱費用，再比較住宿及生活開支。逐項查看本科獎學金的資格及截止日期。",
        ],
      },
      sections: [
        {
          title: ["Courses and the UCAS route", "课程与 UCAS 申请", "課程及 UCAS 申請"],
          summary: [
            "UK undergraduate applications generally go through UCAS, with requirements and deadlines attached to individual courses.",
            "英国本科通常通过 UCAS 申请。不同课程有各自的入学要求和截止时间。",
            "英國本科一般透過 UCAS 申請。各課程設有個別入學要求及截止日期。",
          ],
          items: [
            ["Check subjects, grades, and English requirements on the course page for your qualification.", "按你修读的学历，在课程网页查阅科目、成绩和英语要求。", "按你修讀的資歷，在課程網頁查閱科目、成績及英語要求。"],
            ["Use the relevant entry cycle to check early deadlines and any tests, interviews, or portfolios.", "按目标入学年份核对较早的截止日期，并查看是否需要考试、面试或作品集。", "按目標入學年份核對較早的截止日期，並查看是否須參加入學試、面試或提交作品集。"],
          ],
          links: [
            { label: ["UCAS application guide", "UCAS 申请指南", "UCAS 申請指南"], url: "https://www.ucas.com/applying/applying-to-university/filling-in-your-ucas-application" },
            { label: ["UCAS dates and deadlines", "UCAS 日期与截止时间", "UCAS 日期及截止時間"], url: "https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications" },
          ],
        },
        {
          title: ["Personal statement and supporting materials", "个人陈述与申请材料", "個人陳述及申請文件"],
          summary: [
            "Give specific evidence of your interest and preparation, and coordinate your reference before submitting.",
            "用具体例子说明你的兴趣和准备，并在提交前与推荐人沟通。",
            "用具體例子說明你的興趣及準備，並在遞交前與推薦人溝通。",
          ],
          items: [
            ["Organize your draft around the UCAS questions and explain what you learned from each example.", "按 UCAS 的问题组织初稿，说明每个例子让你学到了什么。", "按 UCAS 的問題組織初稿，說明每個例子讓你學到甚麼。"],
            ["Ask your school when it needs the draft, qualification details, and information for your reference.", "向学校确认提交初稿、学历信息和推荐信所需资料的时间。", "向學校確認何時須交初稿、資歷資料及撰寫推薦信所需的資料。"],
          ],
          links: [
            { label: ["UCAS personal statement questions", "UCAS 个人陈述题目", "UCAS 個人陳述題目"], url: "https://www.ucas.com/applying/applying-to-university/writing-your-personal-statement/the-new-personal-statement-for-2026-entry" },
          ],
        },
        {
          title: ["Fees and funding", "学费与资助", "學費及資助"],
          summary: [
            "Compare the fee quoted for your applicant status alongside accommodation and living costs.",
            "比较适用于你的学费，同时估算住宿和生活费用。",
            "比較適用於你的學費，並估算住宿及生活開支。",
          ],
          items: [
            ["Check if the award covers an undergraduate course and whether it needs a separate application.", "确认该资助是否面向本科课程，以及是否需要另行申请。", "確認該資助是否適用於本科課程，以及是否須另行申請。"],
          ],
          links: [
            { label: ["British Council scholarships and funding", "英国文化教育协会奖学金与资助", "英國文化協會獎學金及資助"], url: "https://study-uk.britishcouncil.org/scholarships-funding" },
          ],
        },
      ],
    },
    CA: {
      summary: [
        "Start with the university’s program page. The correct application route depends on the institution and province.",
        "先查看院校的专业网页。正确的申请方式取决于院校和所在省份。",
        "先查閱院校的課程網頁。正確的申請途徑視乎院校及所在省份。",
      ],
      checklist: {
        start: [
          "Check the university’s undergraduate instructions. Ontario universities generally use OUAC. Elsewhere, follow the school’s instructions for a provincial or university portal.",
          "查阅学校的本科申请说明。安大略省大学通常使用 OUAC；其他省份按学校指引选择省级系统或院校系统。",
          "查閱院校的本科申請指引。安大略省大學一般使用 OUAC；其他省份按院校指引用省級或院校系統。",
        ],
        records: [
          "Check required high-school subjects and how to send transcripts for your province or international qualification. Add any required English evidence.",
          "查看与你的省份或国际学历对应的高中科目要求和成绩单提交方式，并按要求准备英语能力证明。",
          "查閱與你所屬省份或國際資歷相應的高中科目要求及成績單遞交方式，並按要求準備英語能力證明。",
        ],
        essay: [
          "Open the exact program’s page for any supplemental profile, portfolio, interview, or written answers. Check its submission instructions.",
          "在目标专业网页查看是否需要补充问答、个人档案、作品集或面试，并核对提交方式。",
          "在目標課程網頁查看是否須提交補充問答、個人簡介、作品集或參加面試，並核對遞交方式。",
        ],
        aid: [
          "Compare tuition for your status, housing and other student expenses, then verify entrance-award eligibility and whether another application is needed.",
          "比较适用于你的学费、住宿和其他学生开支，再核对入学奖学金的资格及是否需要单独申请。",
          "比較適用於你的學費、住宿及其他學生開支，再核對入學獎學金的資格及是否須另行申請。",
        ],
      },
      sections: [
        {
          title: ["Find the right portal", "找到正确的申请系统", "找出適用的申請系統"],
          summary: [
            "OUAC processes Ontario university applications. In other provinces, follow each institution’s instructions.",
            "OUAC 处理安大略省大学的申请。其他省份请按各院校的说明办理。",
            "OUAC 處理安大略省大學的申請。其他省份請按個別院校的指引辦理。",
          ],
          items: [
            ["UBC directs applicants to EducationPlannerBC. McGill provides its own application instructions.", "英属哥伦比亚大学指引申请者使用 EducationPlannerBC。麦吉尔大学提供自己的申请说明。", "卑詩大學指引申請人使用 EducationPlannerBC。麥基爾大學提供自己的申請指引。"],
            ["Check program prerequisites, transcript rules, and any separate supplements after choosing a campus and program.", "选定校区和专业后，查询先修科目、成绩单要求和单独提交的补充材料。", "選定校區及課程後，查閱先修科目、成績單要求及須另行遞交的補充文件。"],
          ],
          links: [
            { label: ["OUAC guidance for international applicants", "OUAC 国际申请指南", "OUAC 國際申請指引"], url: "https://www.ouac.on.ca/planning/i-am-an-international-applicant" },
            { label: ["UBC application steps", "英属哥伦比亚大学申请步骤", "卑詩大學申請步驟"], url: "https://you.ubc.ca/applying-ubc/how-to-apply/application/" },
            { label: ["McGill application steps", "麦吉尔大学申请步骤", "麥基爾大學申請步驟"], url: "https://www.mcgill.ca/undergraduate-admissions/apply" },
          ],
        },
        {
          title: ["Costs and entrance awards", "费用与入学奖学金", "開支及入學獎學金"],
          summary: [
            "Tuition and living costs vary by program and location. Use a university’s own figures for your budget.",
            "不同专业和地区的学费与生活开支不同。以院校公布的数据做预算。",
            "各課程及地區的學費與生活開支各異。按院校公布的數據編列預算。",
          ],
          items: [
            ["Include housing, textbooks, local transport, and any required student fees.", "把住宿、教材、当地交通和必缴的学生费用算在内。", "把住宿、教材、當地交通及必繳的學生費用計算在內。"],
            ["Check if you are automatically considered for entrance awards or need to file a separate application.", "查询入学奖学金是否会自动评审，还是需要单独申请。", "查核入學獎學金會否自動評核，或須另行申請。"],
          ],
          links: [
            { label: ["EduCanada costs for international students", "EduCanada 国际学生费用指南", "EduCanada 國際學生開支指引"], url: "https://www.educanada.ca/programs-programmes/education_cost-cout_education.aspx?lang=eng" },
          ],
        },
      ],
    },
    AU: {
      summary: [
        "Confirm the university’s route for your qualification, applicant status, and intended intake. Some use a state admissions centre and some take direct applications.",
        "按你的学历、申请身份和入学批次核对院校的申请方式。部分申请通过州级招生中心，部分直接向学校提交。",
        "按你的資歷、申請人身分及入學學期核對院校的申請途徑。部分申請經州級招生中心遞交，部分直接向院校申請。",
      ],
      checklist: {
        start: [
          "On the institution’s page, select your applicant status, qualification location, and intake. Use the admissions centre or the university portal it names.",
          "在院校网页选定申请身份、学历取得地点和入学批次，然后使用网页指定的招生中心或校方系统。",
          "在院校網頁選定申請人身分、取得資歷的地點及入學學期，再使用網頁指定的招生中心或院校系統。",
        ],
        records: [
          "Match your qualification and subjects to the course prerequisites. Check how the university accepts current results and later final results.",
          "按课程的先修要求核对你的学历与科目。查明学校如何接收现有成绩和后续正式成绩。",
          "按課程的先修要求核對你的資歷及科目。了解院校如何接收現有成績及其後的正式成績。",
        ],
        essay: [
          "Open the course requirements for any supplementary questions, auditions, or portfolios. Use the instructions and dates specific to your course.",
          "在课程要求中查找补充问答、试演或作品集等材料，按具体课程的说明和日期准备。",
          "在課程要求中查找補充問答、試演或作品集等文件，並按個別課程的指引及日期準備。",
        ],
        aid: [
          "Check tuition for your course and applicant status, then compare housing and living costs. Read each scholarship’s separate eligibility rules.",
          "按课程和申请身份查看学费，再比较住宿和生活开支。仔细核对每项奖学金的申请条件。",
          "按課程及申請人身分查閱學費，再比較住宿及生活開支。核對各項獎學金的申請資格。",
        ],
      },
      sections: [
        {
          title: ["Check direct and centre application routes", "核对直接申请与招生中心途径", "核對直接申請及經招生中心申請的途徑"],
          summary: [
            "The route can change with your qualification and intake, even for the same university.",
            "即使是同一所院校，申请途径也可能随学历和入学批次而变。",
            "即使是同一所院校，申請途徑亦可能因資歷及入學學期而異。",
          ],
          items: [
            ["Check the applicant status and qualification details that the university asks for, including where you completed the qualification.", "核对学校要求的申请身份与学历信息，包括你在哪里完成该学历。", "核對院校要求的申請人身分及資歷資料，包括你在哪裏完成該項資歷。"],
            ["Look up subject prerequisites and any early supplementary requirements on the exact course page.", "在具体课程网页查询先修科目及需要提前提交的额外材料。", "在個別課程網頁查閱先修科目及須提早遞交的補充文件。"],
          ],
          links: [
            { label: ["Study Australia application guide", "澳大利亚留学官方申请指南", "澳洲留學官方申請指南"], url: "https://www.studyaustralia.gov.au/en/plan-your-studies/how-to-apply-to-study" },
            { label: ["Melbourne’s international routes by qualification", "墨尔本大学按学历划分的国际申请途径", "墨爾本大學按資歷劃分的國際申請途徑"], url: "https://study.unimelb.edu.au/how-to-apply/undergraduate-study/international-applications/applications" },
          ],
        },
        {
          title: ["Build a cost estimate", "估算学习开支", "估算升學開支"],
          summary: [
            "Start with the university’s course fees and compare realistic costs for your campus and city.",
            "先查学校公布的课程费用，再按校区和城市估算实际开支。",
            "先查院校公布的課程費用，再按校區及城市估算實際開支。",
          ],
          items: [
            ["Include living costs and verify whether scholarships require a separate application.", "把生活开支计入预算，并确认奖学金是否需要单独申请。", "把生活開支計入預算，並確認獎學金是否須另行申請。"],
          ],
          links: [
            { label: ["Study Australia living and education costs", "澳大利亚学习与生活费用", "澳洲升學及生活開支"], url: "https://www.studyaustralia.gov.au/en/life-in-australia/living-and-education-costs" },
          ],
        },
      ],
    },
    HK: {
      summary: [
        "Check local or non-local status and the qualification you will use. HKDSE applicants should verify JUPAS eligibility. Universities provide direct routes for other qualifications and applicant categories.",
        "分别确认本地或非本地身份，以及用于申请的学历。用 HKDSE 成绩申请时先核对 JUPAS 资格；其他学历和申请类别可查询各校的直接申请途径。",
        "分開確認本地或非本地身分，以及用於申請的資歷。以 HKDSE 成績申請，先核對 JUPAS 資格；其他資歷及申請類別可查閱各院校的直接申請途徑。",
      ],
      checklist: {
        start: [
          "Check your local or non-local status with the university and review JUPAS eligibility if using HKDSE. For IB or other qualifications, check the appropriate university direct route.",
          "向院校确认本地或非本地身份；如用 HKDSE 成绩申请，先核对 JUPAS 资格。持 IB 等学历请查询适用的院校直接申请途径。",
          "向院校確認本地或非本地身分；如以 HKDSE 成績申請，先核對 JUPAS 資格。持 IB 等資歷請查閱適用的院校直接申請途徑。",
        ],
        records: [
          "Check general entrance requirements and subject requirements for the exact programme. Follow the route’s instructions for transcript and pending-result submission.",
          "核对通用入学要求和具体专业的科目要求。按申请途径的说明提交成绩单及尚未公布的成绩。",
          "核對一般入學要求及個別課程的科目要求。按申請途徑的指引遞交成績單及其後公布的成績。",
        ],
        essay: [
          "Check the university and programme’s own statement, interview, portfolio, or additional form instructions for your route.",
          "根据你的申请途径，查看院校和专业对个人陈述、面试、作品集或额外表格的具体说明。",
          "按你的申請途徑，查閱院校及課程對個人陳述、面試、作品集或額外表格的指引。",
        ],
        aid: [
          "Use the tuition and living-cost figures for your applicant category. Check award eligibility and whether you must submit a separate application.",
          "按自己的申请类别查询学费与生活开支，并确认奖学金资格及是否需要额外申请。",
          "按自己的申請類別查閱學費及生活開支，並確認獎學金資格及是否須另行申請。",
        ],
      },
      sections: [
        {
          title: ["JUPAS or direct application", "JUPAS 还是直接申请", "JUPAS 或直接申請"],
          summary: [
            "Make two checks first: how the institution classifies your status and which qualification supports your application.",
            "先确认两项信息：院校如何界定你的身份，以及你用哪种学历申请。",
            "先核對兩項資料：院校如何界定你的身分，以及你以哪種資歷申請。",
          ],
          items: [
            ["Use the official JUPAS eligibility rules if applying on HKDSE results. Ask the institution if you hold more than one qualification.", "如用 HKDSE 成绩申请，请查阅 JUPAS 官方资格规则。若同时持有多种学历，请向院校核对。", "如以 HKDSE 成績申請，請查閱 JUPAS 官方資格規則。如同時持有多項資歷，請向院校核對。"],
            ["For IB or other qualifications, check the university’s direct application requirements for your status and programme.", "持 IB 等学历时，按申请身份和专业查询各校的直接申请要求。", "持 IB 等資歷時，按申請人身分及課程查閱各院校的直接申請要求。"],
          ],
          links: [
            { label: ["JUPAS eligibility requirements", "JUPAS 申请资格", "JUPAS 申請資格"], url: "https://www.jupas.edu.hk/en/eligibility/" },
            { label: ["HKU international qualifications and non-JUPAS routes", "港大国际学历与非 JUPAS 途径", "港大國際資歷及非聯招途徑"], url: "https://admissions.hku.hk/apply/international-qualifications" },
          ],
        },
        {
          title: ["Application materials and costs", "申请材料与费用", "申請文件及開支"],
          summary: [
            "Use the exact programme page to confirm requirements, then check the university’s fee and award pages.",
            "通过具体专业网页确认入学要求，再查阅院校的费用与奖学金网页。",
            "在個別課程網頁確認入學要求，再查閱院校的學費及獎學金網頁。",
          ],
          items: [
            ["Record any interviews, portfolios, English evidence, or documents in your checklist.", "把面试、作品集、英语证明或其他文件要求记入申请清单。", "把面試、作品集、英語能力證明或其他文件要求記入申請清單。"],
            ["Compare tuition for your student category, accommodation costs, and award terms.", "比较适用于你申请类别的学费、住宿费用和奖学金条款。", "比較適用於你身分的學費、住宿開支及獎學金條款。"],
          ],
          links: [
            { label: ["HKU tuition and living expenses", "港大学费与生活开支", "港大學費及生活開支"], url: "https://www.admissions.hku.hk/fees-and-scholarships/fees" },
            { label: ["HKU scholarship directory", "港大奖学金目录", "港大獎學金目錄"], url: "https://admissions.hku.hk/fees-and-scholarships/scholarships" },
          ],
        },
      ],
    },
    SG: {
      summary: [
        "Use each university’s undergraduate admissions portal and match yourself to its applicant category and qualification.",
        "按院校划分的申请类别和学历要求，使用各校的本科招生系统。",
        "按院校劃分的申請人類別及資歷要求，使用各院校的本科招生系統。",
      ],
      checklist: {
        start: [
          "Identify the correct qualification group and residency category in the university’s instructions. Create an application in that university’s portal.",
          "从院校申请说明中确认适用的学历分组和居民身份类别，再在该校系统创建申请。",
          "從院校申請指引中確認適用的資歷組別及居民身分類別，再在該院校系統建立申請。",
        ],
        records: [
          "Check subject prerequisites, English evidence, and how to submit pending and final results for your qualification.",
          "按你的学历核对科目先修要求、英语能力证明，以及预估和最终成绩的提交方式。",
          "按你的資歷核對先修科目、英語能力證明，以及未公布成績及最終成績的遞交方式。",
        ],
        essay: [
          "Read the university’s questions and course-specific requirements for interviews, portfolios, tests, or examples of your activities.",
          "阅读该校的申请问题及具体专业要求，查看是否需要准备面试、作品集、测试或活动经历。",
          "閱讀院校設定的申請問題及個別課程要求，查看是否須準備面試、作品集、測試或活動經驗。",
        ],
        aid: [
          "Compare tuition with and without any applicable subsidy. Read the terms of tuition grants and scholarships for your applicant status before accepting.",
          "比较适用补贴前后的学费。接受学费补助或奖学金前，先按申请身份查清条款。",
          "比較適用資助前後的學費。接受學費津貼或獎學金前，先按申請人身分查閱條款。",
        ],
      },
      sections: [
        {
          title: ["Choose the correct university route", "选择适用的院校申请途径", "選用適合的院校申請途徑"],
          summary: [
            "Singapore universities publish their own application instructions. Choose your qualification group on each university’s page.",
            "新加坡各院校分别发布申请说明。在各校网页选择适用的学历分组。",
            "新加坡各院校各自公布申請指引。在各院校網頁選擇適用的資歷組別。",
          ],
          items: [
            ["Check the application window and final-result submission rules for your qualification and applicant status.", "按学历和申请身份查看申请时间及最终成绩提交规则。", "按資歷及申請人身分查閱申請時段及最終成績遞交規則。"],
            ["Confirm subject prerequisites and any interviews, tests, short responses, or portfolio requirements for your intended course.", "确认意向课程的先修科目，以及面试、测试、简答或作品集等要求。", "確認有意報讀課程的先修科目，以及面試、測試、簡答或作品集等要求。"],
          ],
          links: [
            { label: ["NUS undergraduate applicant groups", "新加坡国立大学本科申请类别", "新加坡國立大學本科申請類別"], url: "https://www.nus.edu.sg/oam/admissions/" },
            { label: ["NTU undergraduate admission requirements", "南洋理工大学本科入学要求", "南洋理工大學本科入學要求"], url: "https://www.ntu.edu.sg/admissions/undergraduate/admissions/general-admission-requirements" },
          ],
        },
        {
          title: ["Tuition, grants, and award conditions", "学费、补助与奖学金条件", "學費、津貼及獎學金條款"],
          summary: [
            "Read the fee table for your intake and ask which grant or aid schemes are available for your circumstances.",
            "查阅对应入学批次的学费表，并确认哪些补助和资助适用于你的情况。",
            "查閱對應入學學期的學費表，並確認有哪些津貼及資助計劃適用於你的情況。",
          ],
          items: [
            ["Check grant or scholarship terms, including any service obligation, before accepting an offer.", "接受资助前，查询学费补助或奖学金是否附带服务义务等条款。", "接受資助前，查閱學費津貼或獎學金的條款，包括有否服務義務。"],
          ],
          links: [
            { label: ["SMU explanation of the Tuition Grant Scheme", "新加坡管理大学学费补助计划说明", "新加坡管理大學學費津貼計劃說明"], url: "https://admissions.smu.edu.sg/faqs/tuition-fees-and-financial-aid/what-tuition-grant-scheme" },
            { label: ["NUS financial aid eligibility", "新加坡国立大学资助资格", "新加坡國立大學資助資格"], url: "https://nus.edu.sg/oam/financial-aid/overview-eligibility/full-time-undergraduates" },
          ],
        },
      ],
    },
  };

  function localized(values) {
    return window.UniPathI18n?.localize(...values) ?? values[0];
  }

  function get(country) {
    if (!Object.hasOwn(paths, country)) return undefined;
    const path = paths[country];
    return {
      summary: localized(path.summary),
      checklist: Object.fromEntries(Object.entries(path.checklist).map(([id, value]) => [id, localized(value)])),
      sections: path.sections.map(({ title, summary, items, links }) => ({
        title: localized(title),
        summary: localized(summary),
        items: items.map(localized),
        links: links.map(({ label, url }) => ({ label: localized(label), url })),
      })),
    };
  }

  window.UniPathInternationalPaths = { get };
})();
