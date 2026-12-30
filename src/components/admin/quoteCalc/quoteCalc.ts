/**
 * 견적산출 계산 — 화면은 pages/AdminQuoteCalc.tsx.
 * 원가·마진율·단가는 관리자만 읽는 자료(kv의 quote_calc, functions/api/admin-quote-calc.ts)에만 둔다.
 * 이 저장소는 공개라 실제 숫자를 코드·테스트·문서에 적지 말 것.
 */
import type { CourseLibrary, CourseRecord } from '../courseLibrary';

export const PAX = [2, 3, 4, 5, 6] as const;
export type Tier = 'economy' | 'full';
export const TIERS: Array<{ id: Tier; label: string }> = [{ id: 'economy', label: '실속' }, { id: 'full', label: '풀패키지' }];
export type FiveNumbers = Array<number | null>;

/** 단가 한 칸. 금액 = 원래 금액(amt) × 지금 단가(unit) ÷ 원래 단가(base) — 원가 시트의 인원 배수를 그대로 지킨다. */
export interface CostCell { unit: number | null; base: number | null; amt: FiveNumbers }
export interface CostLine { d: number; place: string; region: string; cat: string; name: string; economy: CostCell | null; full: CostCell | null }
export interface OpsItem { name: string; unit: number | null; base: number | null; total: number; /** 이 상품만 따로 정한 단가 — 인건비 규칙보다 먼저 */ own?: boolean }
export interface CostSheet { title: string; source: string; days: number; lines: CostLine[]; ops: { solo: OpsItem[]; pair: OpsItem[] } }
export interface MarginRule { id: string; label: string; rate: number; low?: number; high?: number; note?: string }
export interface CalcProduct {
    /** 원가 시트 key. 없으면 원가 없음 */
    sheet: string | null;
    margin: string;
    /** 이 상품만 다른 마진율 */
    marginRate?: number;
    /** 마진율 표에 없는 유형이라 가까운 것을 붙였다 */
    marginGuess?: boolean;
    /** 고비·홉스골처럼 적은 인원에도 기사가 따로 가는 상품 */
    far?: boolean;
    fullOnly?: boolean;
    /** 이 상품에서 가이드가 기사를 겸하는 가장 많은 인원. 있으면 공통 규칙보다 먼저 */
    soloMax?: number;
    /** 승인된 판매가 — 계산보다 먼저 */
    fixed?: Partial<Record<Tier, FiveNumbers>>;
    note?: string;
    /** 원가를 다시 확인하기 전에는 한꺼번에 고르지 않는다 */
    hold?: boolean;
    /** 계산과 달라도 지금 금액을 그대로 두기로 한 상품 */
    keepNow?: boolean;
}
export interface CalcRules {
    rate: number;
    deposit: number;
    round: 'near' | 'up';
    /** 가이드가 기사를 겸하는 가장 많은 인원 */
    soloMax: number;
    farDriver: boolean;
    /** 인건비 규칙(₮). 정한 항목만 모든 상품에 쓰고, 없는 항목은 상품 원가에 적힌 값을 쓴다 */
    staff?: Partial<Record<StaffId, number>>;
    margins: MarginRule[];
    bands: Array<{ people: string; vehicle: string; staff: string; costs: string[][] }>;
    fuel: { routes: string[]; rows: Array<Array<string | number>> };
    special: string[][];
    rooms: string[][];
    floor: string;
    /** [지역, 구분, 항목, 단가] */
    refs: string[][];
}
/** 차종. from~to는 저절로 고르는 인원이고, 없으면 상품에서 직접 고를 때만 쓴다. liters는 100km에 드는 기름(L), 0이면 아직 모름 */
export interface FuelCar { id: string; label: string; from?: number; to?: number; liters: number }
/** 유류비 = 이동거리 × (1 + 여유) × 100km당 기름 ÷ 100 × 기름값 */
export interface FuelPlan {
    /** 1L 값(₮) */
    price: number;
    /** 길을 돌아가거나 근처를 다니는 몫(0.1 = 10%) */
    extra: number;
    cars: FuelCar[];
    /** 두 곳 사이 거리(km). 열쇠는 legKey */
    legs: Record<string, number>;
    /** 원가 시트 key → 일차마다 지나는 곳 */
    routes: Record<string, string[][]>;
    /** 원가 시트 key → 인원과 관계없이 쓸 차종 */
    car?: Record<string, string>;
}
export interface QuoteCalcData { version: 1; rules: CalcRules; fuel?: FuelPlan; sheets: Record<string, CostSheet>; products: Record<string, CalcProduct>; /** 단가가 여러 개여도 그대로 두기로 한 것(mixKey) */ kept?: string[]; /** ‘확인할 것’에서 정한 답(askKey → 그때 본 값). 값이 달라지면 다시 묻는다 */ decided?: Record<string, string>; /** 팝업에서 남긴 의견. waiting이면 답을 고르지 않고 의견만 남긴 것이라 다시 묻지 않는다 */ feedback?: Record<string, Feedback> }
export interface Feedback { title: string; text: string; waiting: boolean }

const isObject = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const isRate = (v: unknown) => typeof v === 'number' && v >= 0 && v < 1;
const isMoney = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isCell = (v: unknown) => v === null || (isObject(v) && Array.isArray(v.amt) && v.amt.length === PAX.length && v.amt.every((n) => n === null || isMoney(n)) && (v.unit === null || isMoney(v.unit)));

