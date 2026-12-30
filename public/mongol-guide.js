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
  const no = (x, y) => `<g transform="translate(${x} ${y})"><circle r="9" fill="${N}"/><path d="M-3.4 -3.4 L3.4 3.4 M3.4 -3.4 L-3.4 3.4" ${P} stroke="#fff" stroke-width="2.4"/></g>`;
  const scene = inner => `<svg viewBox="0 0 200 100" width="100%" style="display:block" aria-hidden="true"><path d="M0 88 Q50 80 100 86 T200 84 V104 H0Z" fill="${L}"/>${inner}</svg>`;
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

  /* 제목 옆에 서 있는 별 아이와 양 */
  const starKid = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -30 Q4 -30 7 -21 L10 -13 Q11 -11 14 -11 L25 -10 Q32 -8 27 -2 L18 6 Q16 8 17 11 L20 22 Q20 29 13 26 L3 20 Q0 18 -3 20 L-13 26 Q-20 29 -20 22 L-17 11 Q-16 8 -18 6 L-27 -2 Q-32 -8 -25 -10 L-14 -11 Q-11 -11 -10 -13 L-7 -21 Q-4 -30 0 -30Z" fill="${STAR}"/>${hat(0, -16, 1.05)}${face(0, 0, 1.25)}</g>`;
  const friends = w => `<svg viewBox="0 0 150 84" width="${w}" style="display:block; flex:none;" aria-hidden="true">${starKid(42, 51, 1.05)}${sheep(114, 60, 1.05, true)}</svg>`;

  /* 모양은 확정일정표의 다른 장(식사 안내·보험 및 체험·공항 미팅)과 같은 틀을 쓴다:
     흰 바탕 · 작은 영문 머리 · 30px 제목 · 민트 꼬리표 · 연민트 상자 속 흰 칸 · 번호 동그라미 카드 */
  const HINT = "발음은 한글로 가깝게 적었어요. 천천히 말해 보세요.";
  const PHOTO = `📷 사진은 <b style="color:${D};">먼저 물어보고</b> 찍어요. 사람이나 게르 안을 찍기 전에 한마디면 충분해요.`;
  const pill = (t, m) => `<div style="display:inline-block; flex:none; background:${M}; color:#fff; font-size:${m ? 13 : 15}px; font-weight:800; padding:${m ? "5px 13px" : "6px 16px"}; border-radius:8px;">${t}</div>`;
  const word = (w, m) => {
    const long = w[1].length > 9;
    return `<div style="background:#fff; border-radius:10px; padding:${m ? "9px 6px" : "8px 8px 9px"}; text-align:center; min-width:0; break-inside:avoid;${m && (w === WORDS[0] || long) ? " grid-column:1 / -1;" : ""}">
    <div style="font-size:11px; line-height:14px; color:#8A9895; font-weight:600;">${w[0]}</div>
    <div style="color:${D}; font-size:${long ? (m ? 16 : 14) : 18}px; line-height:23px; font-weight:800; margin-top:3px; white-space:nowrap;">${w[1]}</div>
    <div lang="mn" style="color:#33434F; font-size:11.5px; line-height:15px; letter-spacing:0; margin-top:1px; white-space:nowrap;">${w[2]}</div></div>`;
  };
  const rule = (r, i, m) => `<div style="background:#F7FAF9; border:1px solid #EEF0EC; border-radius:12px; overflow:hidden; break-inside:avoid;">
    ${r[2]}
    <div style="display:flex; gap:9px; align-items:flex-start; padding:${m ? "12px 14px 14px" : "11px 12px 13px"};"><span style="flex:none; width:22px; height:22px; border-radius:50%; background:${M}; color:#fff; font-size:11.5px; font-weight:800; display:flex; align-items:center; justify-content:center;">${i + 1}</span><div style="min-width:0;"><div style="color:${N}; font-size:13px; line-height:22px; font-weight:800; letter-spacing:-0.02em; white-space:nowrap;">${r[0]}</div><div style="font-size:11.5px; color:#33434F; line-height:1.6; margin-top:2px; word-break:keep-all;">${r[1]}</div></div></div></div>`;
  const box = "background:#F1FCF8; border:1px solid #D1F6EA; border-radius:12px;";

  window.MongolGuide = {
    WORDS, RULES,
    /* PC: A4 한 장 */
    page: company => `
<div class="page" data-mongol-guide style="padding:40px 56px;">
  <div style="display:flex; justify-content:space-between; align-items:flex-end;">
    <div>
      <div class="eyebrow">MONGOLIAN &amp; MANNERS</div>
      <div style="color:${N}; font-size:30px; line-height:1.28; font-weight:800; letter-spacing:-0.02em; margin-top:8px;">은하수가 알려드리는<br>몽골어와 몽골예의</div>
    </div>
    ${friends(150)}
  </div>
  <div style="display:flex; align-items:center; gap:12px; margin-top:20px;">${pill("바로 쓰는 몽골어")}<div style="font-size:11px; color:#8A9895;">${HINT}</div></div>
  <div style="margin-top:12px; ${box} padding:12px; display:grid; grid-template-columns:repeat(3,1fr); gap:8px;">${WORDS.map(w => word(w)).join("")}</div>
  <div style="margin-top:20px;">${pill("게르에서 지키는 몽골예의")}</div>
  <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-top:12px;">${RULES.map((r, i) => rule(r, i)).join("")}</div>
  <div style="margin-top:14px; ${box} padding:11px 20px; text-align:center; font-size:12px; line-height:1.6; color:#33434F;">${PHOTO}</div>
  <div class="pfoot"><span>${company} 확정 일정표 · 몽골어와 몽골예의</span><span>10</span></div>
</div>`,
    /* 휴대폰: 카드 안쪽 */
    mobile: () => `
  <div class="blk" style="display:flex; justify-content:space-between; align-items:flex-end; gap:8px;">
    <div>
      <div style="font-family:'Pretendard',sans-serif; color:${D}; font-size:9.5px; font-weight:600; letter-spacing:0.08em;">MONGOLIAN &amp; MANNERS</div>
      <div style="color:${N}; font-size:23px; font-weight:800; letter-spacing:-0.02em; margin-top:4px; white-space:nowrap;">은하수가 알려드리는<br>몽골어와 몽골예의</div>
    </div>
    ${friends(92)}
  </div>
  <div class="blk" style="margin-top:18px;">${pill("바로 쓰는 몽골어", true)}<div style="font-size:11px; color:#8A9895; margin-top:7px;">${HINT}</div></div>
  <div style="margin-top:10px; ${box} padding:10px; display:grid; grid-template-columns:1fr 1fr; gap:7px;">${WORDS.map(w => word(w, true)).join("")}</div>
  <div class="blk" style="margin-top:20px;">${pill("게르에서 지키는 몽골예의", true)}</div>
  <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">${RULES.map((r, i) => rule(r, i, true)).join("")}</div>
  <div class="blk" style="margin-top:12px; ${box} padding:12px 14px; text-align:center; font-size:12px; line-height:1.6; color:#33434F; word-break:keep-all;">${PHOTO}</div>`,
  };
})();
