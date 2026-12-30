/* 은하수가 알려드리는 몽골어와 몽골예의 — 확정일정표 PC(한 장)·휴대폰(구역)이 함께 쓴다.
   문구는 여기 한 곳에서 고친다. 한글 발음은 몽골어 소리를 가깝게 옮긴 것이고, 그림은 이 문서를 위해 직접 그린 SVG다. */
(function () {
  const WORDS = [
    ["안녕하세요", "샌 배노?", "Сайн байна уу?"],
    ["감사합니다", "바야를라", "Баярлалаа"],
    ["죄송합니다 · 실례합니다", "오칠라래", "Уучлаарай"],
    ["네", "티임", "Тийм"],
    ["아니요", "우구이", "Үгүй"],
    ["괜찮아요", "주게르", "Зүгээр"],
    ["맛있어요", "암트태", "Амттай"],
    ["이거 얼마예요?", "엔 헤드 웨?", "Энэ хэд вэ?"],
    ["물", "오스", "Ус"],
    ["화장실이 어디예요?", "비에 자사흐 가자르 한 밴?", "Бие засах газар хаана байна?"],
    ["도와주세요", "토슬라래", "Туслаарай"],
    ["안녕히 계세요", "바야르태", "Баяртай"],
  ];
  const N = "#0A1F2E", M = "#27AB8F", D = "#1C8571", L = "#D1F6EA", SKIN = "#FCE6D3", STAR = "#FFE29A", LINE = "#C9D3D0";
  const P = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  /* 얼굴: 눈 둘 · 볼 · 웃는 입 */
  const face = (x, y, k = 1, c = N) => `<g transform="translate(${x} ${y}) scale(${k})"><circle cx="-5" cy="0" r="1.5" fill="${c}"/><circle cx="5" cy="0" r="1.5" fill="${c}"/><ellipse cx="-8.6" cy="3.6" rx="2.3" ry="1.5" fill="#F7B8A4" opacity=".75"/><ellipse cx="8.6" cy="3.6" rx="2.3" ry="1.5" fill="#F7B8A4" opacity=".75"/><path d="M-2.4 3 Q0 5.6 2.4 3" ${P} stroke="${c}" stroke-width="1.4"/></g>`;
  /* 몽골 모자 */
  const hat = (x, y, k = 1, c = M) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-10 0 Q-8 -9 0 -14 Q8 -9 10 0Z" fill="${c}"/><circle cx="0" cy="-15" r="2.4" fill="${STAR}"/><rect x="-13" y="-3" width="26" height="6.5" rx="3.2" fill="#fff" stroke="${N}" stroke-opacity=".14"/></g>`;
  const sheep = (x, y, k = 1, withHat) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 13 v9 M-3 14 v9 M6 14 v9 M12 13 v9" ${P} stroke="${N}" stroke-width="3.4"/><g fill="#fff" stroke="${LINE}" stroke-width="1.3"><path d="M-15 10 a8 8 0 0 1 -1 -14 a9 9 0 0 1 12 -9 a10 10 0 0 1 16 1 a9 9 0 0 1 7 14 a8 8 0 0 1 -8 11 a9 9 0 0 1 -13 2 a9 9 0 0 1 -13 -5Z"/></g><ellipse cx="-24" cy="-3" rx="4.5" ry="2.3" fill="${SKIN}" transform="rotate(-20 -24 -3)"/><ellipse cx="-3" cy="-3" rx="4.5" ry="2.3" fill="${SKIN}" transform="rotate(20 -3 -3)"/><ellipse cx="-13.5" cy="0" rx="10.5" ry="10" fill="${SKIN}"/>${withHat ? hat(-13.5, -8, .72) : `<circle cx="-17.5" cy="-9" r="4" fill="#fff"/><circle cx="-12" cy="-10.5" r="4.6" fill="#fff"/><circle cx="-7.5" cy="-8.4" r="3.6" fill="#fff"/>`}${face(-13.5, 1, .8)}</g>`;
  /* 델을 입은 아이 — arms: 앞에 그릴 팔 */
  const kid = (x, y, k, c, arms = "") => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6 34 v5 M6 34 v5" ${P} stroke="${N}" stroke-width="5"/><path d="M-9 9 Q0 5 9 9 L14 34 Q0 38 -14 34Z" fill="${c}"/><path d="M-11.4 21.5 Q0 24.5 11.4 21.5" ${P} stroke="${STAR}" stroke-width="3.4"/><path d="M0 8 Q7 11 7.5 20" ${P} stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/><circle cx="0" cy="-3" r="12.5" fill="${SKIN}"/>${hat(0, -9, 1, c)}${face(0, -.5, 1)}${arms}</g>`;
  const ger = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6 -39 h12 v-4 h-12Z" fill="${D}"/><path d="M-44 -14 Q-20 -36 0 -40 Q20 -36 44 -14Z" fill="#fff"/><path d="M-41 -14 H41 V14 Q0 19 -41 14Z" fill="#F1F3F2"/><path d="M-44 -14 H44" stroke="${M}" stroke-width="4" stroke-linecap="round"/><path d="M-41 3 Q0 8 41 3" ${P} stroke="${LINE}" stroke-width="1.6"/><rect x="-9" y="-10" width="18" height="26" rx="2" fill="${M}"/><path d="M0 -10 v26" stroke="#fff" stroke-opacity=".55"/><circle cx="3.4" cy="4" r="1.3" fill="${STAR}"/></g>`;
  const no = (x, y) => `<g transform="translate(${x} ${y})"><circle r="9" fill="${N}"/><path d="M-3.4 -3.4 L3.4 3.4 M3.4 -3.4 L-3.4 3.4" ${P} stroke="#fff" stroke-width="2.4"/></g>`;
  const scene = inner => `<svg viewBox="0 4 200 96" width="100%" style="display:block" aria-hidden="true"><path d="M0 88 Q50 80 100 86 T200 84 V104 H0Z" fill="${L}"/>${inner}</svg>`;
  const spark = (x, y) => `<path d="M${x} ${y - 6} v-5 M${x - 7} ${y - 3} l-4 -4 M${x + 7} ${y - 3} l4 -4" ${P} stroke="${M}" stroke-width="2.4"/>`;

  const RULES = [
    ["문턱은 밟지 않고 넘어요", "게르에 들어갈 때 문턱을 밟거나 그 위에 서지 않아요.",
      scene(`<rect x="118" y="16" width="46" height="72" rx="4" fill="${M}"/><rect x="124" y="22" width="34" height="62" fill="${N}"/><rect x="112" y="80" width="58" height="10" rx="3" fill="${STAR}"/><path d="M84 40 Q104 12 134 32" ${P} stroke="${M}" stroke-width="2.6" stroke-dasharray="1 7"/><g transform="translate(150 0) scale(-1 1)">${sheep(78, 58, 1.25, true)}</g>`)],
    ["오른손으로 받아요", "왼손으로 오른쪽 팔꿈치를 받치거나, 두 손으로 받아요.",
      scene(`${kid(80, 40, 1.22, M, `<path d="M8 15 Q18 23 32 15" ${P} stroke="${D}" stroke-width="6.5"/><path d="M-8 15 Q2 31 17 23" ${P} stroke="${D}" stroke-width="6.5"/><circle cx="18.5" cy="22.4" r="3.4" fill="${SKIN}"/><circle cx="34" cy="14" r="3.6" fill="${SKIN}"/>`)}<path d="M114 48 h26 q-1 13 -13 13 t-13 -13Z" fill="#fff" stroke="${N}" stroke-width="1.8"/><path d="M116 53 h22" stroke="${M}" stroke-width="2.4"/><path d="M122 41 q-3 -4 0 -8 t0 -8 M132 41 q-3 -4 0 -8 t0 -8" ${P} stroke="${LINE}" stroke-width="2"/>`)],
    ["한 입은 맛봐요", "내어 준 차와 음식은 조금이라도 맛보는 것이 예의예요.",
      scene(`<rect x="38" y="70" width="124" height="8" rx="4" fill="${M}"/><path d="M52 78 v14 M148 78 v14" stroke="${D}" stroke-width="6" stroke-linecap="round"/>${kid(100, 34, 1.15, N)}<rect x="38" y="70" width="124" height="8" rx="4" fill="${M}"/><path d="M50 56 h26 q-1 14 -13 14 t-13 -14Z" fill="#fff" stroke="${N}" stroke-width="1.8"/><path d="M58 50 q-3 -4 0 -8 t0 -7 M68 50 q-3 -4 0 -8 t0 -7" ${P} stroke="${LINE}" stroke-width="2"/><ellipse cx="138" cy="69" rx="19" ry="3.6" fill="#fff" stroke="${N}" stroke-width="1.6"/><path d="M125 66 q0 -8 7 -8 t7 8Z M138 66 q0 -8 6.5 -8 t6.5 8Z M131 59 q1 -8 7.5 -8 t7 8Z" fill="${SKIN}" stroke="${N}" stroke-width="1.4"/>`)],
    ["두 기둥 사이로 지나가지 않아요", "게르 가운데 기둥에 기대지도 않아요.",
      scene(`<path d="M22 32 Q60 8 100 6 Q140 8 178 32" ${P} stroke="${LINE}" stroke-width="3"/><path d="M74 12 h52" stroke="${D}" stroke-width="7" stroke-linecap="round"/><path d="M80 14 V90 M120 14 V90" stroke="${M}" stroke-width="7" stroke-linecap="round"/><path d="M76.5 38 h7 M116.5 38 h7 M76.5 46 h7 M116.5 46 h7" stroke="${STAR}" stroke-width="3"/>${no(100, 46)}${sheep(168, 66, 1.02)}<path d="M146 92 Q100 108 52 92" ${P} stroke="${M}" stroke-width="2.6" stroke-dasharray="1 7"/><path d="M57 98 L51 91.5 L60 90" ${P} stroke="${M}" stroke-width="2.6"/>`)],
    ["화로를 소중히 여겨요", "물이나 쓰레기를 버리지 않고, 발을 화로 쪽으로 뻗지 않아요.",
      scene(`<path d="M106 10 h12 V44 h-12Z" fill="${D}"/><rect x="74" y="42" width="56" height="42" rx="7" fill="${N}"/><path d="M80 84 v7 M124 84 v7" stroke="${N}" stroke-width="5" stroke-linecap="round"/><rect x="82" y="51" width="40" height="25" rx="5" fill="#23323D"/><path d="M102 74 q-13 0 -11 -11 q3 1 4 4 q0 -9 8 -14 q0 7 5 9 q1 -2 1 -4 q9 14 -7 16Z" fill="${STAR}"/><path d="M68 42 h68" stroke="${M}" stroke-width="5" stroke-linecap="round"/>${sheep(48, 66, 1.02, true)}<g transform="translate(200 0) scale(-1 1)">${sheep(42, 66, 1.02)}</g>`)],
    ["발이 닿으면 바로 악수해요", "실수로 다른 사람의 발을 건드렸을 때 나누는 인사예요.",
      scene(`${kid(66, 41, 1.18, M, `<path d="M8 15 Q18 23 28 17" ${P} stroke="${D}" stroke-width="6.5"/>`)}<g transform="translate(200 0) scale(-1 1)">${kid(66, 41, 1.18, N, `<path d="M8 15 Q18 23 28 17" ${P} stroke="#23323D" stroke-width="6.5"/>`)}</g><circle cx="99" cy="60" r="5" fill="${SKIN}" stroke="${N}" stroke-opacity=".25"/><circle cx="103" cy="61" r="4.6" fill="${SKIN}" stroke="${N}" stroke-opacity=".25"/>${spark(100, 50)}`)],
  ];

  /* 밤하늘 · 은하수 · 게르 · 별 아이 */
  const dots = Array.from({ length: 58 }, (_, i) => { const t = (i * 0.618) % 1, x = 300 + t * 488, y = 150 - t * 170 + (((i * 37) % 60) - 30); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.7 + (i % 4) * 0.4).toFixed(1)}" fill="${i % 5 ? "#fff" : STAR}" opacity="${(0.45 + (i % 3) * 0.2).toFixed(2)}"/>`; }).join("");
  const starKid = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -30 Q4 -30 7 -21 L10 -13 Q11 -11 14 -11 L25 -10 Q32 -8 27 -2 L18 6 Q16 8 17 11 L20 22 Q20 29 13 26 L3 20 Q0 18 -3 20 L-13 26 Q-20 29 -20 22 L-17 11 Q-16 8 -18 6 L-27 -2 Q-32 -8 -25 -10 L-14 -11 Q-11 -11 -10 -13 L-7 -21 Q-4 -30 0 -30Z" fill="${STAR}"/>${hat(0, -16, 1.05)}${face(0, 0, 1.25)}</g>`;
  const sky = `<rect width="794" height="214" fill="${N}"/><path d="M280 214 Q470 120 620 -20 L794 -20 Q640 130 470 214Z" fill="#fff" opacity=".07"/><path d="M350 214 Q520 120 660 -20 L745 -20 Q600 120 420 214Z" fill="#fff" opacity=".08"/>${dots}<path d="M0 196 Q150 168 330 190 T640 180 T794 186 V214 H0Z" fill="${D}"/><path d="M0 206 Q200 186 420 204 T794 198 V214 H0Z" fill="${M}"/>`;
  const sceneBig = `${ger(520, 176, 1.15)}${starKid(642, 128, 1.3)}<g>${sheep(738, 178, 1.05, true)}</g>`;
  const banner = `<svg viewBox="0 24 794 190" width="794" height="190" style="position:absolute;left:0;top:0;display:block" aria-hidden="true">${sky}${sceneBig}</svg>`;
  const bannerM = `<svg viewBox="440 34 354 180" width="100%" style="display:block;border-radius:14px" aria-hidden="true">${sky}${sceneBig}</svg>`;

  const TITLE = ["은하수가 알려드리는", "몽골어와 몽골예의"];
  const HINT = "발음은 한글로 가깝게 적었어요. 천천히 말해 보세요.";
  const PHOTO = `<b style="color:${D};">사진은 먼저 물어보고 찍어요.</b> 사람이나 게르 안을 찍기 전에 한마디면 충분해요.`;
  const head = (t, s, m) => `<div style="display:flex; align-items:baseline; gap:10px;"><span style="color:${N}; font-size:${m ? 16 : 18}px; font-weight:800; letter-spacing:-0.02em; white-space:nowrap;">${t}</span>${s ? `<span style="color:#5B6B70; font-size:${m ? 11 : 12}px;">${s}</span>` : ""}</div>`;
  const word = (w, m) => `<div style="background:#F1FCF8; border-radius:12px; padding:${m ? "10px 12px" : "7px 14px"}; min-width:0; break-inside:avoid;${m && (w === WORDS[0] || w[1].length > 9) ? " grid-column:1 / -1;" : ""}">
    <div style="color:#5B6B70; font-size:11.5px; line-height:1.3;">${w[0]}</div>
    <div style="color:${D}; font-size:${!m && w[1].length > 9 ? 13.5 : 17}px; line-height:${!m && w[1].length > 9 ? "22px" : 1.3}; font-weight:800; letter-spacing:-0.02em; margin-top:2px; white-space:nowrap;">${w[1]}</div>
    <div lang="mn" style="color:${N}; font-size:${!m && w[2].length > 22 ? 11 : 12}px; line-height:16px; letter-spacing:0; margin-top:1px; white-space:nowrap;">${w[2]}</div></div>`;
  const rule = (r, m) => `<div style="border:1px solid #E3E6E2; border-radius:14px; overflow:hidden; break-inside:avoid;">
    <div style="background:#F8FBFA; padding:${m ? "8px 0 0" : "10px 0 0"};${m ? " max-height:190px;" : ""}">${r[2]}</div>
    <div style="padding:${m ? "12px 14px 14px" : "11px 14px 13px"};"><div style="color:${N}; font-size:14px; line-height:1.35; font-weight:800; letter-spacing:-0.02em;">${r[0]}</div><div style="color:#4A5A60; font-size:12px; line-height:1.5; margin-top:4px; word-break:keep-all;">${r[1]}</div></div></div>`;

  window.MongolGuide = {
    WORDS, RULES,
    /* PC: A4 한 장 */
    page: company => `
<div class="page" data-mongol-guide style="padding:0 56px;">
  ${banner}
  <div style="position:relative; height:190px; padding-top:38px;">
    <div style="font-size:11px; line-height:14px; font-weight:600; letter-spacing:0.08em; color:#7FE0C6;">MONGOLIAN · MANNERS</div>
    <div style="color:#fff; font-size:15px; font-weight:600; margin-top:14px;">${TITLE[0]}</div>
    <div style="color:#fff; font-size:32px; line-height:1.25; font-weight:800; letter-spacing:-0.03em; margin-top:2px;">${TITLE[1]}</div>
  </div>
  <div style="margin-top:24px;">${head("바로 쓰는 몽골어", HINT)}</div>
  <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:9px; margin-top:12px;">${WORDS.map(w => word(w)).join("")}</div>
  <div style="margin-top:24px;">${head("게르에서 지키는 몽골예의")}</div>
  <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-top:12px;">${RULES.map(r => rule(r)).join("")}</div>
  <div style="margin-top:12px; color:#4A5A60; font-size:12px; line-height:1.5;">${PHOTO}</div>
  <div class="pfoot"><span>${company} 확정 일정표 · 몽골어와 몽골예의</span><span>10</span></div>
</div>`,
    /* 휴대폰: 카드 안쪽 */
    mobile: () => `
  <div class="blk">
    <div style="color:${D}; font-size:9.5px; font-weight:600; letter-spacing:0.08em;">MONGOLIAN · MANNERS</div>
    <div style="color:#4A5A60; font-size:13px; font-weight:600; margin-top:6px;">${TITLE[0]}</div>
    <div style="color:${N}; font-size:23px; font-weight:800; letter-spacing:-0.02em; margin-top:2px;">${TITLE[1]}</div>
    <div style="margin-top:14px;">${bannerM}</div>
  </div>
  <div class="blk" style="margin-top:20px;">${head("바로 쓰는 몽골어", "", true)}<div style="color:#5B6B70; font-size:11.5px; line-height:1.5; margin-top:4px;">${HINT}</div></div>
  <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">${WORDS.map(w => word(w, true)).join("")}</div>
  <div class="blk" style="margin-top:22px;">${head("게르에서 지키는 몽골예의", "", true)}</div>
  <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">${RULES.map(r => rule(r, true)).join("")}</div>
  <div class="blk" style="margin-top:12px; color:#4A5A60; font-size:12px; line-height:1.55; word-break:keep-all;">${PHOTO}</div>`,
  };
})();
