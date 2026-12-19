(function () {
  "use strict";

  const samplePrompt = "Describe a challenge you encountered and explain how it changed the way you approach a problem.";

  const sampleDraft = `At 4:40 on Friday, our automatic plant waterer was still watering an empty pot. I had spent two weeks on the code. I assumed the sensor was broken, so I reached for a spare before my teammate asked whether we had ever tested the sensor on its own.

We disconnected the pump and recorded the sensor readings in the notebook. The numbers hardly changed when we poured water into the soil. Then I moved the sensor down a few centimeters and watched the reading jump. I had wedged it near the rim, where the soil stayed dry even when the roots were soaked. The part I wanted to replace was doing exactly what it was supposed to do.

The following week, I brought our notebook to the robotics club. I added a column labeled “What would prove us wrong?” next to every guess. When a motor stopped turning, we measured the battery voltage before opening the motor case. We found the loose wire in five minutes.

I used to treat the first explanation I could defend as a good enough answer. Now I try to name what evidence would change my mind before I change the design. The dried-out strip of soil by the rim reminded me to ask what my measurement actually describes.`;

  function localize(english, simplified, traditional) {
    return window.UniPathI18n?.localize?.(english, simplified, traditional) ?? english;
  }

  function number(value) {
    return window.UniPathI18n?.number?.(value) ?? String(value);
  }

  // Keep the English counter stable. A whole Chinese sentence is not one word.
  const han = /\p{Script=Han}/u;
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh", { granularity: "word" }) : null;
  function wordCount(text) {
    if (typeof text !== "string") return 0;
    const tokens = text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’][\p{L}\p{N}\p{M}]+)*/gu) || [];
    return tokens.reduce((total, token) => {
      if (!han.test(token)) return total + 1;
      const parts = segmenter ? [...segmenter.segment(token)] : token.match(/\p{Script=Han}|[^\p{Script=Han}]+/gu);
      return total + parts.length;
    }, 0);
  }

  // Only apply limits explicitly stated in the question, never a platform default.
  function limitNote(prompt, text) {
    const question = prompt.replace(/(?<=\d),(?=\d{3}\b)/g, "");
    const range = question.match(/(\d+)\s*(?:[-–—~至到]|to)\s*(\d+)\s*(words?\b|characters?\b|个?词|個?詞|字(?:符|元)?)/i);
    const single = question.match(/(no more than|at most|up to|within|maximum(?: of)?|limit(?: of)?|under|(?<!no )(?:fewer|less) than|at least|minimum(?: of)?|no (?:fewer|less) than|不超过|不超過|最多|最少|至少|不少于|不少於|限)\s*[:：]?\s*(\d+)[\s-]*(words?\b|characters?\b|个?词|個?詞|字(?:符|元)?)/i)
      || question.match(/()(\d+)[\s-]*(words?\b|characters?\b|个?词|個?詞|字(?:符|元)?)\s*(or fewer|or less|max(?:imum)?|limit|以内|以內|以下|以上|minimum)/i);
    const match = range || single;
    if (!match) return null;
    const marker = single?.[1] || single?.[4] || "";
    const isMinimum = /at least|minimum|no (?:fewer|less) than|最少|至少|不少|以上/i.test(marker);
    const exclusive = /^(?:under|fewer than|less than)$/i.test(marker);
    const min = range ? Number(range[1]) : isMinimum ? Number(single[2]) : 0;
    const max = !range && isMinimum ? Infinity : Number(match[2]) - Number(!range && exclusive);
    const characters = /characters?|字/i.test(match[3]);
    const count = characters ? Array.from(text).length : wordCount(text);
    if (min > max || max < 1 || (count <= max && count >= min)) return null;
    const unit = characters ? localize("character", "字符", "字元") : localize("word", "词", "詞");
    const delta = count > max ? count - max : min - count;
    const n = number(delta);
    const size = n + " " + unit + (delta === 1 ? "" : "s");
    const limit = number(count > max ? max : min);
    return count > max ? {
      title: localize("About " + size + " over", "估计超出 " + n + " " + unit, "估計超出 " + n + " " + unit),
      body: localize(
        "To get down to " + limit + ", try cutting an explanation that the example already makes clear. Check the final count in the application form.",
        "要压到 " + limit + " " + unit + " 以内，先找一处例子已经说明白、后面又解释了一遍的地方。最后用申请表的计数器核对。",
        "要縮至 " + limit + " " + unit + " 以內，先找一處例子已經說清楚、後面又解釋了一遍的地方。最後用申請表的計數器核對。"
      )
    } : {
      title: localize("About " + size + " short", "估计还差 " + n + " " + unit, "估計還差 " + n + " " + unit),
      body: localize(
        "The minimum is " + limit + ". What detail did you leave out because it felt obvious to you? Someone meeting you for the first time may need it.",
        "题目要求至少 " + limit + " " + unit + "。有没有哪个细节你觉得理所当然，所以跳过了？第一次认识你的人可能正好需要它。",
        "題目要求至少 " + limit + " " + unit + "。有沒有哪個細節你覺得理所當然，所以略過了？第一次認識你的人可能正好需要它。"
      )
    };
  }

  const collective = /\b(?:we|our team|our group)\b|我们|我們|全组|全組|队里|隊裏/i;
  const individual = /\bI(?:['’]\w+)?\b|我(?![们們])/i;
  const action = /\b(?:i|we)\s+(?:(?:had|then|finally|slowly|carefully|first)\s+){0,2}(?:added|asked|built|checked|chose|collected|compared|created|decided|designed|disconnected|drew|edited|found|held|interviewed|joined|kept|listened|made|measured|moved|opened|organi[sz]ed|poured|practi[cs]ed|pulled|reached|read|recorded|repaired|revised|ran|removed|replaced|sat|sketched|spoke|stood|taught|tested|told|tried|turned|visited|waited|walked|watched|wrote)\b|我[们們]?(?:就|先|又|把|决定|決定|试|試|写|寫|做|选|選|改|问|問|听|聽|看|画|畫|测|測|发现|發現|记|記|加入|负责|負責)/i;
  const reflection = /\b(?:i (?:used to|reali[sz]ed|learned|learnt|noticed|recogni[sz]ed|rethought|began|started|stopped|decided|try to)|now i|made me (?:question|rethink|reali[sz]e|notice|change)|instead of|changed the way|looking back)\b|原来|原來|才明白|意识到|意識到|以前我|從那|从那|现在我|現在我|我(?:开始|開始|不再|学会|學會|懂得|以为|以為)/i;
  const detail = /\d|(?:“[^”]{2,}”|「[^」]{2,}」|"[^"]{2,}")/;
  const generic = /\b(?:ever since i was (?:a child|young|little)|from a young age|lifelong passion|passion for learning|broaden(?:ed)? my horizons|(?:pushed me out of|stepped out of|outside) my comfort zone|make a difference|make the world a better place|never give up|everything happens for a reason|worked (?:very )?hard|learned (?:a lot|the importance of \w+)|in conclusion|last but not least|world-class|prestigious)\b|从小就|從小就|开阔了眼界|開闊了眼界|永不放弃|永不放棄|受益匪浅|受益匪淺|获益良多|獲益良多|走出舒适圈|走出舒適圈|学到了很多|學到了很多|让我成长|讓我成長|改变世界|改變世界|深感荣幸|深感榮幸/i;

  function readLines(text) {
    const paragraphs = text.split(/\r?\n+/).map(p => p.trim()).filter(Boolean);
    return paragraphs.flatMap((paragraph, index) => paragraph
      .split(/(?<=[.!?][”"’]?)\s+(?=[\p{Lu}\p{N}“"'‘\p{Script=Han}])|(?<=[。！？][」”]?)\s*(?![」”])/u)
      .map(line => ({ line: line.trim(), paragraph: index + 1 }))
      .filter(({ line }) => /[\p{L}\p{N}]/u.test(line)));
  }

  function quote(line) {
    const max = han.test(line) ? 40 : 96;
    const chars = Array.from(line);
    const clipped = chars.length > max;
    let sample = chars.slice(0, max).join("");
    if (clipped) {
      const clause = sample.match(/^(.{12,})[,，;；:：]/u);
      if (clause) sample = clause[1];
      else if (!han.test(sample)) sample = sample.replace(/\s+\S*$/, "");
    }
    if (!clipped) sample = sample.replace(/[。.]$/, "");
    const end = clipped ? "…" : "";
    const english = /[“”]/.test(sample) ? "‘" + sample + "’" : "“" + sample + "”";
    const chinese = /[「」]/.test(sample) ? "『" + sample + "』" : "「" + sample + "」";
    return localize(english, chinese, chinese) + end;
  }

  // Match the purpose of a short answer before offering personal-narrative advice.
  function purpose(question) {
    if (/outside (?:of )?(?:education|school|the classroom)|extracurricular|课外|課外|课堂以外|課堂以外/i.test(question)) return "outside";
    if (/qualifications and studies|academic preparation|学业准备|學業準備|学习经历|學習經歷/i.test(question)) return "preparation";
    if (/\b(?:why|attract\w*|draws?)\b.{0,90}\b(?:attend|university|college|campus|at [A-Z])|\bwhy (?:us|here)\b|(?:为什么|為什麼|為何|为何).{0,24}(?:大学|大學|学校|學校|本校|贵校|貴校)/i.test(question)) return "school";
    if (/why.{0,55}(?:study|major|program|course|subject|field|pursue)|why (?:engineering|medicine|business|law|science|arts|design|physics|math|history|economics)\b|academic interest|intellectual curiosity|专业|專業|学科|學科|修读|修讀|学术兴趣|學術興趣/i.test(question)) return "subject";
    if (/^[Ww]hy [A-Z][\w.-]*\s*\?/.test(question) && !/engineering|medicine|business|law|science|arts|design|physics|math|history|economics/i.test(question)) return "school";
    if (/community|belonging|社群|社區|社区|归属|歸屬/i.test(question)) return "community";
    return "personal";
  }

  function topicNote(kind, q) {
    switch (kind) {
      case "school":
        return {
          summary: localize("Try covering up the university’s name.", "先把校名遮住，再读一遍。", "先遮住校名，再讀一次。"),
          title: localize("Why here?", "为什么是这所学校", "為甚麼是這所大學"),
          body: localize(
            "Would " + q + " still work at five other schools? If so, look for one place on this campus where you could pursue something you have already started.",
            q + "换成另外五所学校也说得通吗？如果可以，想想你现在做的哪件事，到了这所学校能接着做下去。",
            q + "換成另外五所大學也說得通嗎？如果可以，想想你現在做的哪件事，到了這所大學可以繼續做下去。"
          ),
          nextStep: localize(
            "Check one course or project on the university website. What would you actually do in it, and why do you care?",
            "去官网核实一门课或一个项目。真参加了，你最想动手做什么？为什么？",
            "到大學網站核實一門課或一個項目。真的參加了，你最想動手做甚麼？為甚麼？"
          )
        };
      case "subject":
        return {
          summary: localize("Which part of the subject keeps pulling you back?", "这个专业里，哪个问题让你一直惦记着？", "這個學科裏，哪個問題讓你一直惦記着？"),
          title: localize("Follow the curiosity", "顺着好奇心往下写", "順着好奇心往下寫"),
          body: localize(
            "After " + q + " I’m curious what you went looking for on your own. A question you still can’t answer can tell me a lot about the way you study.",
            "读到" + q + "，我想知道你后来自己又去查了什么。哪怕现在还没弄明白，追着这个问题查下去的过程也值得写。",
            "讀到" + q + "，我想知道你後來自己又去查了甚麼。即使現在還沒弄明白，追着這個問題查下去的過程也值得寫。"
          ),
          nextStep: localize(
            "Name the question you’d take into your first class and the experience that made you ask it.",
            "写下你最想带进大学第一堂课的问题，以及它是怎么冒出来的。",
            "寫下你最想帶進大學第一堂課的問題，還有它是怎樣冒出來的。"
          )
        };
      case "preparation":
        return {
          summary: localize("Let’s see how you work when a task gets tricky.", "这题可以从一次卡住你的作业写起。", "這道題可以由一份難倒你的功課寫起。"),
          title: localize("Take one assignment", "挑一份具体的作业", "挑一份具體的功課"),
          body: localize(
            "Reading " + q + ", I’d like to see one choice you made on a real assignment. What method did you try, and how did you check whether it worked?",
            "读到" + q + "，我想看你在一次作业里具体怎么做选择。你试了什么方法，又怎么判断它有没有用？",
            "讀到" + q + "，我想看你在一次功課裏怎樣作選擇。你試了甚麼方法，又怎樣判斷它有沒有效？"
          ),
          nextStep: localize(
            "Where would you use that same skill in the course you’re applying for?",
            "申请的课程里，哪个环节还能用上这项本领？",
            "申請的課程裏，哪個環節還用得上這項本領？"
          )
        };
      case "outside":
        return {
          summary: localize("One responsibility could carry this answer.", "这题挑一件你亲自负责的事，就够往下写了。", "這題挑一件你親自負責的事，就夠寫下去了。"),
          title: localize("A day in the role", "挑一个普通的日子", "挑一個平常的日子"),
          body: localize(
            "Take " + q + " and picture a particular day outside class. What did someone count on you to do? If you worked alone, what did you have to figure out yourself?",
            "从" + q + "想到课外的某一天。那天别人指望你把哪件事做好？如果是独自做的，你得自己想办法解决什么？",
            "由" + q + "想到課外的某一天。當天別人指望你把哪件事做好？如果是獨自做的，你得自己想辦法解決甚麼？"
          ),
          nextStep: localize(
            "Link that responsibility to one thing you’ll need to do in your chosen course.",
            "把这份责任和你将来上这门课时要做的一件事连起来。",
            "把這份責任和你將來上這門課時要做的一件事連起來。"
          )
        };
      case "community":
        return {
          summary: localize("Who else belongs in this scene?", "这段经历里，还有谁值得写进去？", "這段經歷裏，還有誰值得寫進去？"),
          title: localize("The exchange", "你们的互动", "你們之間的交流"),
          body: localize(
            "At " + q + " I’d pause on one exchange within the group. Did someone’s response surprise you, or change the way you joined in?",
            "写到" + q + "时，可以停一停。有没有谁的反应出乎你的意料，甚至改变了你参与这件事的方式？",
            "寫到" + q + "時，可以停一停。有沒有誰的反應出乎你意料，甚至改變了你參與這件事的方式？"
          ),
          nextStep: localize(
            "Write down one thing someone did and how you responded. Leave names out if you prefer.",
            "写对方做的一件事，再写你怎么回应。可以不出现名字。",
            "寫對方做的一件事，再寫你怎樣回應。可以省去名字。"
          )
        };
      default: return null;
    }
  }

  function storyNote(lines, anchor, phrase) {
    const first = lines[0];
    const last = lines.at(-1);
    const q = quote(anchor.line);
    const group = lines.find(({ line }) => collective.test(line));
    const personal = lines.some(({ line }) => individual.test(line) && action.test(line));
    const before = lines.findLast(({ line }) => /i used to|i (?:had )?(?:thought|assumed|believed)|我(?:曾|原本|以为|以為|以前)|以前我/i.test(line));
    const after = lines.findLast(({ line }) => /now i|these days|ever since then|since then|现在我|現在我|如今我|从那以后|從那以後/i.test(line));
    if (group && !personal && !individual.test(group.line)) {
      return {
        summary: localize("I can see the team. I’m looking for your part in it.", "我看到了团队，接下来想看看你在里面做了什么。", "我看到了團隊，接下來想看看你在裏面做了甚麼。"),
        title: localize("Your part in the group", "把镜头移到你身上", "把鏡頭移到你身上"),
        body: localize(
          "In " + quote(group.line) + ", which small decision was yours? It might be something only a teammate would remember.",
          "在" + quote(group.line) + "这件事里，哪个小决定是你做的？哪怕只有一个队友还记得，也值得写。",
          "在" + quote(group.line) + "這件事裏，哪個小決定是你作的？哪怕只有一個隊友還記得，也值得寫。"
        ),
        nextStep: localize(
          "Keep the team’s credit. Follow that line with what you personally said or did and how a teammate responded.",
          "保留大家一起完成的部分。接一句你当时说了什么、做了什么，队友又怎么回应。",
          "保留大家一起完成的部分。接一句你當時說了甚麼、做了甚麼，隊友又怎樣回應。"
        )
      };
    }
    if (phrase) {
      const quotedPhrase = quote(phrase);
      const example = lines.find(({ line }) => !generic.test(line) && (action.test(line) || detail.test(line)));
      return {
        summary: localize(
          "I’d pause at " + quotedPhrase + ". Which memory made you write that?",
          "我会在" + quotedPhrase + "这里停一下。写下这几个字时，你脑子里闪过哪一幕？",
          "我會在" + quotedPhrase + "這裏停一下。寫下這幾個字時，你腦海裏閃過哪一幕？"
        ),
        title: localize("Put it to the test", "试着遮住这几个字", "試着遮住這幾個字"),
        body: example ? localize(
          "Try reading " + quote(example.line) + " without that phrase. Does this moment already get the idea across? If so, trust the scene.",
          "再读一遍" + quote(example.line) + "。光看这一幕，读者能明白你想说的意思吗？能的话，就让这一幕自己说话。",
          "再讀一次" + quote(example.line) + "。單看這一幕，讀者能明白你想說的意思嗎？可以的話，就讓這一幕自己說話。"
        ) : localize(
          "A classmate could use those exact words, too. Which detail of your day would they never guess?",
          "换成同学也能这么写。可那天发生的哪件小事，是同学怎么都猜不到的？",
          "換成同學也能這樣寫。可是當天發生的哪件小事，是同學怎樣也猜不到的？"
        ),
        nextStep: localize(
          "Try one version without the phrase. Read it aloud and keep the version that sounds more like you.",
          "试写一个不用这几个字的版本。两个版本都念一遍，留下更像你说话的那个。",
          "試寫一個不用這幾個字的版本。兩個版本都唸一次，留下較像你說話的那個。"
        )
      };
    }
    if (before && after && lines.indexOf(before) < lines.indexOf(after)) {
      const hinge = lines.slice(0, lines.indexOf(after)).find(({ line }) => /[“「"][^”」"]+[”」"]/.test(line) && !reflection.test(line));
      return {
        summary: localize("Read these two lines side by side.", "这两句值得放在一起读。", "這兩句值得放在一起讀。"),
        title: localize("What changed your mind?", "哪一刻让你改了主意", "哪一刻讓你改了主意"),
        body: localize(
          "You go from " + quote(before.line) + " to " + quote(after.line) + ". Which moment in the story makes the second line feel earned?",
          "从" + quote(before.line) + "到" + quote(after.line) + "，中间哪一幕最能让人相信你真的变了？",
          "由" + quote(before.line) + "到" + quote(after.line) + "，中間哪一幕最能讓人相信你真的變了？"
        ),
        nextStep: hinge && hinge !== before ? localize(
          "Try ending on " + quote(hinge.line) + ". Read both endings aloud. Which one stays with you?",
          "试试在" + quote(hinge.line) + "这句收尾。和原来的结尾都读一遍，哪一个让你更有印象？",
          "試試在" + quote(hinge.line) + "這句收尾。和原來的結尾都讀一次，哪一個讓你更有印象？"
        ) : localize(
          "Cover the last line and ask a friend what they think changed. Their answer will show you how much the scene already says.",
          "盖住最后一句，请朋友说说你哪里变了。听听光靠前面的故事，他们能读出多少。",
          "遮住最後一句，請朋友說說你哪裏變了。聽聽單靠前面的故事，他們能讀出多少。"
        )
      };
    }

    const interest = first.line.match(/^(?:I (?:love|enjoy|am fascinated by|am passionate about|want to study)|I'm (?:interested in|passionate about))\s+([^.,!?]{2,48})[.!]?$/i)
      || first.line.match(/^我(?:一直|很|特别|特別|非常)?(?:喜欢|喜歡|热爱|熱愛|想学|想學)([^。！？、，]{1,20})[。！]?$/);
    if (interest && lines.length <= 3 && !personal) {
      const subject = quote(interest[1]);
      return {
        summary: localize(
          "What does " + subject + " look like on a free afternoon?",
          "如果今天下午完全由你安排，你会花多少时间在" + subject + "上？",
          "如果今天下午完全由你安排，你會花多少時間在" + subject + "上？"
        ),
        title: localize("The last time you lost track of time", "上次忘了看时间是什么时候", "上次忘了看時間是甚麼時候"),
        body: localize(
          "Think of the last time you could have stopped but kept going. What made you want another five minutes?",
          "想想上一次明明可以收手了，你却还想再花五分钟的情景。当时究竟是什么吸引了你？",
          "想想上一次明明可以停下來，你卻還想再花五分鐘的情景。當時究竟是甚麼吸引了你？"
        ),
        nextStep: localize(
          "Try opening with what you actually did in those extra minutes, if a real example comes to mind.",
          "如果想起一件真事，就从那几分钟里你具体做了什么写起。",
          "如果想起一件真事，就由那幾分鐘裏你具體做了甚麼寫起。"
        )
      };
    }
    if (lines.length < 3 && !action.test(anchor.line)) {
      return {
        summary: localize("There’s room to stay with this moment.", "这一段可以慢慢写。", "這一段可以慢慢寫。"),
        title: localize("A place to start", "从这里往回想", "由這裏想起"),
        body: localize(
          "When you say " + q + ", what’s the first real moment you picture? Start with the part you remember most clearly, even if it feels ordinary.",
          "说到" + q + "，你第一个想起来的真实场景是什么？就从你记得最清楚的地方写起，日常小事也行。",
          "說到" + q + "，你第一個想起來的真實場景是甚麼？就由你記得最清楚的地方寫起，日常小事也可以。"
        ),
        nextStep: localize(
          "Jot down where you were and the very next thing you did. Leave the lesson for later.",
          "先写下你当时在哪儿，紧接着做了什么。感想可以留到后面。",
          "先寫下你當時在哪裏，接着做了甚麼。感想可以留到後面。"
        )
      };
    }
    const ending = lines.slice(-2).findLast(item => item !== anchor && reflection.test(item.line));
    if (ending && lines.indexOf(ending) > lines.indexOf(anchor)) {
      return {
        summary: localize("Try a quick test of the ending.", "我想和你试读一下结尾。", "我想和你試讀一下結尾。"),
        title: localize("The scene and the takeaway", "把这一幕和感想连起来", "把這一幕和感想連起來"),
        body: localize(
          "Read " + q + " followed by " + quote(ending.line) + ". What did you notice in the first moment that led you to the second thought?",
          "读完" + q + "，接着读" + quote(ending.line) + "。那一刻你留意到了什么，后来才有了这个想法？",
          "讀完" + q + "，接着讀" + quote(ending.line) + "。那一刻你留意到了甚麼，後來才有了這個想法？"
        ),
        nextStep: localize(
          "Try telling a friend how you got from one line to the other. Keep the part that feels clearest when you say it out loud.",
          "像和朋友聊天一样说说这两句之间的事。哪一句你说得最顺，就留下哪一句。",
          "像和朋友聊天一樣說說這兩句之間的事。哪一句你說得最順，就留下哪一句。"
        )
      };
    }
    if (action.test(anchor.line)) {
      return {
        summary: localize("I’d slow down at one choice you made.", "有个地方，我想听你多讲两句。", "有個地方，我想聽你多講兩句。"),
        title: localize("The second before the action", "把时间往前拨一秒", "把時間往前撥一秒"),
        body: localize(
          "Just before " + q + ", what else could you have done? I’d like to hear what tipped the balance.",
          "就在" + q + "之前，你还有什么别的选择？你最后为什么选了这条路，恰好能让人看见你是怎么想的。",
          "就在" + q + "之前，你還有甚麼別的選擇？你最後為何選了這條路，正好能讓人看見你是怎樣想的。"
        ),
        nextStep: localize(
          "Write the thought that crossed your mind at the time, in the words you would have used then.",
          "用你当时会说的话，把做决定那一刻的念头写下来。",
          "用你當時會說的話，把作決定那一刻的念頭寫下來。"
        )
      };
    }
    return {
      summary: localize("What would you want a reader to remember about you?", "读完这一篇，你想让别人记住怎样的你？", "讀完這一篇，你想讓別人記住怎樣的你？"),
      title: localize("Your first and last lines", "只看开头和结尾", "只看開頭和結尾"),
      body: localize(
        "You open with " + quote(first.line) + " and leave me with " + quote(last.line) + ". What do I know about you by then that I couldn’t guess at the start?",
        "开头是" + quote(first.line) + "，结尾是" + quote(last.line) + "。读到最后，我对你多了哪一点认识，是看开头时猜不到的？",
        "開頭是" + quote(first.line) + "，結尾是" + quote(last.line) + "。讀到最後，我對你多了哪一點認識，是看開頭時猜不到的？"
      ),
      nextStep: localize(
        "Find the line in the middle that reveals that side of you. Try reading the story starting there.",
        "在中间挑一句最能让人看到你这一面的句子。试着从那里开始读。",
        "在中間挑一句最能讓人看到你這一面的句子。試着由那裏開始讀。"
      )
    };
  }

  function editingNote(lines) {
    const seen = new Set();
    for (const item of lines) {
      const key = item.line.toLowerCase().replace(/\s+/g, " ");
      if (key.length >= 8 && seen.has(key)) {
        const q = quote(item.line);
        return {
          title: localize("An echo", "这里出现了两次", "這裏出現了兩次"),
          body: localize(
            q + " occurs twice. Does it mean something different the second time? If it’s a refrain, keep it. Otherwise, try it once.",
            q + "出现了两次。再读到它时，意思变了吗？如果你想前后呼应就留下，否则试试只留一次。",
            q + "出現了兩次。再讀到它時，意思變了嗎？如果你想前後呼應就留下，否則試試只留一次。"
          )
        };
      }
      seen.add(key);
    }
    const long = lines.find(({ line }) => han.test(line) ? Array.from(line).length > 75 : wordCount(line) > 38);
    if (long) {
      const q = quote(long.line);
      return {
        title: localize("Read this line aloud", "这一句，念出来试试", "這一句，唸出來試試"),
        body: localize(
          "Try the sentence starting " + q + " in paragraph " + number(long.paragraph) + ". Where do you take a breath? Try a full stop there and see if the rhythm improves.",
          "第 " + number(long.paragraph) + " 段里，念念以" + q + "开头的长句。你在哪儿换气？试着在那里断句，听听顺不顺。",
          "第 " + number(long.paragraph) + " 段裏，唸唸以" + q + "開頭的長句。你在哪裏換氣？試着在那裏斷句，聽聽是否順口。"
        )
      };
    }
    if (lines.at(-1).paragraph === 1 && lines.length >= 6) {
      const turn = lines.slice(1).find(({ line }) => reflection.test(line) || /^(?:but |yet |then |later |however|后来|後來|但是|直到)/i.test(line));
      if (turn) {
        const q = quote(turn.line);
        return {
          title: localize("A place to pause", "在这里停一停", "在這裏停一停"),
          body: localize(
            "Try a paragraph break before " + q + " and see if the turn is easier to hear.",
            "试试在" + q + "前另起一段，读读看转折是不是更清楚了。",
            "試試在" + q + "前另起一段，讀讀看轉折是否更清楚了。"
          )
        };
      }
    }
    return null;
  }

  function review(content, prompt = "") {
    const text = typeof content === "string" ? content.trim() : "";
    const question = typeof prompt === "string" ? prompt.trim() : "";
    const lines = readLines(text);
    if (!lines.length) {
      return {
        summary: localize("What’s one detail you can still picture?", "现在想起来，你还记得哪个细节？", "現在想起來，你還記得哪個細節？"),
        points: [{
          title: localize("Start small", "从小事写起", "由小事寫起"),
          body: localize(
            "Think of a time you changed your mind. Where were you, and what made you pause?",
            "想想上一次你改变主意的时候。你在哪儿？是什么让你犹豫了一下？",
            "想想上一次你改變主意的時候。你在哪裏？是甚麼讓你猶豫了一下？"
          )
        }],
        nextStep: localize("Write down what happened in your own words.", "用自己的话写下当时发生的事。", "用自己的話寫下當時發生的事。")
      };
    }

    const actions = lines.filter(({ line }) => action.test(line));
    const personal = actions.filter(({ line }) => individual.test(line));
    const anchor = personal.find(({ line }) => detail.test(line))
      || personal.find(({ line }) => !reflection.test(line))
      || personal[0] || actions[0]
      || lines.find(({ line }) => detail.test(line)) || lines[0];
    const note = topicNote(purpose(question), quote(anchor.line)) || storyNote(lines, anchor, text.match(generic)?.[0]);
    const { summary, title, body, nextStep } = note;
    const edit = limitNote(question, text) || editingNote(lines);
    const points = [{ title, body }];
    if (edit) points.push(edit);
    return { summary, points, nextStep };
  }

  window.EssayCoach = { review, wordCount, sampleDraft, samplePrompt };
})();
