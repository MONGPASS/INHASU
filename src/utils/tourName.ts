/**
 * 상품명 표시(2026-12-24 오너 요청: 이름은 한 줄). 상품명에는 패키지 구분·기간을 적지 않는다 — 배지와 기간 줄이 이미 보여 준다.
 * 출발일이 정해진 상품의 이름 끝 ‘(2027년 2월 21일출발)’은 투어 카드에서 떼어 안내 줄(TourInfoLines)에 보여 준다. 저장된 이름은 그대로다.
 */
const DEPARTURE = /\s*[(（]\s*(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s*출발\s*[)）]\s*/;

export function splitDeparture(name: string): { name: string; departure: string } {
    const day = name.match(DEPARTURE);
    return day
        ? { name: name.replace(DEPARTURE, ' ').trim(), departure: `${day[1]}년 ${Number(day[2])}월 ${Number(day[3])}일 출발` }
        : { name, departure: '' };
}

/** 카드에 적는 이름 — 출발일을 뗀 것 */
export const cardName = (name: string) => splitDeparture(name).name;

/** 고르는 목록의 이름 — 같은 이름의 상품을 구분하도록 기간과 상품 구분을 뒤에 붙인다(‘남고비 사막앤초원 · 6박 7일 · 실속’) */
export function optionName(p: { name: string; duration?: string | null; packageType?: string | null }): string {
    const kind = p.packageType === 'full' ? '풀패키지' : p.packageType === 'value' ? '실속' : '';
    return [p.name, (p.duration || '').trim(), kind].filter(Boolean).join(' · ');
}