/** 저장·불러오기 전에 형식을 확인한다. 숫자가 아닌 값이 섞이면 거절한다. */
export function validQuoteCalc(value: unknown): value is QuoteCalcData {
    if (!isObject(value) || value.version !== 1 || !isObject(value.rules) || !isObject(value.sheets) || !isObject(value.products)) return false;
    const r = value.rules;
    if (!(r.rate > 0 && r.rate < 100) || !isMoney(r.deposit) || !['near', 'up'].includes(r.round) || !Number.isInteger(r.soloMax) || typeof r.farDriver !== 'boolean') return false;
    if (!Array.isArray(r.margins) || !r.margins.every((m: any) => typeof m?.id === 'string' && isRate(m.rate))) return false;
    if (![r.bands, r.special, r.rooms, r.refs, r.fuel?.rows, r.fuel?.routes].every(Array.isArray)) return false;
    if (r.staff !== undefined && !(isObject(r.staff) && Object.values(r.staff).every(isMoney))) return false;
    if (value.fuel !== undefined) {
        const f = value.fuel;
        if (!isObject(f) || !isMoney(f.price) || !isRate(f.extra) || !Array.isArray(f.cars) || !f.cars.every((c: any) => typeof c?.id === 'string' && isMoney(c.liters)) || !isObject(f.legs) || !Object.values(f.legs).every(isMoney)
            || !isObject(f.routes) || !Object.values(f.routes).every((days) => Array.isArray(days) && days.every((stops) => Array.isArray(stops) && stops.every((stop) => typeof stop === 'string')))) return false;
    }
    if (value.kept !== undefined && !(Array.isArray(value.kept) && value.kept.every((k) => typeof k === 'string'))) return false;
    if (value.decided !== undefined && !(isObject(value.decided) && Object.values(value.decided).every((k) => typeof k === 'string'))) return false;
    if (value.feedback !== undefined && !(isObject(value.feedback) && Object.values(value.feedback).every((f) => typeof f?.title === 'string' && typeof f.text === 'string' && typeof f.waiting === 'boolean'))) return false;
    return Object.values(value.sheets).every((s: any) => Array.isArray(s?.lines) && s.lines.every((l: any) => isCell(l.economy) && isCell(l.full))
            && [s.ops?.solo, s.ops?.pair].every((list) => Array.isArray(list) && list.every((i: any) => isMoney(i.total))))
        && Object.values(value.products).every((p: any) => (p?.sheet === null || !!value.sheets[p?.sheet]) && (p.marginRate === undefined || isRate(p.marginRate)) && (p.soloMax === undefined || Number.isInteger(p.soloMax)));
}

/* ── 계산 ── */
export const cellAmount = (cell: CostCell | null, index: number): number => {
    const amount = cell?.amt[index];
    if (!cell || amount == null) return 0;
    return cell.base && cell.unit != null ? amount * cell.unit / cell.base : amount;
};
/** 묵는 줄의 방 수: 호텔은 2인 1실, 게르는 4인 1실 */
export const roomsOf = (line: Pick<CostLine, 'cat' | 'name'>, pax: number) => (line.cat !== '숙박' ? 0 : /게르/.test(line.name) ? Math.ceil(pax / 4) : /호텔/.test(line.name) ? Math.ceil(pax / 2) : 0);
/** 원가 한 줄의 금액. 게르는 1인 단가 × 인원, 호텔은 방 단가 × 방 수(3인은 2실)이고, 나머지는 원가 시트의 인원 배수를 따른다(2026-12-30 오너 규칙) */
export function lineAmount(line: CostLine, tier: Tier, index: number): number {
    const cell = line[tier], pax = PAX[index], rooms = roomsOf(line, pax);
    if (!cell || cell.unit == null || !rooms) return cellAmount(cell, index);
    return cell.unit * (/게르/.test(line.name) ? pax : rooms);
}
export const opsTotal = (item: OpsItem) => (item.base && item.unit != null ? item.total * item.unit / item.base : item.total);

export const marginRule = (data: QuoteCalcData, product: CalcProduct) => data.rules.margins.find((m) => m.id === product.margin);
export const marginOf = (data: QuoteCalcData, product: CalcProduct) => product.marginRate ?? marginRule(data, product)?.rate ?? 0;
/** 가이드가 기사를 겸하는가 */
export const isSolo = (rules: CalcRules, product: CalcProduct, pax: number, days: number) => (product.soloMax !== undefined ? pax <= product.soloMax : pax <= rules.soloMax && !(rules.farDriver && product.far)
    // 4인은 중앙몽골 4박 5일까지만 겸한다. 더 긴 일정과 트레킹은 기사가 따로 간다(2026-12-30 오너 규칙)
    && (pax < 4 || (days <= 5 && product.margin !== 'trek')));

/* ── 인건비 ── */
export type StaffId = 'gDrive' | 'gPro' | 'gAssist' | 'gMountain' | 'dSmall' | 'dMid' | 'dLarge' | 'sStay' | 'sWater';
export const STAFF: Array<{ title: string; items: Array<{ id: StaffId; label: string; per: string }> }> = [
    { title: '가이드', items: [{ id: 'gDrive', label: '가이딩드라이브', per: '1일, 가이드가 운전까지' }, { id: 'gPro', label: '전문가이드', per: '1일' }, { id: 'gAssist', label: '보조가이드', per: '1일, 트레킹은 박 + 1일' }, { id: 'gMountain', label: '산악가이드', per: '1일, 트레킹 상품' }] },
    { title: '기사', items: [{ id: 'dSmall', label: '소형기사', per: '1일, 2~3인' }, { id: 'dMid', label: '중형기사', per: '1일, 4~10인' }, { id: 'dLarge', label: '대형기사', per: '1일, 10~45인' }] },
    { title: '직원 숙박', items: [{ id: 'sStay', label: '직원숙박료', per: '1명 1박' }] },
    { title: '기타 비용', items: [{ id: 'sWater', label: '팀생수', per: '1병. (투어 인원 + 직원) × 투어 일수' }] },
];
function staffOf(product: CalcProduct, item: OpsItem, pax: number): StaffId | null {
    if (item.name === '가이드 겸 기사' || item.name === '가이드') return product.margin === 'trek' ? 'gMountain' : item.name === '가이드' ? 'gPro' : 'gDrive';
    if (item.name === '기사') return pax < 4 ? 'dSmall' : pax <= 10 ? 'dMid' : 'dLarge';
    return item.name === '보조가이드' ? 'gAssist' : item.name === '가이드·기사 숙박' ? 'sStay' : item.name === '생수' ? 'sWater' : null;
}

