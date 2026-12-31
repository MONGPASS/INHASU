/**
 * 맞춤 견적 계산 — 화면은 CalcCustom.tsx.
 * 상품별 견적의 일정과 원가에서 시작해 하루를 앞뒤로 옮기거나 더하고 빼면, 그 일정으로 원가 시트를 새로 만들어 같은 계산(rawSteps)에 넣는다.
 * 판매가는 ‘계산한 금액 × (기준 상품의 판매가 ÷ 기준 상품의 계산 금액)’이라, 일정을 바꾸지 않으면 기준 상품과 똑같은 금액이 나온다(인상 상한·타사에 맞춘 비율도 따라온다).
 * 실제 숫자를 코드·테스트·문서에 적지 말 것(공개 저장소).
 */
import type { CourseDay, CourseLibrary, CourseRecord } from '../courseLibrary';
import { PAX, TIERS, newPrices, rawSteps, type CalcProduct, type CostCell, type CostLine, type CostSheet, type CustomDay, type CustomQuote, type FiveNumbers, type OpsItem, type PriceStep, type QuoteCalcData, type Tier } from './quoteCalc.ts';

export const MAX_DAYS = 30;
const KEY = '__custom';
/** 공항 픽업·샌딩은 하루 일정이 아니라 투어의 시작과 끝에 붙는다 */
export const isAirport = (line: Pick<CostLine, 'cat' | 'name'>) => line.cat === '이동' && /공항|픽업|샌딩/.test(line.name);
export const itemKey = (line: Pick<CostLine, 'cat' | 'name' | 'place'>) => `${line.cat}|${line.name}|${line.place}`;
const sheetOf = (data: QuoteCalcData, course: string): CostSheet | undefined => { const key = data.products[course]?.sheet; return key ? data.sheets[key] : undefined; };
const STAFF_NAMES = ['가이드 겸 기사', '가이드', '기사', '보조가이드'];

/* ── 날짜 ── */
export const addDays = (date: string, days: number) => { const at = new Date(`${date}T00:00:00Z`); at.setUTCDate(at.getUTCDate() + days); return at.toISOString().slice(0, 10); };
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
export const lengthText = (days: number) => (days > 1 ? `${days - 1}박 ${days}일` : '당일');
export const endOf = (quote: CustomQuote) => (quote.start ? addDays(quote.start, quote.days.length - 1) : '');

/* ── 일정 고치기(원본을 바꾸지 않는다) ── */
const newId = (days: CustomDay[]) => `d${Math.max(0, ...days.map((day) => Number(day.id.slice(1)) || 0)) + 1}`;
const put = (quote: CustomQuote, at: number, day: Omit<CustomDay, 'id'>): CustomQuote => ({ ...quote, days: [...quote.days.slice(0, at), { ...day, id: newId(quote.days) }, ...quote.days.slice(at)] });
export function startCustom(data: QuoteCalcData, course: string, id: string): CustomQuote {
    const days = sheetOf(data, course)?.days ?? 0;
    return { id, title: `${course} 맞춤`, course, days: Array.from({ length: days }, (_, i) => ({ id: `d${i + 1}`, course, d: i + 1 })) };
}
export function moveDay(quote: CustomQuote, from: number, to: number): CustomQuote {
    if (to < 0 || to >= quote.days.length || from === to) return quote;
    const days = quote.days.slice(), [day] = days.splice(from, 1);
    days.splice(to, 0, day);
    return { ...quote, days };
}
export const removeDay = (quote: CustomQuote, at: number): CustomQuote => (quote.days.length > 1 ? { ...quote, days: quote.days.filter((_, i) => i !== at) } : quote);
export const setDay = (quote: CustomQuote, at: number, patch: Partial<CustomDay>): CustomQuote => ({ ...quote, days: quote.days.map((day, i) => (i === at ? { ...day, ...patch } : day)) });
/** 다른 상품의 하루로 바꾸거나(replace) 그 자리에 넣는다 */
export const placeDay = (quote: CustomQuote, at: number, course: string, d: number, replace: boolean): CustomQuote =>
    (replace ? { ...quote, days: quote.days.map((day, i) => (i === at ? { id: day.id, course, d } : day)) } : quote.days.length < MAX_DAYS ? put(quote, at, { course, d }) : quote);
