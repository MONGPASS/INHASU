import type { PerformanceMonth, PerformanceRecord, PerformanceYear } from '../types/adminPerformance';

/** 사업연도 시작 달. 2026 주문서 ‘실적’ 탭과 같은 11월(그해 10월에 끝남). */
export const BUSINESS_YEAR_START = 11;
export const PERFORMANCE_MONTHS = Array.from({ length: 12 }, (_, i) => (BUSINESS_YEAR_START - 1 + i) % 12 + 1);
export type PerformanceMetric = keyof PerformanceMonth;

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
/** 'YYYY-MM-DD' → 사업연도와 그해의 몇 번째 달(0 = 시작 달) */
export function performanceSlot(date: string): { year: number; month: number } | null {
    const match = DATE.exec(date);
    if (!match) return null;
    const month = Number(match[2]);
    if (month < 1 || month > 12) return null;
    return { year: Number(match[1]) + (BUSINESS_YEAR_START > 1 && month >= BUSINESS_YEAR_START ? 1 : 0), month: (month - BUSINESS_YEAR_START + 12) % 12 };
}
/** 다음 사업연도에 떠나는 여행을 미리 상담·예약하면 떠나는 해의 첫 달에 넣는다(주문서·견적서 시트가 여행 연도별로 나뉜 것과 같다). */
export function performancePlace(received: string, depart: string) {
    const at = performanceSlot(received), travel = performanceSlot(depart);
    return at && travel && travel.year > at.year ? { year: travel.year, month: 0 } : at;
}

/** 자료가 하나도 없으면 null. 없는 달을 0으로 세지 않는다. */
export function performanceSum(year: PerformanceYear | undefined, metric: PerformanceMetric, until = 11): number | null {
    const values = (year?.months || []).slice(0, until + 1).map(m => m[metric]).filter((v): v is number => v !== null);
    return values.length ? values.reduce((a, b) => a + b, 0) : null;
}
/** 한 해 합계. 인원은 달마다 적지 않은 해가 있어 그해 전체 인원을 먼저 쓴다. */
export const performanceTotal = (year: PerformanceYear | undefined, metric: PerformanceMetric): number | null =>
    metric === 'people' ? year?.people ?? performanceSum(year, metric) : performanceSum(year, metric);
/** 전년 대비 %. 전년이 없거나 0이면 비교하지 않는다. */
export const performanceChange = (now: number | null, before: number | null): number | null =>
    now === null || !before ? null : Math.round((now - before) / before * 100);
/** ‘12월’, ‘11–12월’처럼 견주는 기간 */
export const performanceSpan = (until: number): string => until > 0 ? `${PERFORMANCE_MONTHS[0]}–${PERFORMANCE_MONTHS[until]}월` : `${PERFORMANCE_MONTHS[0]}월`;
export const performanceChangeText = (change: number | null): string =>
    change === null ? '—' : change > 0 ? `▲ ${change}%` : change < 0 ? `▼ ${-change}%` : '0%';

/** 시트의 한 줄(탭·띄어쓰기로 나뉜 12칸)을 읽는다. 빈칸과 ‘-’는 자료 없음(null), 잘못 적은 줄은 'invalid'. */
export function parsePerformanceRow(text: string): (number | null)[] | 'invalid' {
    const raw = text.replace(/[\r\n]+$/, '');
    if (!raw.trim()) return Array(12).fill(null);
    const cells = (raw.includes('\t') ? raw.split('\t') : raw.trim().split(/\s+/)).map(cell => cell.replace(/[₩원건,\s]/g, ''));
    if (cells.length !== 12 || cells.some(cell => !/^(\d+|[-–—]?)$/.test(cell))) return 'invalid';
    return cells.map(cell => /^\d+$/.test(cell) ? Number(cell) : null);
}
export const formatPerformanceRow = (values: (number | null)[] | undefined): string =>
    values?.some(v => v !== null) ? values.map(v => v === null ? '-' : v.toLocaleString('ko-KR')).join(' ') : '';

const count = (v: unknown): v is number | null => v === null || (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0);
const row = (v: unknown): v is (number | null)[] => Array.isArray(v) && v.length === 12 && v.every(count);
export function validPerformanceRecord(value: any): value is PerformanceRecord {
    return !!value && typeof value === 'object' && count(value.people) && row(value.inquiries) && row(value.bookings) && row(value.sales)
        && (value.travelers === undefined || row(value.travelers))
        && (value.none === undefined || (Array.isArray(value.none) && value.none.length <= 48 && value.none.every((cell: unknown) => /^(inquiries|bookings|travelers|sales)-(\d|1[01])$/.test(String(cell)))));
}