/* ── 유류비 ── */
export const legKey = (a: string, b: string) => [a, b].sort().join('|');
/** 일정 순서대로 이어지는 두 곳. 머무는 날(같은 곳)은 뺀다 */
export function routeLegs(route: string[][] | undefined): string[] {
    const stops = (route ?? []).flat().filter((stop, i, all) => stop && stop !== all[i - 1]);
    return stops.slice(1).map((stop, i) => legKey(stops[i], stop));
}
/** 투어의 이동거리. 거리를 모르는 구간이 있으면 missing에 담는다 */
export function routeKm(plan: FuelPlan | undefined, key: string): { km: number; missing: string[]; legs: number } {
    const legs = routeLegs(plan?.routes[key]);
    return { km: legs.reduce((sum, leg) => sum + (plan?.legs[leg] ?? 0), 0), missing: [...new Set(legs.filter((leg) => !plan?.legs[leg]))], legs: legs.length };
}
export const carFor = (plan: FuelPlan, key: string, pax: number) => plan.cars.find((car) => car.id === plan.car?.[key]) ?? plan.cars.find((car) => car.from != null && pax >= car.from && pax <= (car.to ?? Infinity));
/** 거리·연비·기름값이 모두 있을 때만 유류비를 돌려준다. 하나라도 없으면 null이고 상품에 적힌 유류비를 그대로 쓴다 */
export function fuelCost(plan: FuelPlan | undefined, key: string, car: FuelCar | undefined): number | null {
    const { km, missing, legs } = routeKm(plan, key);
    return !plan?.price || !car?.liters || !legs || missing.length ? null : Math.round(km * (1 + plan.extra) * car.liters / 100 * plan.price);
}
export const isFuel = (item: OpsItem) => item.name === '유류비';
/** 모든 투어에서 한 번이라도 지나는 구간과, 그 구간을 지나는 상품 수 */
export function fuelLegs(data: QuoteCalcData): Array<{ key: string; products: number }> {
    const count = new Map<string, number>();
    Object.values(data.products).forEach((product) => new Set(routeLegs(product.sheet ? data.fuel?.routes[product.sheet] : undefined)).forEach((leg) => count.set(leg, (count.get(leg) ?? 0) + 1)));
    return [...count].map(([key, products]) => ({ key, products })).sort((a, b) => b.products - a.products || a.key.localeCompare(b.key, 'ko'));
}
export const setFuel = (data: QuoteCalcData, patch: Partial<FuelPlan>): QuoteCalcData => (data.fuel ? { ...data, fuel: { ...data.fuel, ...patch } } : data);

/** 함께 가는 직원 수: 인건비 줄 하나가 한 명 */
const crewOf = (items: OpsItem[]) => items.filter((item) => ['가이드 겸 기사', '가이드', '기사', '보조가이드'].includes(item.name)).length;
/** 그 인원에 드는 운영비 줄. 한쪽 구간만 적힌 시트는 있는 쪽을 쓰고, 인건비 규칙이 있으면 그 단가로 바꾼다 */
export function opsFor(data: QuoteCalcData, product: CalcProduct, sheet: CostSheet, pax: number): { band: 'solo' | 'pair'; items: OpsItem[] } {
    const first = isSolo(data.rules, product, pax, sheet.days) ? 'solo' : 'pair', band = sheet.ops[first].length ? first : first === 'solo' ? 'pair' : 'solo';
    return { band, items: sheet.ops[band].map((item) => {
        if (isFuel(item) && !item.own && product.sheet && data.fuel) {
            const total = fuelCost(data.fuel, product.sheet, carFor(data.fuel, product.sheet, pax));
            return total == null ? item : { ...item, unit: null, base: null, total };
        }
        const id = staffOf(product, item, pax), unit = id && data.rules.staff?.[id];
        if (id === 'sWater') {
            // 생수는 1인 하루 1병: 1병 값 × (투어 인원 + 직원) × 투어 일수
            const bottle = item.own ? item.unit : unit;
            return bottle == null ? item : { ...item, unit: bottle, base: bottle, total: bottle * (pax + crewOf(sheet.ops[band])) * sheet.days };
        }
        return unit == null || item.own || !item.base ? item : { ...item, unit };
    }) };
}
/** 지금 계산에 쓰는 인건비 값들. 여러 개면 상품마다 다르다는 뜻이다 */
export function staffInUse(data: QuoteCalcData): Record<StaffId, { values: number[]; own: string[] }> {
    const out = Object.fromEntries(STAFF.flatMap((group) => group.items.map(({ id }) => [id, { values: [], own: [] }]))) as unknown as Record<StaffId, { values: number[]; own: string[] }>;
    Object.entries(data.products).forEach(([name, product]) => { const sheet = product.sheet && data.sheets[product.sheet]; if (sheet) PAX.forEach((pax) => opsFor(data, product, sheet, pax).items.forEach((item) => {
        const id = staffOf(product, item, pax); if (!id) return;
        // 1병 값을 정하기 전에는 상품에 총액만 적혀 있어 견줄 단가가 없다
        const value = id === 'sWater' && data.rules.staff?.sWater == null ? null : item.unit, use = out[id];
        if (item.own) { if (!use.own.includes(name)) use.own.push(name); } else if (value != null && !use.values.includes(value)) use.values.push(value);
    })); });
    Object.values(out).forEach((use) => use.values.sort((a, b) => a - b));
    return out;
}

