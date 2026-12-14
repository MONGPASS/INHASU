/** 투어 목록(PC·휴대폰)이 함께 쓰는 상품 구분 값. */

/** 상품 구분별 숙박 안내(디자인 ‘투어 상품’). PC 목록 카드는 끝에 ‘숙박’을 붙인다. */
export const TOUR_STAY: Record<'full' | 'value', string> = {
    full: '4성급 호텔 + 디럭스 게르',
    value: '3성급 호텔 + 스탠다드 게르',
};

/**
 * 빈 목록의 ‘맞춤 견적 요청’이 고른 상품 구분의 숙박을 견적 폼에 미리 넣는다(?stay=).
 * 값은 견적 폼(estimate-desktop/quoteForm.ts의 ACCOMMODATIONS)과 일치해야 선택된다.
 * 견적 폼이 일본어 값·한국어 값 어느 쪽이어도 맞도록 두 표기를 함께 보낸다(모르는 값은 견적 폼이 버린다).
 */
const QUOTE_STAYS: Record<'full' | 'value', string[]> = {
    full: ['4성급 호텔', '디럭스 게르', '4つ星ホテル', 'デラックスゲル'],
    value: ['3성급 호텔', '스탠다드 게르', '3つ星ホテル', 'スタンダードゲル'],
};
export const tourQuotePath = (type: 'full' | 'value' | '') =>
    type ? `/custom-estimate?stay=${encodeURIComponent(QUOTE_STAYS[type].join(','))}` : '/custom-estimate';

/**
 * 투어 목록(전체·지역 모두, 검색 결과 제외)은 상품 구분으로 나눠 두 구역으로 보여 준다(2026-12-14 오너 요청 — 인기 투어와 지역 목록이 같은 투어를 두 번 보여 주던 것을 대신한다).
 * ‘은하수 {지역} 풀패키지 투어’(풀패키지만) → ‘합리적인 실속 {지역} 투어’(실속만). 상품 구분을 정하지 않은 투어는 빠지지 않게 맨 뒤 ‘{지역} 다른 투어’에 둔다.
 * 비어 있는 구역은 뺀다. 들어온 순서(정렬)를 그대로 지킨다.
 */
export function regionTypeGroups<T extends { packageType?: 'full' | 'value' | null | string }>(items: T[], regionName: string) {
    // ‘전체’(지역 없음)도 같은 두 구역이다 — 이름만 빼서 ‘은하수 풀패키지 투어’·‘합리적인 실속 투어’
    const at = (...words: string[]) => words.filter(Boolean).join(' ');
    return [
        { key: 'full' as const, title: at('은하수', regionName, '풀패키지 투어'), items: items.filter((p) => p.packageType === 'full') },
        { key: 'value' as const, title: at('합리적인 실속', regionName, '투어'), items: items.filter((p) => p.packageType === 'value') },
        { key: 'other' as const, title: at(regionName, '다른 투어'), items: items.filter((p) => p.packageType !== 'full' && p.packageType !== 'value') },
    ].filter((g) => g.items.length > 0);
}