/** 앞날 숙소에서 하루 더 묵는 날. 첫날 앞이면 다음 날과 같은 곳에서 묵는다 */
export function addRest(quote: CustomQuote, at: number): CustomQuote {
    const near = quote.days[at - 1] ?? quote.days[at];
    return near && quote.days.length < MAX_DAYS ? put(quote, at, { course: near.course, d: near.d, rest: true, ...(near.stay ? { stay: near.stay } : {}) }) : quote;
}
/** 여행 일수를 맞춘다. 첫날과 마지막 날은 두고, 마지막 날 앞에서 더하거나 뺀다 */
export function resize(quote: CustomQuote, length: number): CustomQuote {
    const goal = Math.max(1, Math.min(MAX_DAYS, Math.round(length)));
    let next = quote;
    while (next.days.length < goal) next = addRest(next, Math.max(1, next.days.length - 1));
    while (next.days.length > goal) next = removeDay(next, next.days.length > 1 ? next.days.length - 2 : 0);
    return next;
}
/** 시작일을 옮기면 일수를 지키고 종료일이 따라온다 */
export const setStart = (quote: CustomQuote, date: string): CustomQuote => ({ ...quote, start: date || undefined });
/** 종료일을 바꾸면 시작일을 두고 일수가 바뀐다. 시작일이 없으면 일수를 지켜 시작일을 채운다 */
export function setEnd(quote: CustomQuote, date: string): CustomQuote {
    if (!date) return quote;
    if (!quote.start) return { ...quote, start: addDays(date, 1 - quote.days.length) };
    const length = daysBetween(quote.start, date) + 1;
    return length >= 1 && length <= MAX_DAYS ? resize(quote, length) : quote;
}

const priced = (cell: CostCell | null | undefined): cell is CostCell => !!cell && cell.amt.every((amount) => !!amount);
/* ── 넣을 수 있는 항목: 모든 상품 원가에 있는 줄을 하나씩 ── */
export function itemLibrary(data: QuoteCalcData): Map<string, CostLine> {
    const out = new Map<string, CostLine>();
    Object.values(data.sheets).forEach((sheet) => sheet.lines.forEach((line) => {
        if (isAirport(line)) return;
        const key = itemKey(line), found = out.get(key);
        // 금액이 비어 있는 칸은 다른 상품에 적힌 같은 항목의 값을 쓴다
        const pick = (tier: Tier) => [found?.[tier], line[tier]].find(priced) ?? null;
        out.set(key, { ...(found ?? line), economy: pick('economy'), full: pick('full') });
    }));
    return out;
}

/* ── 하루의 원가 줄 ── */
export interface DayItem { key: string; line: CostLine; off: boolean; added?: boolean }
/** 그날 쓸 수 있는 항목. 끈 것(off)도 함께 돌려준다. 마지막 날에는 묵지 않는다 */
export function dayItems(data: QuoteCalcData, quote: CustomQuote, at: number, library: Map<string, CostLine>): DayItem[] {
    const day = quote.days[at], last = at === quote.days.length - 1, seen: Record<string, number> = {};
    const own = (sheetOf(data, day.course)?.lines ?? []).filter((line) => line.d === day.d && !isAirport(line) && (!day.rest || line.cat === '숙박' || line.cat === '식사'));
    const stay = day.stay ? library.get(day.stay) : undefined;
    const lines = [...(stay ? own.filter((line) => line.cat !== '숙박') : own), ...(stay ? [stay] : [])].filter((line) => !last || line.cat !== '숙박');
    // 같은 이름이 하루에 두 번(점심·저녁 현지식)이면 뒤에 번호를 붙여 따로 끈다
    const items: DayItem[] = lines.map((line) => { const name = itemKey(line), n = (seen[name] = (seen[name] ?? 0) + 1), key = n > 1 ? `${name}#${n}` : name; return { key, line, off: !!day.off?.includes(key) }; });
    return [...items, ...(day.add ?? []).flatMap((key) => { const line = library.get(key); return line ? [{ key, line, off: false, added: true }] : []; })];
}
/** 그 상품에 이 등급의 원가가 없으면(풀패키지 전용) 다른 등급의 값을 쓴다 */
const borrowsTier = (data: QuoteCalcData, course: string, tier: Tier) => { const lines = sheetOf(data, course)?.lines; return !!lines?.length && !lines.some((line) => line[tier]); };

