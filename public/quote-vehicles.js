import { escapeDocumentText as esc, documentUrl } from './document-safe.js';

export async function loadQuoteVehicles(signal) {
  try {
    const response = await fetch('/api/data/vehicles?view=quote', { credentials: 'omit', cache: 'no-store', signal: signal ?? globalThis.AbortSignal?.timeout?.(8000) });
    if (!response.ok) return [];
    const result = await response.json();
    return result.ok && Array.isArray(result.vehicles) ? sortQuoteVehiclesBySeats(result.vehicles) : [];
  } catch {
    return [];
  }
}

/** 탑승 인원 칸의 숫자(가장 작은 수, 가장 큰 수). '6~8인승' → [6, 8], 숫자가 없으면 null. */
const seatRange = seats => {
  const nums = String(seats ?? '').match(/\d+/g)?.map(Number).filter(n => n > 0) ?? [];
  return nums.length ? [Math.min(...nums), Math.max(...nums)] : null;
};

/** 견적서 차량 순서: 탑승 인원이 적은 차부터. '6~8인승'처럼 범위면 작은 수로, 같으면 큰 수가 작은 쪽 먼저,
 *  그래도 같으면 등록 순서. 인원을 적지 않은 차는 맨 뒤.
 *  몽골리아 은하수 기본 차량(standard)은 한데 묶어, 같은 인원대의 다른 차들 바로 뒤에 둔다. */
export function sortQuoteVehiclesBySeats(vehicles) {
  const sorted = vehicles
    .map((v, i) => ({ v, i, r: seatRange(v?.seats) }))
    .sort((a, b) => {
      if (!a.r || !b.r) return (a.r ? 0 : 1) - (b.r ? 0 : 1) || a.i - b.i;
      return a.r[0] - b.r[0] || a.r[1] - b.r[1] || a.i - b.i;
    });
  const standard = sorted.filter(x => x.v?.standard === true);
  if (!standard.length) return sorted.map(x => x.v);
  const others = sorted.filter(x => x.v?.standard !== true);
  const low = x => (x.r ? x.r[0] : Infinity);
  const top = Math.max(...standard.map(low));
  const at = others.findIndex(x => low(x) > top);
  others.splice(at < 0 ? others.length : at, 0, ...standard);
  return others.map(x => x.v);
}

const modelKey = name => String(name || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();

/** 편의성 점수: 1~5 정수만, 그 밖은 표시하지 않는다(0). */
export const quoteVehicleComfort = value => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : 0;
};

const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>';

const stars = score => `<span class="qv-stars" role="img" aria-label="편의성 5점 만점에 ${score}점">${
  [1, 2, 3, 4, 5].map(i => `<i class="${i <= score ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;

/** 등록 사진 1번 = 외관, 2번 = 내부. 같은 사진을 견적서와 /estimate/:id 양쪽에서 사이트 루트 기준으로 연다. */
const shot = (src, name, label) => {
  const url = documentUrl(src, true);
  const img = url
    ? `<img src="${esc(new URL(url, new URL('/', location.href)).href)}" alt="${esc(name)} ${label} 사진">`
    : '<span class="qv-empty">사진 준비 중</span>';
  return `<figure class="qv-shot">${img}<figcaption>${label}</figcaption></figure>`;
};

export function quoteVehicleCards(vehicles, quoteModel) {
  const selected = modelKey(quoteModel);
  return vehicles.map(v => {
    const seats = /^\d+$/.test(v.seats) ? v.seats + '인승' : v.seats;
    const photos = Array.isArray(v.photos) ? v.photos : [];
    const score = quoteVehicleComfort(v.comfort);
    const isSelected = selected && selected === modelKey(v.name);
    const isStandard = v.standard === true;
    const meta = [seats && `탑승 <b>${esc(seats)}</b>`, v.luggage && `수하물 <b>${esc(v.luggage)}</b>`].filter(Boolean).join('<span class="qv-dot"></span>');
    const rec = [['추천 대상', v.recommendFor], ['추천 여행지', v.recommendPlaces]].filter(([, text]) => text);
    return `<article class="qv-card${isStandard ? ' is-standard' : ''}${isSelected ? ' is-selected' : ''}">
      <div class="qv-shots">${shot(photos[0], v.name, '외관')}${shot(photos[1], v.name, '내부')}</div>
      <div class="qv-info">
        ${isStandard ? '<span class="qv-standard">몽골리아 은하수 기본 차량</span>' : ''}
        <div class="qv-title"><h3>${esc(v.name)}</h3>${isSelected ? '<span class="qv-selected">견적 기재 차량</span>' : ''}</div>
        ${meta ? `<div class="qv-meta">${meta}</div>` : ''}
        ${score ? `<div class="qv-rate"><span>편의성</span>${stars(score)}<b>${score}.0</b></div>` : ''}
        ${rec.length ? `<dl class="qv-rec">${rec.map(([label, text]) => `<div><dt>${label}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>` : ''}
      </div>
    </article>`;
  }).join('');
}
