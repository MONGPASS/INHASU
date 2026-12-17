import { escapeDocumentText as esc, documentUrl } from './document-safe.js';

export async function loadQuoteVehicles(signal) {
  try {
    const response = await fetch('/api/data/vehicles?view=quote', { credentials: 'omit', cache: 'no-store', signal: signal ?? globalThis.AbortSignal?.timeout?.(8000) });
    if (!response.ok) return [];
    const result = await response.json();
    return result.ok && Array.isArray(result.vehicles) ? result.vehicles : [];
  } catch {
    return [];
  }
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
    const meta = [seats && `탑승 <b>${esc(seats)}</b>`, v.luggage && `수하물 <b>${esc(v.luggage)}</b>`].filter(Boolean).join('<span class="qv-dot"></span>');
    const rec = [['추천 대상', v.recommendFor], ['추천 여행지', v.recommendPlaces]].filter(([, text]) => text);
    return `<article class="qv-card${isSelected ? ' is-selected' : ''}">
      <div class="qv-shots">${shot(photos[0], v.name, '외관')}${shot(photos[1], v.name, '내부')}</div>
      <div class="qv-info">
        <div class="qv-title"><h3>${esc(v.name)}</h3>${isSelected ? '<span class="qv-selected">견적 기재 차량</span>' : ''}</div>
        ${meta ? `<div class="qv-meta">${meta}</div>` : ''}
        ${score ? `<div class="qv-rate"><span>편의성</span>${stars(score)}<b>${score}.0</b></div>` : ''}
        ${rec.length ? `<dl class="qv-rec">${rec.map(([label, text]) => `<div><dt>${label}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>` : ''}
      </div>
    </article>`;
  }).join('');
}
