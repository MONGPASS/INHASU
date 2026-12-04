/**
 * 일차 날짜 칸 검사(2026-12-04): 견적·예약의 일차 날짜는 관리자가 글자로 적는 칸(‘04.05(월)’)이라
 * 출발일을 바꾸거나 잘못 적으면 일정표에 틀린 날짜가 그대로 나간다(운영 예약 #3becf1fb — 1박2일인데 2일차가 04.05).
 * 고치지는 않고, 출발일 + (일차 − 1)과 월·일이 다르면 알려 준다. 비었거나 날짜로 읽을 수 없는 글은 비교하지 않는다.
 */

const DOW = '일월화수목금토';
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** 출발일(YYYY-MM-DD)에서 index일 뒤 날짜(YYYY-MM-DD). 출발일이 없거나 이상하면 ''. */
export function dayKeyFrom(startKey: string, index: number): string {
    if (!ISO.test(startKey) || !Number.isInteger(index) || index < 0) return '';
    const time = Date.parse(`${startKey}T00:00:00Z`);
    return Number.isFinite(time) ? new Date(time + index * 864e5).toISOString().slice(0, 10) : '';
}

/** ‘04.05(월)’ 꼴 표시(견적서와 같은 모양). */
export function dayLabel(key: string): string {
    if (!ISO.test(key)) return '';
    const d = new Date(`${key}T00:00:00Z`);
    return `${key.slice(5, 7)}.${key.slice(8, 10)}(${DOW[d.getUTCDay()]})`;
}

/** 적힌 날짜 글에서 월·일을 읽는다(‘2027-04-05’, ‘04.05(월)’, ‘4/5’, ‘4월 5일’). 못 읽으면 null. */
export function typedMonthDay(text: unknown): { month: number; day: number } | null {
    const value = typeof text === 'string' ? text.trim() : '';
    if (!value) return null;
    const match = value.match(/^\d{4}-(\d{1,2})-(\d{1,2})/) || value.match(/(\d{1,2})\s*(?:[./]|월)\s*(\d{1,2})/);
    if (!match) return null;
    const month = Number(match[1]), day = Number(match[2]);
    return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? { month, day } : null;
}

export interface DayDateMismatch { day: number; typed: string; expected: string; }

/**
 * 일차 날짜가 출발일 기준 날짜와 다른 일차들. `days`는 일차 번호(day 또는 d)와 날짜 글(date)을 가진다.
 * 일차 번호가 없으면 목록 순서(1부터)를 쓴다.
 */
export function dayDateMismatches(startKey: string, days: ReadonlyArray<{ day?: unknown; d?: unknown; date?: unknown }>): DayDateMismatch[] {
    if (!ISO.test(startKey) || !Array.isArray(days)) return [];
    const out: DayDateMismatch[] = [];
    days.forEach((item, index) => {
        const number = Number(item?.day ?? item?.d) || index + 1;
        const typed = typedMonthDay(item?.date);
        const expectedKey = dayKeyFrom(startKey, number - 1);
        if (!typed || !expectedKey) return;
        if (typed.month !== Number(expectedKey.slice(5, 7)) || typed.day !== Number(expectedKey.slice(8, 10))) {
            out.push({ day: number, typed: String(item.date).trim(), expected: dayLabel(expectedKey) });
        }
    });
    return out;
}

/** 관리자 안내 문장. 어긋난 일차가 없으면 ''. */
export function dayDateWarning(startKey: string, days: ReadonlyArray<{ day?: unknown; d?: unknown; date?: unknown }>): string {
    const list = dayDateMismatches(startKey, days);
    if (!list.length) return '';
    const first = list[0];
    const more = list.length > 1 ? ` 외 ${list.length - 1}개 일차` : '';
    return `${first.day}일차 날짜가 ‘${first.typed}’로 적혀 있는데 출발일 기준으로는 ${first.expected}이에요${more}. 일정표 편집에서 날짜를 확인해 주세요.`;
}