/** 상품의 하루 평균 거리로 어림한 이동거리. 일정을 바꾸지 않았으면 상품의 거리 그대로이고, 하루라도 거리를 모르면 null */
export function guessKm(data: QuoteCalcData, quote: CustomQuote): number | null {
    let sum = 0;
    for (const day of quote.days) {
        if (day.rest) continue;
        const km = data.products[day.course]?.km, days = sheetOf(data, day.course)?.days;
        if (!km || !days) return null;
        sum += km / days;
    }
    return Math.round(sum);
}

/** 맞춤 일정을 상품 하나와 원가 시트 하나로 바꾼다 */
export function customSheet(data: QuoteCalcData, quote: CustomQuote): { product: CalcProduct; sheet: CostSheet } | null {
    const base = data.products[quote.course], from = sheetOf(data, quote.course);
    if (!base || !from || !quote.days.length) return null;
    const library = itemLibrary(data), length = quote.days.length, extra = length - from.days;
    const lines = quote.days.flatMap((day, i) => dayItems(data, quote, i, library).filter((item) => !item.off).map(({ line }) => ({
        ...line, d: i + 1, economy: line.economy ?? (borrowsTier(data, day.course, 'economy') ? line.full : null), full: line.full ?? (borrowsTier(data, day.course, 'full') ? line.economy : null),
    })));
    const airport = (d: number, to: number) => from.lines.filter((line) => line.d === d && isAirport(line)).map((line) => ({ ...line, d: to }));
    const km = quote.km ?? guessKm(data, quote), fuelRatio = km != null && base.km ? km / base.km : length / from.days;
    // 가이드·기사는 하루에 한 명씩, 숙박은 하룻밤에 직원 수만큼 늘거나 준다
    const ops = (list: OpsItem[]) => list.map((item): OpsItem => {
        const crew = list.filter((other) => STAFF_NAMES.includes(other.name)).length;
        if (item.name === '유류비') return { ...item, total: item.total * fuelRatio };
        if (!item.base) return { ...item, total: item.total * length / from.days };
        if (item.name === '생수') return { ...item, total: item.total * length / from.days };
        return { ...item, total: Math.max(0, item.total + extra * item.base * (item.name === '가이드·기사 숙박' ? crew : STAFF_NAMES.includes(item.name) ? 1 : 0)) };
    });
    const far = quote.days.some((day) => data.products[day.course]?.far);
    return {
        // 상품에서 따로 정한 ‘가이드가 겸하는 인원’은 그 상품보다 길거나 먼 곳이 섞이면 쓰지 않는다
        product: { ...base, sheet: KEY, far, km: km ?? undefined, soloMax: length > from.days || (far && !base.far) ? undefined : base.soloMax },
        sheet: { title: quote.title, source: quote.course, days: length, lines: [...(quote.noPickup ? [] : airport(1, 1)), ...lines, ...(quote.noDropoff ? [] : airport(from.days, length))], ops: { solo: ops(from.ops.solo), pair: ops(from.ops.pair) } },
    };
}

export interface CustomStep extends PriceStep { /** 기준 상품의 판매가 */ base: number | null; /** 기준 상품의 계산 */ from: PriceStep }
/** 2~6인 맞춤 견적. 기준 상품에 없는 등급이면 null */
export function customSteps(data: QuoteCalcData, quote: CustomQuote, tier: Tier): CustomStep[] | null {
    const made = customSheet(data, quote), from = rawSteps(data, quote.course, tier);
    if (!made || !from) return null;
    const steps = rawSteps({ ...data, sheets: { ...data.sheets, [KEY]: made.sheet }, products: { ...data.products, [KEY]: made.product } }, KEY, tier);
    if (!steps) return null;
    const sold = newPrices(data, quote.course, tier), unit = 10000;
    return steps.map((step, i): CustomStep => {
        const each = step.each * (sold[i] ? sold[i]! / from[i].each : 1);
        const price = data.rules.round === 'up' && !sold[i] ? Math.ceil((each - 0.01) / unit) * unit : Math.round(each / unit) * unit;
        const total = price * data.rules.rate * step.pax, margin = total - step.travel - step.ops - step.reserve;
        return { ...step, each, price, total, margin, rate: margin / (step.travel + step.ops), base: sold[i], from: from[i] };
    });
}
export const customPrices = (data: QuoteCalcData, quote: CustomQuote, tier: Tier): FiveNumbers => customSteps(data, quote, tier)?.map((step) => step.price || null) ?? PAX.map(() => null);

