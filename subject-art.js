// A subject's stable ID determines its illustration in every language and view.
(() => {
  "use strict";
  const {draw,bySubject}=window.UniPathIcons;
  const colors={
    "computer-science":["#e2eeea","#14645b","#f4b24e"],
    engineering:["#f7ebd9","#93552e","#46998f"],
    "life-sciences":["#e6f0dc","#306a43","#e3a139"],
    mathematics:["#e7eaf8","#535b9b","#e8a850"],
    "arts-design":["#f8e9dd","#9b4e37","#26796d"],
    physical:["#e3eef8","#28577b","#eeae53"],
    health:["#f7e7e7","#963e50","#56988f"],
    business:["#e2edfa","#325588","#e8a850"],
    "social-sciences":["#f6ecd6","#85631b","#45998d"],
    humanities:["#f1e7f4","#795381","#e59d51"],
  };
  // On the overview the illustration shows the activity the student will try.
  const projectArt={
    "computer-science":`<g stroke-linejoin="round" stroke-linecap="round">
      <path d="M72 30l65-19 70 17 70-17v81l-70 18-70-16-65 16z" fill="#f9fcf4" stroke="#8eb5aa" stroke-width="1.8"/>
      <path d="M137 11v83l70 16V28z" fill="#cfe4dc"/>
      <g fill="#a5cfc1"><path d="M79 40l24-7v14l-24 8zm44 29l11-3v21l-11 3zm22-47 32 8v16l-32-7zm44 53 11 2v22l-11-3zm40-37 40-11v16l-40 11zm-10 48 19-6v14l-19 5z"/></g>
      <path d="M105 77l40-11 44 8 47-13" stroke="#ac8971" stroke-width="3" fill="none" stroke-dasharray="4 5"/>
      <path d="M105 77l26-7 1-20 32-8 40 10 1 17 32-8" fill="none" stroke="#11665c" stroke-width="5"/>
      <g fill="#fffaf0" stroke="#155a50" stroke-width="3"><circle cx="105" cy="77" r="6"/><circle cx="164" cy="42" r="4.5"/></g>
      <g transform="translate(163 73) rotate(10)"><path d="M-10 1l-2 10m22-10 2 10" stroke="#763e35" stroke-width="3"/><rect x="-17" y="-6" width="34" height="10" rx="2" fill="#e67450"/><path d="M-13 3l6-8M-3 3l6-8M7 3l6-8" stroke="#fff6da" stroke-width="3"/></g>
      <path d="M237 61Q219 43 219 33a18 18 0 1136 0q0 10-18 28" fill="#ffbc52" stroke="#173a3b" stroke-width="3"/>
      <circle cx="237" cy="33" r="7" fill="#fffdf5" stroke="#173a3b" stroke-width="2.5"/>
    </g>`,
    architecture:`<g stroke-linejoin="round" stroke-linecap="round">
      <path d="M85 104h189" stroke="#45665c" stroke-width="3"/>
      <path d="M98 103V19h164v84" fill="#fff9ec" stroke="#897858" stroke-width="2"/>
      <rect x="181" y="26" width="72" height="47" rx="1" fill="#c8e3dd"/>
      <path d="M181 69q16-28 33-8t39-9v21h-72" fill="#89b9a1"/>
      <circle cx="233" cy="40" r="9" fill="#f5b144"/>
      <path d="M181 26h72v47h-72zM217 26v47m-36-23h72" stroke="#366458" stroke-width="2.5" fill="none"/>
      <rect x="106" y="26" width="61" height="71" rx="2" fill="#b97b4c"/>
      <g fill="#f7e4bd">${[30,52,74].map(y=>`<path d="M110 ${y}h53v18h-53z"/>`).join("")}</g>
      ${[31,53,75].map((y,j)=>[0,1,2,3,4,5,6,7].map((n)=>`<rect x="${112+n*6.2}" y="${y+(j+n)%4}" width="4.6" height="${17-(j+n)%4}" fill="${["#246558","#4d9990","#df8054","#d89a3a","#766552"][(n+j)%5]}" rx="1"/>`).join("")).join("")}
      <path d="M168 84h88m-78 1v18m67-18v18" stroke="#284f48" stroke-width="4"/>
      <path d="M197 78q7-1 12 3 5-4 13-3v5h-25" fill="#fff" stroke="#966b41" stroke-width="1.5"/>
      <path d="M234 82l9-14-12-8" fill="none" stroke="#1d5c53" stroke-width="3"/>
      <path d="M233 61l-13 6q-1-10 8-11z" fill="#ce8341"/>
      <path d="M190 103v-9h18v9m-18-10v-8" stroke="#935334" stroke-width="3" fill="none"/><rect x="184" y="79" width="27" height="12" rx="3" fill="#de8354"/>
    </g>`,
    "marine-biology":`<g stroke-linecap="round" stroke-linejoin="round">
      <path d="M75 28q14-9 28-2t27 0 27 0 27 0 27 0 27 0 27 0l18-2v76H75z" fill="#83d1d1"/>
      <path d="M75 54q43-8 95 1t113-4v49H75z" fill="#3595a0"/>
      <path d="M75 77q52 5 103-2t105 5v20H75z" fill="#215573"/>
      <path d="M89 29v66m0-57h9m-9 12h5m-5 13h9m-9 12h5m-5 13h9" stroke="#e4f7f5" stroke-width="2"/>
      <g transform="translate(160 40)"><path d="M-24 0q23-20 47 0-24 19-47 0l-12 9V-9z" fill="#ffc156" stroke="#1c545a" stroke-width="2"/>
      <path d="M-14-7q-6 7 0 14M1-8q-5 8 0 16" fill="none" stroke="#fff8e4" stroke-width="4"/><circle cx="13" cy="-2" r="2"/></g>
      <g transform="translate(225 69)"><path d="M-13 1q1-19 14-19 14 0 16 19Q8-2 1 2q-8-4-14-1" fill="#ffe3bf" stroke="#996948" stroke-width="1.5"/>
      <path d="M-9 4q4 4 0 9t0 8m7-17q-5 5 0 10M5 4q-4 5 0 12t0 8m7-20q5 6 0 12" fill="none" stroke="#ffbf98" stroke-width="2.2"/></g>
      <path d="M142 82l5 4 9-2-5 6 3 8-9-4-9 4 3-8-6-6 8 2z" fill="#fb946d"/>
      <g fill="none" stroke="#fff" stroke-width="1.6"><circle cx="190" cy="41" r="2.5"/><circle cx="194" cy="32" r="3.5"/><circle cx="244" cy="58" r="3"/></g>
      <path d="M263 99q-23-18-15-23l13 14q-10-22 1-30l4 28q2-20 11-22l-8 33" fill="#4cb194"/>
      <path d="M95 14q10-5 21 0t21 0m73 1q10-4 22 0t19 0" fill="none" stroke="#429096" stroke-width="2"/>
    </g>`,
  };
  // Same subject glyph across pages and locales. The line work hints at the
  // field (traces, structural spans, living systems, waves, charts, text).
  const motifs={
    "computer-science":'<path d="M0 38h56l17 17h46M0 70h39l14-14h9m-32 64V93l14-14h46l14-14h12M360 89h-37l-15-15h-58M360 45h-52l-17 17h-48M307 0v23l-13 13h-24l-12 12h-16"/><circle cx="62" cy="56" r="3"/><circle cx="90" cy="79" r="3"/><circle cx="270" cy="36" r="3"/>',
    engineering:'<path d="M0 78h126m107 0h127M0 85h118m125 0h117M0 62l16 16 24-41 24 41 24-41 24 41m136 0 24-41 24 41 24-41 24 41 16-16M40 115V37h48v78m184 0V37h48v78M30 115h68m164 0h68"/>',
    "life-sciences":'<path d="M5 12c47 6 32 86 107 93M9 104C65 96 48 14 107 12M20 19h69M32 32h46M43 46h25M40 74h33M29 90h60M258 115Q262 48 349 17q4 81-73 69m-24 25 78-72m-55 54 9-42m15 18 30-6"/>',
    mathematics:'<path d="M0 60h122m116 0h122M55 12v95m244-95v95M0 107Q58-52 116 107m127-91q54 175 117 0M39 38h32M39 82h32m210 0h32m-32-44h32"/>',
    physical:'<ellipse cx="50" cy="65" rx="72" ry="25" transform="rotate(-35 50 65)"/><ellipse cx="50" cy="65" rx="72" ry="25" transform="rotate(35 50 65)"/><circle cx="50" cy="65" r="6"/><path d="M240 60q16-64 32 0t32 0 32 0 32 0m-128 0q16 64 32 0t32 0 32 0 32 0"/>',
    health:'<path d="M0 60h33l9-17 13 45 14-65 10 37h38m126 0h30l9-20 11 45 14-59 10 34h43"/>',
    "arts-design":'<circle cx="40" cy="46" r="32"/><rect x="40" y="48" width="49" height="49" rx="2"/><path d="M244 99l32-71 42 71zM254 76h106M301 0v120"/><circle cx="317" cy="52" r="26"/>',
    business:'<path d="M8 90l39-32 22 9 36-37m-18 0h18v17M0 102h111m133-18 34-25 26 9 55-51m-101 89V90m18 16V73m18 33V79m18 27V71m18 35V53m18 53V34"/>',
    "social-sciences":'<path d="M0 23l38 31 29-23 38 37-21 25-46-39-33 46m246-60 29 34 29-51 51 38-19 32-61-19-21 46"/><circle cx="38" cy="54" r="8"/><circle cx="67" cy="31" r="6"/><circle cx="84" cy="93" r="9"/><circle cx="280" cy="74" r="8"/><circle cx="309" cy="23" r="6"/><circle cx="341" cy="93" r="7"/>',
    humanities:'<path d="M0 39h94M0 51h71M0 63h92M0 75h57M0 87h81m180-48h99m-78 12h78m-90 12h90m-65 12h65m-85 12h85M15 25h8m298 72h15"/>'
  };
  window.UniPathSubjectArt=function(s,{project=false}={}) {
    const palette=colors[s.area]||colors.humanities;
    const glyph=bySubject[s.id];
    if(!glyph)return "";
    const [bg,ink,accent]=s.id==="marine-biology"?["#e4f2f4",palette[1],palette[2]]:palette;
    const subjectMark=`<g class="field-mark" color="var(--field-ink)">
      <g stroke="currentColor" fill="none" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round" opacity=".21">${motifs[s.area]||motifs.humanities}</g>
      <circle cx="180" cy="60" r="48" fill="var(--field-halo)" opacity=".7"/>
      <circle cx="180" cy="60" r="53" stroke="currentColor" fill="none" opacity=".35" stroke-dasharray="2 6"/>
      <circle cx="207" cy="40" r="14" fill="var(--field-accent)" opacity=".89"/>
      <g transform="translate(148 28)">${draw(glyph,64)}</g></g>`;
    const scene=project&&projectArt[s.id];
    return `<svg viewBox="0 0 360 120" class="up-illustration ${scene?"field-scene":"field-symbol"}" aria-hidden="true" focusable="false" data-area="${s.area}" data-subject="${s.id}" data-symbol="${glyph}" style="--field-day:${bg};--ink-day:${ink};--accent-day:${accent}">${scene||subjectMark}</svg>`;
  };
})();
