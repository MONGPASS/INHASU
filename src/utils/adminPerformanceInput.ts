import type { PerformanceRecord } from '../types/adminPerformance';
import { PERFORMANCE_MONTHS } from './adminPerformance.ts';

/** 지난 실적 입력 창의 계산: 칸 글자 ↔ 저장 값, 주문서 ‘실적’ 탭 붙여넣기. 화면은 components/admin/dashboard/PerformanceDialog.tsx. */
export type InputKey = 'inquiries' | 'bookings' | 'travelers' | 'sales';
export const INPUT_KEYS: InputKey[] = ['inquiries', 'bookings', 'travelers', 'sales'];
/** 칸 글자: 숫자(쉼표) · ‘-’(자료 없음을 확인함) · 빈칸(아직 안 적음) */
export type InputForm = Record<InputKey, string[]> & { people: string };
export type InputCell = [key: InputKey, month: number, text: string];

const format = (value: number) => value.toLocaleString('ko-KR');
export const cellNumber = (text: string): number | null => { const digits = text.replace(/\D/g, ''); return digits ? Number(digits) : null; };

/** 적은 글자를 칸 모양으로: ‘₩1,200원’ → 1,200 · ‘4618만’ → 46,180,000 · ‘-’ 그대로. 읽을 수 없으면 null. */
export function cleanCell(raw: unknown): string | null {
    const text = String(raw ?? '').trim().replace(/[₩원건명,\s]/g, '');
    if (!text) return '';
    if (/^[-–—]$/.test(text)) return '-';
    const man = text.match(/^(\d+(?:\.\d+)?)만$/);
    const value = man ? Math.round(Number(man[1]) * 10000) : /^\d+(?:\.\d+)?$/.test(text) ? Math.round(Number(text)) : NaN;
    return Number.isSafeInteger(value) ? format(value) : null;
}
const isValue = (cell: string) => !!cleanCell(cell);

export function formOf(record: PerformanceRecord | undefined): InputForm {
    const cells = (key: InputKey) => PERFORMANCE_MONTHS.map((_, i) => {
        const value = record?.[key]?.[i] ?? null;
        return value !== null ? format(value) : record?.none?.includes(`${key}-${i}`) ? '-' : '';
    });
    return { inquiries: cells('inquiries'), bookings: cells('bookings'), travelers: cells('travelers'), sales: cells('sales'), people: record?.people != null ? format(record.people) : '' };
}
export const monthlyPeople = (form: InputForm) => form.travelers.some(cell => cell !== '');
export const columnSum = (form: InputForm, key: InputKey): number | null => {
    const values = form[key].map(cellNumber).filter((v): v is number => v !== null);
    return values.length ? values.reduce((a, b) => a + b, 0) : null;
};
/** 빈칸 수. 인원은 한 해 합계만 적어도 되므로 달마다 적기 시작한 때만 센다. */
export const formGaps = (form: InputForm): number =>
    INPUT_KEYS.reduce((sum, key) => key === 'travelers' && !monthlyPeople(form) ? sum : sum + form[key].filter(cell => cell === '').length, 0);
export function recordOf(form: InputForm): PerformanceRecord {
    const none = INPUT_KEYS.flatMap(key => form[key].flatMap((cell, i) => cell === '-' ? [`${key}-${i}`] : []));
    const values = (key: InputKey) => form[key].map(cellNumber);
    return { people: columnSum(form, 'travelers') ?? cellNumber(form.people), inquiries: values('inquiries'), bookings: values('bookings'), travelers: values('travelers'), sales: values('sales'), ...(none.length ? { none } : {}) };
}

const table = (text: string) => text.replace(/\r/g, '').replace(/^\n+|\n+$/g, '').split('\n').map(line => line.split('\t'));
const keyOf = (label: string): InputKey | null => /상담/.test(label) ? 'inquiries' : /인원|여행객/.test(label) ? 'travelers'
    : /달성|총액|매출|금액/.test(label) ? 'sales' : /확정|예약/.test(label) ? 'bookings' : null;
const isMonth = (cell: string) => /^\s*\d{1,2}월\s*$/.test(cell);
const usable = (cells: [InputKey, number, unknown][]): InputCell[] => cells.flatMap(([key, month, raw]) => {
    const text = cleanCell(raw);
    return text && month >= 0 && month < 12 ? [[key, month, text]] : [];
});
/**
 * 붙여 넣은 표 전체를 칸으로 나눈다. 읽을 수 있는 모양은 셋이다.
 * ① 머리글(상담건수·예약확정 건수·인원·달성액)이 있는 세로 표 ② 한 줄에 열두 달이 놓인 가로 표 ③ 머리글 없는 네 칸짜리 세로 표.
 * 못 읽은 칸은 건너뛴다(빈칸으로 덮지 않는다).
 */
export function readPastedTable(text: string): InputCell[] {
    let rows = table(text);
    if (rows.length === 1 && rows[0].length === 1) rows = [text.trim().split(/\s+/)];
    const head = rows.find(row => row.filter(cell => keyOf(cell)).length >= 2);
    if (!head && rows.some(row => row.filter(isValue).length >= 6)) {
        let order = 0;
        return usable(rows.filter(row => row.filter(isMonth).length < 6 && row.some(cell => cell.trim())).flatMap(row => {
            const label = row.map(keyOf).find(Boolean) ?? null, key = label ?? INPUT_KEYS[order];
            order++;
            const named = !!label || !/\d|^\s*[-–—]?\s*$/.test(row[0]);
            return key ? (named ? row.slice(row.findIndex(cell => keyOf(cell)) + 1 || 1) : row).slice(0, 12).map((cell, i): [InputKey, number, unknown] => [key, i, cell]) : [];
        }));
    }
    // 같은 이름의 칸이 여러 번 나오면(해마다 한 묶음) 첫 묶음만 읽는다
    const columns = head?.map(keyOf).map((key, i, all) => key && all.indexOf(key) === i ? key : null);
    let order = 0;
    return usable(rows.filter(row => row !== head && row.some(cell => cell.trim()) && !/합계|총계/.test(row.join(''))).flatMap(row => {
        const at = row.findIndex(isMonth), month = at >= 0 ? PERFORMANCE_MONTHS.indexOf(parseInt(row[at], 10)) : order;
        order++;
        if (columns) return columns.flatMap((key, i): [InputKey, number, unknown][] => key ? [[key, month, row[i]]] : []);
        return row.filter((_, i) => i !== at).slice(0, 4).map((cell, i): [InputKey, number, unknown] => [INPUT_KEYS[i], month, cell]);
    }));
}
/** 칸 하나에 여러 칸을 붙여 넣으면 그 칸부터 채운다. 한 칸짜리면 null(보통 붙여넣기). */
export function pasteFrom(text: string, key: InputKey, month: number): InputCell[] | null {
    const rows = table(text), from = INPUT_KEYS.indexOf(key);
    if (rows.length === 1 && rows[0].length === 1) return null;
    const wide = rows.length === 1 || (rows.length <= 4 && rows[0].length > 4);
    return usable(rows.flatMap((row, r) => row.flatMap((cell, c): [InputKey, number, unknown][] => {
        const target = INPUT_KEYS[from + (wide ? r : c)];
        return target ? [[target, month + (wide ? c : r), cell]] : [];
    })));
}
