/* 은하수가 알려드리는 몽골어와 몽골예절 — 확정일정표 PC(한 장)·휴대폰(구역)이 함께 쓴다.
   문구는 여기 한 곳에서 고친다. 한글 발음은 몽골어 소리를 가깝게 옮긴 것이고, 예절 사진은 오너가 보낸 생성 이미지다(public/img/mongol-guide). */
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
  const N = "#0A1F2E", M = "#27AB8F", D = "#1C8571";
  /* 예의 사진(2026-12-30 오너가 보낸 생성 이미지, 실제 고객 아님): 3:2. 머리와 건네는 손 위에 여백을 남긴다(오너 요청). */
  const photo = (name, alt) => `<img src="/img/mongol-guide/${name}.webp" width="840" height="560" alt="${alt}" style="display:block; width:100%; height:auto; aspect-ratio:3 / 2; object-fit:cover;">`;

  const RULES = [
    ["문턱은 밟지 않고 넘어요", "게르에 들어갈 때 문턱을 밟거나 그 위에 서지 않아요.",
      photo("manner-threshold", "게르 문턱을 넘어 들어오는 발")],
    ["오른손으로 받아요", "왼손으로 오른쪽 팔꿈치를 받치거나, 두 손으로 받아요.",
      photo("manner-receive", "왼손으로 오른팔을 받치고 그릇을 받는 손")],
    ["한 입은 맛봐요", "내어 준 차와 음식은 조금이라도 맛보는 것이 예의예요.",
      photo("manner-taste", "차를 마시고 간식을 맛보는 두 사람")],
    ["두 기둥 사이로 지나가지 않아요", "게르 가운데 기둥에 기대지도 않아요.",
      photo("manner-pillars", "게르 가운데 두 기둥의 바깥쪽으로 걷는 사람")],
    ["화로를 소중히 여겨요", "물이나 쓰레기를 버리지 않고, 발을 화로 쪽으로 뻗지 않아요.",
      photo("manner-stove", "게르 화로 앞에 앉은 두 사람")],
    ["발이 닿으면 바로 악수해요", "실수로 다른 사람의 발을 건드렸을 때 나누는 인사예요.",
      photo("manner-handshake", "악수하는 두 손")],
  ];

  /* 모양은 확정일정표의 다른 장(식사 안내·보험 및 체험·공항 미팅)과 같은 틀을 쓴다:
     흰 바탕 · 작은 영문 머리 · 30px 제목 · 민트 꼬리표 · 연민트 상자 속 흰 칸 · 번호 동그라미 카드 */
  const HINT = "발음은 한글로 가깝게 적었어요. 천천히 말해 보세요.";
  const PHOTO = `📷 사진은 <b style="color:${D};">먼저 물어보고</b> 찍어요. 사람이나 게르 안을 찍기 전에 한마디면 충분해요.`;
  const pill = (t, m) => `<div style="display:inline-block; flex:none; background:${M}; color:#fff; font-size:${m ? 13 : 15}px; font-weight:800; padding:${m ? "5px 13px" : "6px 16px"}; border-radius:8px;">${t}</div>`;
  const word = (w, m) => {
    const long = w[1].length > 9;
    return `<div style="background:#fff; border-radius:10px; padding:${m ? "9px 6px" : "5px 8px"}; text-align:center; min-width:0; break-inside:avoid;${m && (w === WORDS[0] || long) ? " grid-column:1 / -1;" : ""}">
    <div style="font-size:11px; line-height:14px; color:#8A9895; font-weight:600;">${w[0]}</div>
    <div style="color:${D}; font-size:${long ? (m ? 16 : 14) : 18}px; line-height:23px; font-weight:800; margin-top:3px; white-space:nowrap;">${w[1]}</div>
    <div lang="mn" style="color:#33434F; font-size:11.5px; line-height:15px; letter-spacing:0; margin-top:1px; white-space:nowrap;">${w[2]}</div></div>`;
  };
  const num = i => `<span style="flex:none; width:22px; height:22px; border-radius:50%; background:${M}; color:#fff; font-size:11.5px; font-weight:800; display:flex; align-items:center; justify-content:center;">${i + 1}</span>`;
  const card = "background:#F7FAF9; border:1px solid #EEF0EC; border-radius:12px; overflow:hidden; break-inside:avoid;";
  const rule = (r, i) => `<div style="${card}">
    ${r[2]}
    <div style="display:flex; gap:9px; align-items:flex-start; padding:11px 12px 13px;">${num(i)}<div style="min-width:0;"><div style="color:${N}; font-size:13px; line-height:22px; font-weight:800; letter-spacing:-0.02em; white-space:nowrap;">${r[0]}</div><div style="font-size:11.5px; color:#33434F; line-height:1.6; margin-top:2px; word-break:keep-all;">${r[1]}</div></div></div></div>`;
  /* 휴대폰: 사진이 너무 크지 않게 두 칸으로 놓는다(오너 요청) */
  const ruleSmall = (r, i) => `<div style="${card} min-width:0;">
    ${r[2]}
    <div style="padding:10px 10px 12px;"><div style="display:flex; gap:7px; align-items:flex-start;">${num(i)}<div style="min-width:0; color:${N}; font-size:13px; line-height:1.4; padding-top:2px; font-weight:800; letter-spacing:-0.02em; word-break:keep-all;">${r[0]}</div></div><div style="font-size:11.5px; color:#33434F; line-height:1.6; margin-top:6px; word-break:keep-all;">${r[1]}</div></div></div>`;
  const box = "background:#F1FCF8; border:1px solid #D1F6EA; border-radius:12px;";

  window.MongolGuide = {
    WORDS, RULES,
    /* PC: A4 한 장 */
    page: company => `
<div class="page" data-mongol-guide style="padding:40px 56px;">
  <div class="eyebrow">MONGOLIAN &amp; MANNERS</div>
  <div style="color:${N}; font-size:30px; line-height:1.28; font-weight:800; letter-spacing:-0.02em; margin-top:8px;">은하수가 알려드리는 몽골어와 몽골예절</div>
  <div style="display:flex; align-items:center; gap:12px; margin-top:18px;">${pill("바로 쓰는 몽골어")}<div style="font-size:11px; color:#8A9895;">${HINT}</div></div>
  <div style="margin-top:12px; ${box} padding:12px; display:grid; grid-template-columns:repeat(3,1fr); gap:7px;">${WORDS.map(w => word(w)).join("")}</div>
  <div style="margin-top:18px;">${pill("게르에서 지키는 몽골예절")}</div>
  <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-top:12px;">${RULES.map((r, i) => rule(r, i)).join("")}</div>
  <div style="margin-top:12px; ${box} padding:11px 20px; text-align:center; font-size:12px; line-height:1.6; color:#33434F;">${PHOTO}</div>
  <div class="pfoot"><span>${company} 확정 일정표 · 몽골어와 몽골예절</span><span>10</span></div>
</div>`,
    /* 휴대폰: 카드 안쪽 */
    mobile: () => `
  <div class="blk">
    <div style="font-family:'Pretendard',sans-serif; color:${D}; font-size:9.5px; font-weight:600; letter-spacing:0.08em;">MONGOLIAN &amp; MANNERS</div>
    <div style="color:${N}; font-size:23px; font-weight:800; letter-spacing:-0.02em; margin-top:4px; white-space:nowrap;">은하수가 알려드리는<br>몽골어와 몽골예절</div>
  </div>
  <div class="blk" style="margin-top:18px;">${pill("바로 쓰는 몽골어", true)}<div style="font-size:11px; color:#8A9895; margin-top:7px;">${HINT}</div></div>
  <div style="margin-top:10px; ${box} padding:10px; display:grid; grid-template-columns:1fr 1fr; gap:7px;">${WORDS.map(w => word(w, true)).join("")}</div>
  <div class="blk" style="margin-top:20px;">${pill("게르에서 지키는 몽골예절", true)}</div>
  <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">${RULES.map((r, i) => ruleSmall(r, i)).join("")}</div>
  <div class="blk" style="margin-top:12px; ${box} padding:12px 14px; text-align:center; font-size:12px; line-height:1.6; color:#33434F; word-break:keep-all;">${PHOTO}</div>`,
  };
})();
