(() => {
  "use strict";

  const profiles = {
    mit: {
      note: [
        "Apply to MIT as a whole. Students choose a major with their first-year advisor at the end of their first year.",
        "申请时先向麻省理工学院提交统一申请。学生在本科第一学年结束时，在导师协助下选定专业。",
        "申請時先向麻省理工學院提交統一申請。學生在本科一年級結束時，在導師協助下選定主修。",
      ],
      noteUrl: "https://mitadmissions.org/help/faq/majors/",
      programsUrl: "https://catalog.mit.edu/degree-charts/",
      costsUrl: "https://sfs.mit.edu/undergraduate-students/the-cost-of-attendance/coa/",
      internationalUrl: "https://mitadmissions.org/apply/firstyear/international/",
    },
    stanford: {
      note: [
        "If you plan to submit Stanford’s optional arts portfolio, check its separate deadlines for the application and portfolio materials. You remain free to choose a major outside the arts.",
        "如果想提交斯坦福的可选艺术作品集，请查看申请表和作品集材料各自的截止时间。提交后仍可选择艺术以外的专业。",
        "如打算提交史丹福的自選藝術作品集，請查看申請表與作品集材料各自的截止時間。提交後仍可選修藝術以外的主修。",
      ],
      noteUrl: "https://admission.stanford.edu/apply/first-year/arts.html",
      programsUrl: "https://majors.stanford.edu/majors",
      costsUrl: "https://financialaid.stanford.edu/undergrad/budget/index.html",
      internationalUrl: "https://admission.stanford.edu/apply/international/",
    },
    "uc-berkeley": {
      note: [
        "If you want a high-demand major in the College of Letters & Science, Berkeley recommends listing it as your primary major on the UC application.",
        "如果想读文理学院（L&S）的热门专业，伯克利建议在加州大学申请表上将它列为首选专业。",
        "如想修讀文理學院（L&S）的熱門主修，柏克萊建議在加州大學申請表上將它列為首選主修。",
      ],
      noteUrl: "https://admissions.berkeley.edu/academics/letters-sciences-direct-program-major/",
      programsUrl: "https://undergraduate.catalog.berkeley.edu/programs",
      costsUrl: "https://financialaid.berkeley.edu/how-aid-works/student-budgets-cost-of-attendance/",
      internationalUrl: "https://www.admissions.berkeley.edu/apply-to-berkeley/international-students/requirements-for-international-students/",
    },
    michigan: {
      note: [
        "Check which undergraduate school or college offers the program you want. Michigan asks applicants to choose a specific school or college, with a separate option for dual enrollment.",
        "先查目标专业由哪个本科学院开设。密歇根大学要求申请者选择具体学院，也提供同时就读两个学院的选项。",
        "先查目標主修由哪所本科學院開辦。密歇根大學要求申請人選擇個別學院，亦設雙學院就讀選項。",
      ],
      noteUrl: "https://admissions.umich.edu/apply",
      programsUrl: "https://admissions.umich.edu/academics-majors/majors-degrees",
      costsUrl: "https://finaid.umich.edu/getting-started/estimating-costs",
      internationalUrl: "https://admissions.umich.edu/apply/international-applicants/requirements-deadlines",
    },
    "georgia-tech": {
      note: [
        "Georgia Tech reviews your intended major as part of the application. Use your coursework or activities to show how you became interested in the subject and prepared for it.",
        "佐治亚理工会在申请审阅中考虑你的意向专业。可以用课程或活动说明你如何对这个领域产生兴趣，以及做了哪些准备。",
        "佐治亞理工審閱入學申請時會考慮你有意修讀的主修。你可以用修讀過的科目或參與過的活動，說明興趣從何而來，以及做了哪些準備。",
      ],
      noteUrl: "https://admission.gatech.edu/first-year/major-selection",
      programsUrl: "https://www.gatech.edu/academics/bachelors-degree-programs",
      costsUrl: "https://finaid.gatech.edu/costs/undergraduate-costs",
      internationalUrl: "https://admission.gatech.edu/international/first-year/",
    },
    uw: {
      note: [
        "For direct entry to computer science or computer engineering at UW Seattle, list the program as your first-choice major on the first-year application.",
        "想申请华盛顿大学西雅图校区的计算机科学或计算机工程直录，必须在本科新生申请表中将对应专业列为首选。",
        "如希望獲華盛頓大學西雅圖校區的電腦科學或電腦工程直接取錄，須在本科一年級申請表上將該主修列為首選。",
      ],
      noteUrl: "https://admit.washington.edu/apply/admission-to-majors/",
      programsUrl: "https://admit.washington.edu/academics/majors/",
      costsUrl: "https://finance.uw.edu/tuition-fees/tuition/estimated-annual-cost-attendance-first-year-undergraduates",
      internationalUrl: "https://admit.washington.edu/apply/first-year/how-to-apply/",
    },
    "carnegie-mellon": {
      note: [
        "For College of Fine Arts programs, check your chosen school’s portfolio, audition, and additional application requirements. The requirements differ across programs.",
        "申请艺术学院时，请按所选院系查看作品集、试演和其他补充材料要求。各专业的要求不同。",
        "申請藝術學院時，請按所選學系查閱作品集、試演及其他補充資料要求。各課程的要求有所不同。",
      ],
      noteUrl: "https://www.cmu.edu/admission/admission/college-of-fine-arts-applicants",
      programsUrl: "https://www.cmu.edu/admission/majors-programs",
      costsUrl: "https://www.cmu.edu/sfs/tuition/undergraduate/index.html",
      internationalUrl: "https://www.cmu.edu/admission/admission/international-applicants",
    },
    cornell: {
      note: [
        "Apply to one undergraduate college or school at Cornell. Depending on your choice, you may also need to indicate an intended major on the application.",
        "申请康奈尔大学时要先选一所本科学院。部分学院还要求在申请表上填写意向专业。",
        "申請康奈爾大學時須先選一所本科學院。部分學院亦要求在申請表上填上有意修讀的主修。",
      ],
      noteUrl: "https://faq.enrollment.cornell.edu/admissions/application-process-requirements/do-i-have-to-declare-a-major-to-apply",
      programsUrl: "https://admissions.cornell.edu/academics/majors",
      costsUrl: "https://www.finaid.cornell.edu/cost-to-attend",
      internationalUrl: "https://admissions.cornell.edu/how-to-apply/first-year-applicants#information-for",
      internationalLabel: ["International Students tab", "国际学生栏目", "國際學生欄目"],
    },
    illinois: {
      note: [
        "The first-year application lets you choose a first-choice and an optional second-choice major. Check the FAQ for programs that are unavailable as second choices, including computer science and its blended majors.",
        "本科新生申请可以填写首选专业和可选的第二志愿。请在申请常见问题中核对哪些专业不能填为第二志愿，例如计算机科学及其跨学科专业。",
        "本科一年級申請可填首選主修及第二志願。請查閱入學常見問題，核對哪些主修不設第二志願，例如電腦科學及其跨學科主修。",
      ],
      noteUrl: "https://www.admissions.illinois.edu/first-year-apply-faq/",
      programsUrl: "https://catalog.illinois.edu/undergraduate/",
      costsUrl: "https://www.osfa.illinois.edu/cost/undergraduate-cost/",
      internationalUrl: "https://www.admissions.illinois.edu/international-requirements",
    },
    "arizona-state": {
      note: [
        "Some ASU degrees set higher first-year admission requirements. Find the specific degree in ASU Degree Search and read its requirements before applying.",
        "亚利桑那州立大学的部分专业对本科新生设有更高的入学要求。提交申请前，请用校方的专业搜索工具查看目标专业的具体门槛。",
        "亞利桑那州立大學部分課程的本科一年級入學要求較高。提交申請前，請用校方的課程搜尋工具查閱目標課程的具體要求。",
      ],
      noteUrl: "https://admission.asu.edu/apply/first-year/admission",
      programsUrl: "https://degrees.asu.edu/bachelors",
      costsUrl: "https://tuition.asu.edu/cost",
      internationalUrl: "https://admission.asu.edu/apply/international/first-year",
    },
    "oregon-state": {
      note: [
        "Check the campus availability of your chosen major before selecting Corvallis or OSU-Cascades in Bend. Oregon State’s major finder shows which programs are offered at each campus.",
        "在选择科瓦利斯校区或本德的 OSU-Cascades 校区前，先用校方的专业查询工具确认目标专业在哪个校区开设。",
        "選擇科瓦利斯校區或本德的 OSU-Cascades 校區前，先用校方的主修搜尋工具確認目標主修在哪個校區開辦。",
      ],
      noteUrl: "https://admissions.oregonstate.edu/application-workshops",
      programsUrl: "https://admissions.oregonstate.edu/find-your-major",
      costsUrl: "https://financialaid.oregonstate.edu/cost-attendance",
      internationalUrl: "https://admissions.oregonstate.edu/international/programs/undergraduate-degree-programs/first-year-freshman",
    },
  };

  const addedProfiles = new Map([
    ...(window.UniPathExtendedCatalog ?? []),
    ...(window.UniPathInternationalCatalog ?? []),
    ...(window.UniPathUS?.added ?? []),
    ...(window.UniPathAdditionalSchools ?? []),
  ].map(profile => [profile.id, profile]));

  window.UniPathSchoolResources = {
    get(id) {
      const profile = Object.hasOwn(profiles, id) ? profiles[id] : addedProfiles.get(id);
      if (!profile) return undefined;
      const { note, noteUrl, programsUrl, costsUrl, internationalUrl, internationalLabel } = profile;
      const { localize } = window.UniPathI18n;
      return {
        note: localize(...note),
        noteUrl: noteUrl ?? programsUrl,
        programsUrl:window.UniPathDirectories?.schools[id]?.url || programsUrl,
        costsUrl,
        internationalUrl,
        internationalLabel: internationalLabel ? localize(...internationalLabel) : undefined,
      };
    },
  };
})();