/** 보내기 전에 볼 것 */
export function customNotes(data: QuoteCalcData, quote: CustomQuote): string[] {
    const library = itemLibrary(data), out: string[] = [];
    quote.days.forEach((day, i) => {
        if (!sheetOf(data, day.course)?.lines.some((line) => line.d === day.d)) out.push(`${i + 1}일차는 원가가 없어서 금액에 들어가지 않아요.`);
        else if (i < quote.days.length - 1 && !dayItems(data, quote, i, library).some((item) => item.line.cat === '숙박' && !item.off)) out.push(`${i + 1}일차에 묵을 숙소가 없어요. 숙소를 골라 주세요.`);
    });
    const full = [...new Set(quote.days.map((day) => day.course))].filter((course) => course !== quote.course && borrowsTier(data, course, 'economy'));
    if (full.length && !data.products[quote.course]?.fullOnly) out.push(`${full.join(', ')}은(는) 풀패키지 원가만 있어요. 실속에도 그 값을 썼어요.`);
    return out;
}

/* ── 견적서 만들기로 넘길 코스 ── */
const listed = (value: unknown): string[] => (Array.isArray(value) ? value.map((item) => String(item ?? '')) : []);
const courseDay = (courses: CourseLibrary, day: CustomDay): CourseDay => courses[day.course]?.days?.[day.d - 1] ?? {};
/** 화면에 보여 줄 그날의 이름 */
export function dayTitle(data: QuoteCalcData, courses: CourseLibrary, day: CustomDay): string {
    const places = [...new Set((sheetOf(data, day.course)?.lines ?? []).filter((line) => line.d === day.d && !isAirport(line)).map((line) => line.place))].join(' · ');
    const title = String(courseDay(courses, day).dest ?? '').replace(/<br\s*\/?>/gi, ' ').trim() || places || `${day.d}일차`;
    return day.rest ? `${stayPlace(day) ?? (places.split(' · ').pop() || title)}에서 하루 더` : title;
}
const stayPlace = (day: CustomDay) => day.stay?.split('|')[2];
/** 고른 일정 글과 새 금액을 코스 모양으로 묶는다. 코스 관리에는 저장하지 않는다 */
export function customCourse(data: QuoteCalcData, courses: CourseLibrary, quote: CustomQuote): CourseRecord {
    const base = courses[quote.course] ?? {}, deposit = Number(base.price?.deposit) || data.rules.deposit, items = itemLibrary(data);
    const prices = Object.fromEntries(TIERS.map(({ id }) => [id, customPrices(data, quote, id)])) as Record<Tier, FiveNumbers>;
    const balances = PAX.map((pax, i) => ({ pax, economy: Math.max(0, (prices.economy[i] ?? 0) - deposit), full: Math.max(0, (prices.full[i] ?? 0) - deposit) })).filter((row) => row.economy || row.full);
    const days = quote.days.map((day, i): CourseDay => {
        const { date: _date, ...from } = structuredClone(courseDay(courses, day)), last = i === quote.days.length - 1, stay = day.stay && items.get(day.stay);
        const added = (day.add ?? []).flatMap((key) => { const line = items.get(key); return line && line.cat !== '식사' ? [`${line.place} ${line.name}`] : []; });
        return {
            ...from, d: i + 1, ...(day.rest ? { dest: dayTitle(data, courses, day), move: '', dist: '', items: ['자유 일정', ...added] } : { items: [...listed(from.items), ...added] }),
            ...(last ? { stay: { name: '', tags: [] } } : stay ? { stay: { name: `${stay.place} ${stay.name}`, tags: [] } } : {}),
        };
    });
    return { ...base, nights: lengthText(quote.days.length), base: deposit + (balances[0]?.economy || balances[0]?.full || 0), price: { ...base.price, deposit, balances }, days };
}

/* ── 저장 ── */
export const putCustom = (data: QuoteCalcData, quote: CustomQuote): QuoteCalcData => ({ ...data, customs: [quote, ...(data.customs ?? []).filter((other) => other.id !== quote.id)] });
export const dropCustom = (data: QuoteCalcData, id: string): QuoteCalcData => ({ ...data, customs: (data.customs ?? []).filter((quote) => quote.id !== id) });
