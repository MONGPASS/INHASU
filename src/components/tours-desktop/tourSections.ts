/**
 * 투어 상품 목록을 일정 길이(1박 2일부터)로 나누는 계산(2026-12-23 오너 요청, PC·휴대폰이 함께 쓴다).
 * 여행지별 상품은 상단 ‘여행지별상품’ 메뉴의 테마 페이지에서 보므로, 이 목록은 지역과 상관없이 일자별로만 정리한다.
 */
import { durationLabel } from '../tours-mobile/tourListFilters';

/** ‘전체’에서 처음 보여 주는 투어 수(오너 지정: 최대 12~15개). 나머지는 ‘더 보기’로 연다. */
export const FIRST_MIN = 12;
export const FIRST_MAX = 15;

export interface TripLength {
    /** 주소(?days=)에 쓰는 값: 3박 4일 → 3-4 */
    key: string;
    label: string;
}

const parse = (raw?: string | null) => {
    const label = durationLabel(raw);
    const m = label.match(/^(\d+)박 (\d+)일$/);
    return m ? { key: `${m[1]}-${m[2]}`, label, nights: Number(m[1]), days: Number(m[2]) } : null;
};

export const tripLengthKey = (raw?: string | null) => parse(raw)?.key ?? '';

type WithDuration = { duration?: string | null };

/** 1박 2일(상품이 없어도 늘 첫 단추, 오너 지정) + 판매 중인 투어의 일정 길이, 짧은 것부터. */
export function tripLengths(products: WithDuration[]): TripLength[] {
    const found = new Map([['1-2', { key: '1-2', label: '1박 2일', nights: 1, days: 2 }]]);
    for (const p of products) {
        const d = parse(p.duration);
        if (d) found.set(d.key, d);
    }
    return [...found.values()].sort((a, b) => a.nights - b.nights || a.days - b.days).map(({ key, label }) => ({ key, label }));
}

export interface LengthGroup<T> extends TripLength { items: T[] }

/** 투어를 일정 길이별로 묶는다(투어가 있는 길이만, 짧은 것부터). ‘3박 4일’ 꼴이 아닌 기간은 빠지지 않게 맨 뒤에 둔다. 들어온 순서(정렬)는 지킨다. */
export function groupByLength<T extends WithDuration>(products: T[]): LengthGroup<T>[] {
    return [...tripLengths(products), { key: '', label: '그 밖의 일정' }]
        .map((l) => ({ ...l, items: products.filter((p) => tripLengthKey(p.duration) === l.key) }))
        .filter((g) => g.items.length > 0);
}

/** 짧은 일정부터 12~15개만 남긴다. 되도록 한 일정을 통째로 보여 주고, 통째로는 12개를 채울 수 없을 때만 중간에서 자른다. */
export function firstGroups<T>(groups: LengthGroup<T>[]): { groups: LengthGroup<T>[]; hidden: number } {
    const total = groups.reduce((n, g) => n + g.items.length, 0);
    const shown: LengthGroup<T>[] = [];
    let count = 0;
    for (const g of groups) {
        if (count >= FIRST_MIN) break;
        const items = count + g.items.length <= FIRST_MAX ? g.items : g.items.slice(0, FIRST_MIN - count);
        shown.push({ ...g, items });
        count += items.length;
    }
    return { groups: shown, hidden: total - count };
}