export interface PriceStep {
    pax: number;
    solo: boolean;
    /** 항목별 원가(₮) — 구성 막대 */
    parts: Array<{ cat: string; amount: number }>;
    travel: number;
    ops: number;
    margin: number;
    total: number;
    /** 반올림 전 1인(원) */
    each: number;
    /** 규칙으로 계산한 1인 판매가(원) */
    calculated: number;
    /** 실제로 쓸 1인 판매가: 확정가가 있으면 확정가 */
    price: number;
    fixed: boolean;
}
const CATS = ['숙박', '식사', '입장', '활동', '이동'];

export function priceSteps(data: QuoteCalcData, name: string, tier: Tier): PriceStep[] | null {
    const product = data.products[name];
    const sheet = product?.sheet ? data.sheets[product.sheet] : undefined;
    if (!product || !sheet || (tier === 'economy' && product.fullOnly) || !sheet.lines.some((line) => line[tier])) return null;
    const { rules } = data, rate = marginOf(data, product), unit = 10000;
    return PAX.map((pax, index) => {
        const solo = isSolo(rules, product, pax, sheet.days);
        const parts = CATS.map((cat) => ({ cat, amount: sheet.lines.filter((line) => line.cat === cat).reduce((sum, line) => sum + lineAmount(line, tier, index), 0) }));
        const travel = parts.reduce((sum, part) => sum + part.amount, 0);
        const { items } = opsFor(data, product, sheet, pax);
        const ops = items.reduce((sum, item) => sum + opsTotal(item), 0);
        const margin = (travel + ops) * rate, total = travel + ops + margin, each = total / rules.rate / pax;
        const calculated = rules.round === 'up' ? Math.ceil((each - 0.01) / unit) * unit : Math.round(each / unit) * unit;
        const approved = product.fixed?.[tier]?.[index];
        return { pax, solo, parts, travel, ops, margin, total, each, calculated, price: approved || calculated, fixed: !!approved };
    });
}

/** 상품의 새 판매가. 원가가 없으면 확정가만, 둘 다 없으면 null. */
export function newPrices(data: QuoteCalcData, name: string, tier: Tier): FiveNumbers {
    const steps = priceSteps(data, name, tier);
    if (steps) return steps.map((step) => step.price || null);
    return PAX.map((_, index) => data.products[name]?.fixed?.[tier]?.[index] ?? null);
}

/* ── 코스 관리의 금액 ── */
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
/** 코스에 저장된 1인 총액(예약금 + 잔금). 0원·없는 칸은 null */
export function coursePrices(course: CourseRecord | undefined, tier: Tier): FiveNumbers {
    const deposit = num(course?.price?.deposit), balances = course?.price?.balances ?? [];
    return PAX.map((pax) => {
        const row = balances.find((b) => num(b.pax) === pax);
        const balance = num(tier === 'economy' ? row?.economy ?? row?.amount : row?.full ?? row?.amount);
        return balance > 0 ? deposit + balance : null;
    });
}
export const diffs = (now: FiveNumbers, next: FiveNumbers) => PAX.map((_, i) => (next[i] === null ? null : next[i]! - (now[i] ?? 0)));

/** 새 1인 총액을 코스에 넣는다. 예약금은 코스의 것을 지키고 잔금만 바꾸며, null인 칸과 2~6인 밖의 줄은 그대로 둔다. */
export function applyPrices(course: CourseRecord, economy: FiveNumbers, full: FiveNumbers): CourseRecord {
    const deposit = num(course.price?.deposit);
    const rows = (course.price?.balances ?? []).map((row) => ({ ...row }));
    PAX.forEach((pax, index) => {
        if (economy[index] === null && full[index] === null) return;
        let row = rows.find((b) => num(b.pax) === pax);
        if (!row) { row = { pax, economy: 0, full: 0 }; rows.push(row); }
        if (economy[index] !== null) row.economy = Math.max(0, economy[index]! - deposit);
        if (full[index] !== null) row.full = Math.max(0, full[index]! - deposit);
    });
    const balances = rows.sort((a, b) => num(a.pax) - num(b.pax));
    return { ...course, base: balances.length ? deposit + (num(balances[0].economy) || num(balances[0].full)) : num(course.base), price: { ...course.price, deposit, balances } };
}

export type RowState = 'same' | 'changed' | 'hold' | 'kept' | 'nocost' | 'missing';
export interface CalcRow { name: string; course: CourseRecord; product?: CalcProduct; now: Record<Tier, FiveNumbers>; next: Record<Tier, FiveNumbers>; changes: number; state: RowState }
export function calcRows(data: QuoteCalcData, courses: CourseLibrary): CalcRow[] {
    return Object.entries(courses).map(([name, course]) => {
        const product = data.products[name];
        const now = { economy: coursePrices(course, 'economy'), full: coursePrices(course, 'full') };
        const next = { economy: newPrices(data, name, 'economy'), full: newPrices(data, name, 'full') };
        const changes = TIERS.reduce((sum, { id }) => sum + diffs(now[id], next[id]).filter((d) => d).length, 0);
        const empty = [...next.economy, ...next.full].every((v) => v === null);
        return { name, course, product, now, next, changes, state: empty ? (product ? 'nocost' : 'missing') : !changes ? 'same' : product?.hold ? 'hold' : product?.keepNow ? 'kept' : 'changed' } as CalcRow;
    });
}

/** 이름에 일정이 없는 상품은 ‘(7박 8일)’을 붙여 보여 준다 */
export const nameWithDays = (name: string, course: CourseRecord | undefined) => (!course?.nights || name.replace(/\s/g, '').includes(course.nights.replace(/\s/g, '')) ? name : `${name} (${course.nights})`);

/* ── 고치기(원본을 바꾸지 않고 새 자료를 돌려준다) ── */
export const setRules = (data: QuoteCalcData, patch: Partial<CalcRules>): QuoteCalcData => ({ ...data, rules: { ...data.rules, ...patch } });
export const setProduct = (data: QuoteCalcData, name: string, patch: Partial<CalcProduct>): QuoteCalcData => ({ ...data, products: { ...data.products, [name]: { ...data.products[name], ...patch } } });
export const setSheet = (data: QuoteCalcData, key: string, sheet: CostSheet): QuoteCalcData => ({ ...data, sheets: { ...data.sheets, [key]: sheet } });
const set = (sheet: CostSheet, index: number, tier: Tier, change: (cell: CostCell) => CostCell): CostSheet => ({
    ...sheet, lines: sheet.lines.map((line, i) => (i === index && line[tier] ? { ...line, [tier]: change(line[tier]!) } : line)),
});
export const setLineUnit = (sheet: CostSheet, index: number, tier: Tier, unit: number): CostSheet => set(sheet, index, tier, (cell) => ({ ...cell, unit }));
/** 숙박을 한 사람 몫만 적은 줄(인원이 늘어도 금액이 같음) — 1인 단가인데 인원을 곱하지 않은 것 */
export const isOnePersonOnly = (line: CostLine, tier: Tier) => line.cat === '숙박' && !roomsOf(line, 2) && !!line[tier]?.unit && line[tier]!.amt.slice(1).filter((amount) => amount === line[tier]!.base).length > 1;
export const multiplyByPax = (sheet: CostSheet, index: number, tier: Tier): CostSheet =>
    set(sheet, index, tier, (cell) => ({ ...cell, amt: PAX.map((pax) => pax * cell.base!) }));
/** 이 상품만 다른 운영비 단가. shown은 지금 화면에 보이는(규칙이 적용된) 줄 */
export const setOpsUnit = (sheet: CostSheet, band: 'solo' | 'pair', index: number, shown: OpsItem, unit: number): CostSheet => ({
    ...sheet, ops: { ...sheet.ops, [band]: sheet.ops[band].map((item, i) => (i === index ? { ...shown, unit, own: true } : item)) },
});

/* ── 단가표: 상품 원가에 들어 있는 같은 단가를 한 줄로 ── */
export interface UnitPrice { tier: Tier; unit: number; products: string[] }
export interface UnitRow { place: string; region: string; cat: string; name: string; prices: UnitPrice[] }
export function unitRows(data: QuoteCalcData): UnitRow[] {
    const rows = new Map<string, UnitRow>();
    Object.entries(data.sheets).forEach(([key, sheet]) => {
        const users = Object.keys(data.products).filter((name) => data.products[name].sheet === key);
        sheet.lines.forEach((line) => TIERS.forEach(({ id }) => {
            const unit = line[id]?.unit;
            if (!unit) return;
            const rowKey = [line.place, line.cat, line.name].join('|');
            if (!rows.has(rowKey)) rows.set(rowKey, { place: line.place, region: line.region, cat: line.cat, name: line.name, prices: [] });
            const { prices } = rows.get(rowKey)!;
            let price = prices.find((p) => p.tier === id && p.unit === unit);
            if (!price) { price = { tier: id, unit, products: [] }; prices.push(price); }
            users.forEach((name) => { if (!price!.products.includes(name)) price!.products.push(name); });
        }));
    });
    rows.forEach((row) => row.prices.sort((a, b) => a.unit - b.unit));
    return [...rows.values()];
}
/** 같은 곳·같은 항목의 같은 단가를 모든 상품에서 한 번에 바꾼다. */
export function changeUnit(data: QuoteCalcData, row: Pick<UnitRow, 'place' | 'cat' | 'name'>, tier: Tier, from: number, to: number): QuoteCalcData {
    const sheets = Object.fromEntries(Object.entries(data.sheets).map(([key, sheet]) => [key, {
        ...sheet,
        lines: sheet.lines.map((line) => (line.place === row.place && line.cat === row.cat && line.name === row.name && line[tier]?.unit === from
            ? { ...line, [tier]: { ...line[tier]!, unit: to } } : line)),
    }]));
    return { ...data, sheets };
}

/* ── 같은 곳·같은 항목인데 상품마다 단가가 다른 것 ── */
export interface UnitMix { key: string; row: UnitRow; prices: UnitPrice[] }
const REGION_ORDER = ['테를지', '울란바타르', '중앙몽골', '남고비', '홉스골'];
const CAT_ORDER = ['숙박', '식사', '입장', '활동', '이동'];
/** 하나씩 맞출 목록. ‘그대로 두기’로 정한 것은 단가가 달라질 때만 다시 나온다. */
export const mixFeedbackKey = (tier: Tier, key: string) => `mix:${tier}:${key}`;
export function unitMixes(data: QuoteCalcData, tier: Tier): UnitMix[] {
    return unitRows(data).map((row) => {
        const prices = row.prices.filter((price) => price.tier === tier);
        return { key: [tier, row.place, row.cat, row.name, ...prices.map((p) => p.unit)].join('|'), row, prices };
    }).filter((mix) => mix.prices.length > 1 && !data.kept?.includes(mix.key))
        .sort((a, b) => CAT_ORDER.indexOf(a.row.cat) - CAT_ORDER.indexOf(b.row.cat) || REGION_ORDER.indexOf(a.row.region) - REGION_ORDER.indexOf(b.row.region) || a.row.place.localeCompare(b.row.place, 'ko'));
}
export const settleMix = (data: QuoteCalcData, mix: UnitMix, to: number): QuoteCalcData =>
    mix.prices.reduce((next, price) => (price.unit === to ? next : changeUnit(next, mix.row, price.tier, price.unit, to)), data);
export const keepMix = (data: QuoteCalcData, mix: UnitMix): QuoteCalcData => ({ ...data, kept: [...(data.kept ?? []), mix.key] });
/** 규칙표에서 이 항목에 맞는 기준 단가(실속이면 풀패키지·VIP 줄은 뺀다) */
export function mixRefs(data: QuoteCalcData, { row }: UnitMix, tier: Tier): string[][] {
    const group = row.cat === '숙박' || row.cat === '식사' ? row.cat : '입장·활동';
    const other = tier === 'economy' ? /\(풀|고급|미니하우스|VIP|사우나|롯지/ : /\((실속)[,)]|일반게르|VIP|사우나|롯지/;
    const words = row.name.split(/[\s()]+/).filter((word) => word.length > 1 && !/^\d/.test(word));
    const list = data.rules.refs.filter(([region, cat, name]) => region === row.region && cat === group && !other.test(name));
    const here = row.place === row.region ? list : list.filter(([, , name]) => name.includes(row.place.split(' ')[0]));
    const same = here.filter(([, , name]) => words.some((word) => name.includes(word)));
    return same.length ? same : row.cat === '숙박' && row.place !== row.region ? here : [];
}

/* ── 확인할 것 ── */
/** ask = 무엇을 보면 되는지, guide = [이럴 때, 이렇게] */
export interface CalcCheck { id: string; title: string; description: string; ask: string; guide: Array<[string, string]>; items: Array<{ name: string; text: string }> }
export const man = (value: number) => (value / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const tierName = (id: Tier) => TIERS.find((t) => t.id === id)!.label;

const CHECK_GUIDE: Record<string, Pick<CalcCheck, 'description' | 'ask' | 'guide'>> = {
    typo: { description: '코스 관리의 지금 금액과 새 금액이 30% 넘게 달라요.', ask: '지금 금액이 잘못 적힌 것인지, 일부러 정한 금액인지 봐 주세요.',
        guide: [['잘못 적혔다면', '상품을 열어 ‘코스 관리에 반영’을 누르면 새 금액으로 바뀌어요.'], ['일부러 정했다면', '반영하지 않으면 지금 금액이 그대로 있어요.']] },
    fixed: { description: '승인한 금액이 코스 관리에 아직 들어가지 않았어요.', ask: '승인가가 지금도 맞는 금액인지 봐 주세요.',
        guide: [['맞다면', '상품을 열어 ‘코스 관리에 반영’을 누르면 승인가로 바뀌어요.'], ['바뀌었다면', '상품 안에서 ‘승인가 대신 계산한 금액 쓰기’를 누른 뒤 반영해요.']] },
    fixedcalc: { description: '승인가와 규칙으로 계산한 금액이 3만원 넘게 달라요. 지금은 승인가를 써요.', ask: '승인가와 계산한 금액 중 어느 쪽으로 팔지 정해 주세요.',
        guide: [['승인가로 판다면', '그대로 두면 돼요.'], ['계산값으로 판다면', '상품 안에서 ‘승인가 대신 계산한 금액 쓰기’를 눌러요.']] },
    cheaper: { description: '코스 관리에 저장된 지금 금액이에요. 보통은 풀패키지가 더 비싸야 해요.', ask: '두 금액 중 어느 쪽이 잘못됐는지 봐 주세요.',
        guide: [['새 금액이 맞다면', '상품을 열어 실속과 풀패키지의 새 금액을 견줘 본 뒤 반영해요.'], ['지금 금액이 맞다면', '반영하지 않으면 그대로 있어요.']] },
    inversion: { description: '가이드와 기사가 따로 가기 시작하는 인원에서 운영비가 늘어 생겨요.', ask: '한 명 더 왔는데 1인 금액이 비싸져도 괜찮은지 봐 주세요.',
        guide: [['괜찮다면', '그대로 두면 돼요.'], ['어색하다면', '‘계산 규칙’에서 가이드 겸 기사 인원을 바꾸거나, 상품의 마진율을 고쳐요.']] },
    sheet: { description: '계산은 되지만 상품 일정과 원가가 서로 맞지 않아요.', ask: '상품마다 적힌 내용을 읽고, 원가가 실제 일정과 맞는지 봐 주세요.',
        guide: [['단가만 다르다면', '상품 안 ‘일자별 원가’와 ‘운영비’에서 고치면 바로 다시 계산돼요.'], ['일정이 다르다면', '맞는 원가가 들어갈 때까지 반영하지 마세요.']] },
    oneperson: { description: '인원이 늘어도 숙박비가 같아서 원가가 낮게 잡혔을 수 있어요.', ask: '적힌 숙박비가 한 사람 값인지, 방 전체 값인지 봐 주세요.',
        guide: [['한 사람 값이라면', '상품 안 그 숙소 줄에서 ‘인원수 곱하기’를 눌러요. 금액이 올라가요.'], ['방 전체 값이라면', '그대로 두면 돼요.']] },
    rate: { description: '규칙의 마진율 표에 없는 유형이라 가까운 유형의 마진율을 붙였어요.', ask: '상품 옆에 적힌 마진율로 팔아도 되는지 봐 주세요.',
        guide: [['괜찮다면', '그대로 두면 돼요.'], ['다르게 받는다면', '상품을 열어 오른쪽 ‘마진율’ 숫자를 고쳐요.']] },
    nocost: { description: '원가가 없어 계산하지 못했어요. 지금 금액은 그대로 있어요.', ask: '이 상품을 계속 팔지 봐 주세요.',
        guide: [['계속 판다면', '상품을 열어 비슷한 상품의 원가를 가져온 뒤 단가를 고쳐요.'], ['팔지 않는다면', '그대로 두면 돼요.']] },
};

/* 확인할 것에 답하기 — 원가를 먼저 정하고 금액은 맨 뒤에 묻는다 */
export type AskKind = 'oneperson' | 'nocost' | 'sheet' | 'rate' | 'driver' | 'fixedcalc' | 'price';
/** seen: 답할 때 본 값. names: 함께 묻는 상품 */
export interface CalcAsk { key: string; kind: AskKind; names: string[]; seen: Record<string, string> }
const PRICE_CHECKS = ['typo', 'fixed', 'cheaper'];
const askKey = (kind: AskKind, name = '') => `${kind}:${name}`;
const onePersonLines = (data: QuoteCalcData, row: CalcRow) => (row.product?.sheet ? data.sheets[row.product.sheet].lines : []).map((line, index) => ({ line, index })).filter(({ line }) => isOnePersonOnly(line, 'economy') || isOnePersonOnly(line, 'full'));
/** 지금 그 상품에서 봐야 하는 값. 답한 뒤 이 값이 달라지면 다시 묻는다 */
function seenNow(data: QuoteCalcData, row: CalcRow, kind: AskKind): string {
    if (kind === 'price') return JSON.stringify([row.now, row.next]);
    if (kind === 'fixedcalc') return JSON.stringify(TIERS.map(({ id }) => priceSteps(data, row.name, id)?.map((s) => [s.price, s.calculated])));
    if (kind === 'oneperson') return JSON.stringify(onePersonLines(data, row).map(({ line }) => [line.economy, line.full]));
    if (kind === 'rate') return String(row.product ? marginOf(data, row.product) : '');
    return row.product?.note ?? '';
}
const HOLD = 'hold:';
const answered = (data: QuoteCalcData, row: CalcRow, kind: AskKind) => data.decided?.[askKey(kind, row.name)] === seenNow(data, row, kind);
const heldBack = (data: QuoteCalcData, row: CalcRow) => data.decided?.[askKey('sheet', row.name)] === HOLD + seenNow(data, row, 'sheet');
const driverSeen = (data: QuoteCalcData) => String(data.rules.soloMax);
/** 승인가와 계산한 금액이 3만원 넘게 다른 인원 */
export const fixedGaps = (data: QuoteCalcData, name: string, tier: Tier) => (priceSteps(data, name, tier) ?? []).filter((s) => s.fixed && Math.abs(s.price - s.calculated) > 30000);

export function calcAsks(data: QuoteCalcData, rows: CalcRow[]): CalcAsk[] {
    const checks = calcChecks(data, rows);
    const inCheck = (...ids: string[]) => rows.filter((row) => checks.some((check) => ids.includes(check.id) && check.items.some((item) => item.name === row.name)));
    const one = (kind: AskKind, list: CalcRow[]): CalcAsk[] => list.map((row) => ({ key: askKey(kind, row.name), kind, names: [row.name], seen: { [askKey(kind, row.name)]: seenNow(data, row, kind) } }));
    const rates = new Map<string, CalcRow[]>();
    inCheck('rate').forEach((row) => rates.set(row.product!.margin, [...(rates.get(row.product!.margin) ?? []), row]));
    return [
        ...one('oneperson', inCheck('oneperson')), ...one('nocost', inCheck('nocost')), ...one('sheet', inCheck('sheet').filter((row) => !heldBack(data, row))),
        ...[...rates].map(([margin, list]): CalcAsk => ({ key: askKey('rate', margin), kind: 'rate', names: list.map((row) => row.name), seen: {} })),
        ...(checks.some((check) => check.id === 'inversion') ? [{ key: askKey('driver'), kind: 'driver', names: inCheck('inversion').map((row) => row.name), seen: { [askKey('driver')]: driverSeen(data) } } as CalcAsk] : []),
        ...one('fixedcalc', inCheck('fixedcalc')),
        // 원가를 고칠 때까지 두기로 한 상품은 금액을 묻지 않는다
        ...one('price', inCheck(...PRICE_CHECKS).filter((row) => !row.product?.hold)),
    ].filter((ask) => !data.feedback?.[ask.key]?.waiting);
}
const decide = (data: QuoteCalcData, seen: Record<string, string>): QuoteCalcData => ({ ...data, decided: { ...data.decided, ...seen } });
/** 의견을 남긴다. 빈 글이면 그대로 */
export const leaveFeedback = (data: QuoteCalcData, key: string, title: string, text: string, waiting: boolean): QuoteCalcData =>
    (text.trim() ? { ...data, feedback: { ...data.feedback, [key]: { title, text: text.trim(), waiting } } } : data);
export function removeFeedback(data: QuoteCalcData, key: string): QuoteCalcData {
    const feedback = { ...data.feedback }; delete feedback[key];
    return { ...data, feedback };
}
/** 지금 값이 맞다고 답한다 */
export const answerAsk = (data: QuoteCalcData, ask: CalcAsk): QuoteCalcData => decide(data, ask.seen);
/** 원가가 맞다(true) / 고칠 때까지 반영하지 않는다(false) */
export function answerSheet(data: QuoteCalcData, name: string, ok: boolean): QuoteCalcData {
    const note = data.products[name].note ?? '';
    return decide(setProduct(data, name, { hold: !ok }), { [askKey('sheet', name)]: ok ? note : HOLD + note });
}
export function answerRates(data: QuoteCalcData, rates: Record<string, number>): QuoteCalcData {
    return Object.entries(rates).reduce((next, [name, rate]) => {
        const base = marginRule(next, next.products[name])?.rate;
        return decide(setProduct(next, name, { marginRate: rate === base ? undefined : rate }), { [askKey('rate', name)]: String(rate) });
    }, data);
}
export const answerDriver = (data: QuoteCalcData, soloMax: number): QuoteCalcData => decide(setRules(data, { soloMax }), { [askKey('driver')]: String(soloMax) });
/** 한 사람 몫만 적힌 숙박에 모두 인원수를 곱한다 */
export function multiplyOnePerson(data: QuoteCalcData, name: string): QuoteCalcData {
    const key = data.products[name].sheet!;
    const sheet = data.sheets[key].lines.reduce((now, line, index) => TIERS.reduce((next, { id }) => (isOnePersonOnly(line, id) ? multiplyByPax(next, index, id) : next), now), data.sheets[key]);
    return setSheet(data, key, sheet);
}
/** 승인가를 풀고 계산한 금액을 쓴다. 차이가 큰 등급만 */
export const releaseFixed = (data: QuoteCalcData, name: string): QuoteCalcData => {
    const fixed = { ...data.products[name].fixed };
    TIERS.forEach(({ id }) => { if (fixedGaps(data, name, id).length) delete fixed[id]; });
    return setProduct(data, name, { fixed });
};
/** 승인가와 계산값 중 팔 금액을 골랐으면 새 금액으로 바꿀지는 다시 묻지 않는다 */
export function answerSelling(data: QuoteCalcData, row: CalcRow): QuoteCalcData {
    const [after] = calcRows(data, { [row.name]: row.course });
    return decide(data, { [askKey('price', row.name)]: seenNow(data, after, 'price') });
}
/** 비슷한 상품의 원가를 가져온다. 일정에 맞게 고치기 전에는 반영하지 않는다 */
export function borrowSheet(data: QuoteCalcData, name: string, fromName: string): QuoteCalcData {
    const from = data.products[fromName], key = `own_${name}`, own = data.products[name];
    const route = data.fuel?.routes[from.sheet!], routed = data.fuel && route ? setFuel(data, { routes: { ...data.fuel.routes, [key]: route } }) : data;
    const next = setSheet(routed, key, { ...structuredClone(data.sheets[from.sheet!]), title: name });
    return answerSheet(setProduct(next, name, { sheet: key, margin: own?.margin ?? from.margin, far: own?.far ?? from.far, note: `‘${fromName}’의 원가를 가져왔어요. 이 상품 일정에 맞게 고친 뒤 반영하세요.` }), name, false);
}

export function calcChecks(data: QuoteCalcData, rows: CalcRow[]): CalcCheck[] {
    const check = (id: string, title: string, items: CalcCheck['items']): CalcCheck => ({ id, title, ...CHECK_GUIDE[id], items });
    /** 이미 답한 상품은 뺀다 */
    const open = (kind: AskKind) => rows.filter((row) => !answered(data, row, kind) && !(kind === 'price' && row.product?.keepNow));
    const each = (list: CalcRow[], make: (row: CalcRow, tier: Tier) => string | null) => list.flatMap((row) => TIERS.flatMap(({ id }) => { const text = make(row, id); return text ? [{ name: row.name, text }] : []; }));
    return [
        check('typo', '지금 금액과 차이가 커요', each(open('price'), (row, id) => {
            const at = PAX.flatMap((pax, i) => { const now = row.now[id][i], next = row.next[id][i]; return now && next && Math.abs(next - now) / next > 0.3 ? [`${pax}인 지금 ${man(now)}만, 새 금액 ${man(next)}만`] : []; });
            return at.length ? `${tierName(id)} ${at.join(' / ')}` : null;
        })),
        check('fixed', '승인한 판매가와 지금 금액이 달라요', each(open('price'), (row, id) => {
            const approved = row.product?.fixed?.[id];
            const at = approved ? PAX.flatMap((pax, i) => (approved[i] && row.now[id][i] !== approved[i] ? [`${pax}인 지금 ${row.now[id][i] ? `${man(row.now[id][i]!)}만` : '없음'}, 승인가 ${man(approved[i]!)}만`] : [])) : [];
            return at.length ? `${tierName(id)} ${at.join(' / ')}` : null;
        })),
        check('fixedcalc', '승인한 판매가와 계산한 금액이 달라요', each(open('fixedcalc'), (row, id) => {
            const gap = (s: PriceStep) => Math.abs(s.price - s.calculated);
            const at = fixedGaps(data, row.name, id).sort((a, b) => gap(b) - gap(a));
            return at.length ? `${tierName(id)} ${at[0].pax}인 승인가 ${man(at[0].price)}만, 계산 ${man(at[0].calculated)}만${at.length > 1 ? ` 외 ${at.length - 1}칸` : ''}` : null;
        })),
        check('cheaper', '지금 풀패키지가 실속보다 싸요', open('price').flatMap((row) => {
            const at = PAX.flatMap((pax, i) => { const low = row.now.economy[i], full = row.now.full[i]; return low && full && full < low ? [`${pax}인 풀패키지 ${man(full)}만, 실속 ${man(low)}만`] : []; });
            return at.length ? [{ name: row.name, text: at.join(' / ') }] : [];
        })),
        check('inversion', '사람이 늘었는데 1인 금액이 올라요', each(data.decided?.[askKey('driver')] === driverSeen(data) ? [] : rows, (row, id) => {
            const at = PAX.slice(1).filter((_, i) => row.next[id][i] && row.next[id][i + 1] && row.next[id][i + 1]! > row.next[id][i]!);
            return at.length ? `${tierName(id)} ${at.map((pax) => `${pax - 1}인 → ${pax}인`).join(', ')}` : null;
        })),
        check('sheet', '원가 시트를 손봐야 해요', open('sheet').flatMap((row) => (row.product?.note ? [{ name: row.name, text: row.product.note }] : []))),
        check('oneperson', '숙박비가 한 사람 몫만 들어 있어요', open('oneperson').flatMap((row) => onePersonLines(data, row).map(({ line }) => ({ name: row.name, text: `${line.d}일차 ${line.place} ${line.name}` })))),
        check('rate', '마진율 표에 없는 유형이에요', open('rate').flatMap((row) => (row.product?.marginGuess ? [{ name: row.name, text: `${marginRule(data, row.product)?.label ?? ''} ${Math.round(marginOf(data, row.product) * 100)}%` }] : []))),
        check('nocost', '원가가 없어요', open('nocost').filter((row) => row.state === 'nocost' || row.state === 'missing').map((row) => ({ name: row.name, text: '원가 필요' }))),
    ].filter((entry) => entry.items.length);
}
