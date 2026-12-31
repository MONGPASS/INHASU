/**
 * 견적산출 계산 — 화면은 pages/AdminQuoteCalc.tsx.
 * 원가·마진율·단가는 관리자만 읽는 자료(kv의 quote_calc, functions/api/admin-quote-calc.ts)에만 둔다.
 * 이 저장소는 공개라 실제 숫자를 코드·테스트·문서에 적지 말 것.
 */
import type { ShopChange } from './shopPrices';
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
/** 마진율 표의 한 줄(인원). rates는 MARGIN_LENGTHS 순서 */
export interface MarginRow { from: number; to: number; rates: [number, number, number]; /** 한 팀 마진을 상한까지만 받는가 */ capped: boolean; note?: string }
/** 마진율 = 인원 × 숙박 수. cap은 한 팀에서 받는 마진의 가장 큰 금액(₮) */
export interface MarginTable { cap: number; rows: MarginRow[] }
/** 숙박 수 구분. to까지가 그 칸 */
export const MARGIN_LENGTHS = [{ label: '단기', note: '1~2박', to: 2 }, { label: '중기', note: '3~4박', to: 4 }, { label: '장기', note: '5박 이상', to: Infinity }] as const;
export interface CalcProduct {
    /** 원가 시트 key. 없으면 원가 없음 */
    sheet: string | null;
    /** 이 상품만 다른 마진율. 있으면 마진율 표와 상한을 쓰지 않는다 */
    marginRate?: number;
    /** 타사 가격에 맞춰 마진율 표에 더하거나 뺀 몫(−0.05면 5%p 낮춤) */
    shift?: number;
    /** 코스 관리에서 빼기로 한 상품. 목록과 비교에서 숨긴다 */
    gone?: boolean;
    /** 비슷한 일정의 단가로 어림한 원가 */
    guess?: boolean;
    /** 트레킹 상품 — 산악가이드가 가고, 4인부터 기사가 따로 간다 */
    trek?: boolean;
    /** 고비·홉스골처럼 적은 인원에도 기사가 따로 가는 상품 */
    far?: boolean;
    fullOnly?: boolean;
    /** 공항에서 공항까지 차량 이동거리(km). 여유와 현지 이동이 든 값 */
    km?: number;
    /** 거리를 어디서 가져왔는지 */
    kmNote?: string;
    /** 인원과 관계없이 쓸 차종 */
    car?: string;
    /** 이 상품에서 가이드가 기사를 겸하는 가장 많은 인원. 있으면 공통 규칙보다 먼저 */
    soloMax?: number;
    note?: string;
    /** 원가를 다시 확인하기 전에는 한꺼번에 고르지 않는다 */
    hold?: boolean;
    /** 계산과 달라도 지금 금액을 그대로 두기로 한 상품 */
    keepNow?: boolean;
    /** 견적산출로 바꾸기 전의 1인 금액. rules.raise가 있으면 이 금액 아래로 내리지 않고, 정한 만큼까지만 올린다 */
    before?: Record<Tier, FiveNumbers>;
    /** 타사보다 저렴하지 않게 인상 상한 뒤에 더 올리는 비율(0.1이면 10%). 모든 인원과 등급에 같이 쓴다(2026-12-31 오너 요청) */
    lift?: number;
}
export interface FitRules { floor: number; ceil: number; near: number; /** 인원이 늘 때 1인 금액이 오르지 않게 고르기 */ smooth: boolean }
/** 맞춤 기준을 정하기 전에 쓰는 값: 폭만 있고 마진은 표 그대로다 */
export const NEAR = 0.1;
export interface CalcRules {
    rate: number;
    deposit: number;
    round: 'near' | 'up';
    /** 가이드가 기사를 겸하는 가장 많은 인원 */
    soloMax: number;
    farDriver: boolean;
    /** 인건비 규칙(₮). 정한 항목만 모든 상품에 쓰고, 없는 항목은 상품 원가에 적힌 값을 쓴다 */
    staff?: Partial<Record<StaffId, number>>;
    /** 환율을 입력한 날짜(YYYY-MM-DD). 값을 바꾸면 그날로 적히고, 손으로도 고친다 */
    rateDate?: string;
    margin: MarginTable;
    /** 모든 투어에 더하는 예비비(₮). 마진은 붙이지 않는다 */
    reserve?: number;
    /** 타사 가격에 맞추는 기준. floor~ceil은 맞춘 마진율의 아래·위 끝, near는 비슷하다고 보는 폭 */
    fit?: FitRules;
    /** 바꾸기 전 금액보다 올릴 수 있는 가장 큰 비율(0.2면 20%). 있으면 내려가는 금액은 바꾸기 전 금액을 지킨다(2026-12-31 오너 요청) */
    raise?: number;
    bands: Array<{ people: string; vehicle: string; staff: string; costs: string[][] }>;
    fuel: { routes: string[]; rows: Array<Array<string | number>> };
    special: string[][];
    rooms: string[][];
    floor: string;
    /** [지역, 구분, 항목, 단가] */
    refs: string[][];
}
/** 차종. from~to는 저절로 고르는 인원이고, 없으면 상품에서 직접 고를 때만 쓴다. liters는 100km에 드는 기름(L), 0이면 아직 모름 */
export interface FuelCar { id: string; label: string; from?: number; to?: number; liters: number; /** 쓰는 기름(FuelPlan.oils의 id) */ oil: string; /** 연비표에 적힌 범위 등 짧은 설명 */ note?: string }
/** 유류비 = 상품의 이동거리(여유·현지 이동이 이미 든 값) × 100km당 기름 ÷ 100 × 기름값 */
export interface FuelPlan { /** 기름 종류와 1L 값(₮) */ oils: Array<{ id: string; label: string; price: number; /** 값을 입력한 날짜 */ date?: string }>; cars: FuelCar[] }
export interface QuoteCalcData { version: 1; rules: CalcRules; fuel?: FuelPlan; sheets: Record<string, CostSheet>; products: Record<string, CalcProduct>; /** 상품 관리의 상품 id → 견적을 가져올 코스 이름 */ links?: Record<string, string>; /** 코스와 금액이 달랐던 상품의 바꾸기 전 1인 금액(상품 id → 2~6인) */ shopBefore?: Record<string, FiveNumbers>; /** 저장한 맞춤 견적 */ customs?: CustomQuote[]; /** 단가가 여러 개여도 그대로 두기로 한 것(mixKey) */ kept?: string[]; /** ‘확인할 것’에서 정한 답(askKey → 그때 본 값). 값이 달라지면 다시 묻는다 */ decided?: Record<string, string>; /** 팝업에서 남긴 의견. waiting이면 답을 고르지 않고 의견만 남긴 것이라 다시 묻지 않는다 */ feedback?: Record<string, Feedback> }
/** 맞춤 견적의 하루: 어느 상품의 며칠째 일정과 원가를 쓰는가 */
export interface CustomDay {
    id: string;
    course: string;
    d: number;
    /** 하루 더 묵는 날 — 그날의 숙박과 식사만 쓴다 */
    rest?: boolean;
    /** 바꾼 숙소(customQuote.ts의 itemKey) */
    stay?: string;
    /** 뺀 항목 */
    off?: string[];
    /** 더한 항목 */
    add?: string[];
}
export interface CustomQuote { id: string; title: string; /** 기준 상품(코스 이름) */ course: string; /** 시작일(YYYY-MM-DD) */ start?: string; days: CustomDay[]; /** 직접 적은 이동거리. 없으면 하루 평균으로 어림한다 */ km?: number; noPickup?: boolean; noDropoff?: boolean; /** 저장한 날 */ savedOn?: string }
export interface Feedback { title: string; text: string; waiting: boolean }

const isObject = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const isRate = (v: unknown) => typeof v === 'number' && v >= 0 && v < 1;
const isDate = (v: unknown) => typeof v === 'string' && /^(\d{4}-\d{2}-\d{2})?$/.test(v);
const isMoney = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isFive = (v: unknown) => Array.isArray(v) && v.length === PAX.length && v.every((n) => n === null || isMoney(n));
const isCell = (v: unknown) => v === null || (isObject(v) && Array.isArray(v.amt) && v.amt.length === PAX.length && v.amt.every((n) => n === null || isMoney(n)) && (v.unit === null || isMoney(v.unit)));

const isTexts = (v: unknown) => v === undefined || (Array.isArray(v) && v.every((text) => typeof text === 'string'));
const isCustom = (v: unknown) => isObject(v) && [v.id, v.title, v.course].every((text) => typeof text === 'string') && (v.start === undefined || isDate(v.start)) && (v.km === undefined || isMoney(v.km))
    && Array.isArray(v.days) && v.days.length > 0 && v.days.every((day: any) => typeof day?.id === 'string' && typeof day.course === 'string' && Number.isInteger(day.d) && (day.stay === undefined || typeof day.stay === 'string') && isTexts(day.off) && isTexts(day.add));

/** 저장·불러오기 전에 형식을 확인한다. 숫자가 아닌 값이 섞이면 거절한다. */
export function validQuoteCalc(value: unknown): value is QuoteCalcData {
    if (!isObject(value) || value.version !== 1 || !isObject(value.rules) || !isObject(value.sheets) || !isObject(value.products)) return false;
    const r = value.rules;
    if (!(r.rate > 0 && r.rate < 100) || !isMoney(r.deposit) || !['near', 'up'].includes(r.round) || !Number.isInteger(r.soloMax) || typeof r.farDriver !== 'boolean') return false;
    if (!isMoney(r.margin?.cap) || !Array.isArray(r.margin.rows) || !r.margin.rows.every((m: any) => Number.isInteger(m?.from) && Number.isInteger(m.to) && typeof m.capped === 'boolean' && Array.isArray(m.rates) && m.rates.length === MARGIN_LENGTHS.length && m.rates.every(isRate))) return false;
    if (![r.bands, r.special, r.rooms, r.refs, r.fuel?.rows, r.fuel?.routes].every(Array.isArray)) return false;
    if (r.reserve !== undefined && !isMoney(r.reserve)) return false;
    if (r.fit !== undefined && !(isObject(r.fit) && [r.fit.floor, r.fit.ceil, r.fit.near].every(isRate) && r.fit.floor <= r.fit.ceil && typeof r.fit.smooth === 'boolean')) return false;
    if (r.raise !== undefined && !isRate(r.raise)) return false;
    if (value.shopBefore !== undefined && !(isObject(value.shopBefore) && Object.values(value.shopBefore).every(isFive))) return false;
    if (r.staff !== undefined && !(isObject(r.staff) && Object.values(r.staff).every(isMoney))) return false;
    if (r.rateDate !== undefined && !isDate(r.rateDate)) return false;
    if (value.fuel !== undefined) {
        const f = value.fuel;
        if (!isObject(f) || !Array.isArray(f.oils) || !f.oils.every((oil: any) => typeof oil?.id === 'string' && isMoney(oil.price) && (oil.date === undefined || isDate(oil.date))) || !Array.isArray(f.cars) || !f.cars.every((c: any) => typeof c?.id === 'string' && isMoney(c.liters))) return false;
    }
    if (value.kept !== undefined && !(Array.isArray(value.kept) && value.kept.every((k) => typeof k === 'string'))) return false;
    if (value.links !== undefined && !(isObject(value.links) && Object.values(value.links).every((k) => typeof k === 'string'))) return false;
    if (value.customs !== undefined && !(Array.isArray(value.customs) && value.customs.every(isCustom))) return false;
    if (value.decided !== undefined && !(isObject(value.decided) && Object.values(value.decided).every((k) => typeof k === 'string'))) return false;
    if (value.feedback !== undefined && !(isObject(value.feedback) && Object.values(value.feedback).every((f) => typeof f?.title === 'string' && typeof f.text === 'string' && typeof f.waiting === 'boolean'))) return false;
    return Object.values(value.sheets).every((s: any) => Array.isArray(s?.lines) && s.lines.every((l: any) => isCell(l.economy) && isCell(l.full))
            && [s.ops?.solo, s.ops?.pair].every((list) => Array.isArray(list) && list.every((i: any) => isMoney(i.total))))
        && Object.values(value.products).every((p: any) => (p?.sheet === null || !!value.sheets[p?.sheet]) && (p.marginRate === undefined || isRate(p.marginRate)) && (p.lift === undefined || (typeof p.lift === 'number' && p.lift >= 0 && p.lift < 2)) && (p.shift === undefined || (typeof p.shift === 'number' && Math.abs(p.shift) < 1)) && (p.before === undefined || (isObject(p.before) && isFive(p.before.economy) && isFive(p.before.full))) && (p.km === undefined || isMoney(p.km)) && (p.soloMax === undefined || Number.isInteger(p.soloMax)));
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

/** 이 인원·일정의 마진율과 상한(₮). 상품에서 따로 정한 마진율이 먼저이고, 그때는 상한이 없다 */
export function marginOf(data: QuoteCalcData, product: CalcProduct, pax: number, days: number): { rate: number; cap: number | null } {
    if (product.marginRate !== undefined) return { rate: product.marginRate, cap: null };
    const { rows, cap } = data.rules.margin, row = rows.find((r) => pax >= r.from && pax <= r.to);
    const table = row?.rates[MARGIN_LENGTHS.findIndex((length) => days - 1 <= length.to)] ?? 0, limit = row?.capped && cap > 0 ? cap : null, fit = data.rules.fit;
    if (!product.shift || !fit) return { rate: table, cap: limit };
    // 2인은 표의 마진율이 상한이라 올리지 않는다(2026-12-30 오너 규칙)
    const rate = product.shift > 0 ? (pax === 2 ? table : Math.max(table, Math.min(fit.ceil, table + product.shift))) : Math.min(table, Math.max(fit.floor, table + product.shift));
    // 표보다 올린 인원은 가장 높은 마진율(ceil)까지 올리고, 한 팀 마진 상한은 쓰지 않는다(2026-12-31 오너 요청)
    return { rate: Math.round(rate * 1000) / 1000, cap: rate > table ? null : limit };
}
/** 가이드가 기사를 겸하는가 */
export const isSolo = (rules: CalcRules, product: CalcProduct, pax: number, days: number) => (product.soloMax !== undefined ? pax <= product.soloMax : pax <= rules.soloMax && !(rules.farDriver && product.far)
    // 4인은 중앙몽골 4박 5일까지만 겸한다. 더 긴 일정과 트레킹은 기사가 따로 간다(2026-12-30 오너 규칙)
    && (pax < 4 || (days <= 5 && !product.trek)));

/* ── 인건비 ── */
export type StaffId = 'gDrive' | 'gPro' | 'gAssist' | 'gMountain' | 'dSmall' | 'dMid' | 'dLarge' | 'dLuggage' | 'dCruiser' | 'sStay' | 'sWater';
export const STAFF: Array<{ title: string; items: Array<{ id: StaffId; label: string; per: string }> }> = [
    { title: '가이드', items: [{ id: 'gDrive', label: '가이딩드라이브', per: '1일, 가이드가 운전까지' }, { id: 'gPro', label: '전문가이드', per: '1일' }, { id: 'gAssist', label: '보조가이드', per: '1일, 트레킹은 박 + 1일' }, { id: 'gMountain', label: '산악가이드', per: '1일, 트레킹 상품' }] },
    { title: '기사', items: [{ id: 'dSmall', label: '소형기사', per: '1일, 2~3인' }, { id: 'dMid', label: '중형기사', per: '1일, 4~10인' }, { id: 'dLarge', label: '대형기사', per: '1일, 10~45인' }, { id: 'dLuggage', label: '짐용 스타렉스 기사', per: '1일, 단체 20인 기준' }, { id: 'dCruiser', label: '랜드크루저 기사', per: '1일, 고급 단독' }] },
    { title: '기타 비용', items: [{ id: 'sStay', label: '직원숙박료', per: '1명 1박' }, { id: 'sWater', label: '팀생수', per: '1병. (투어 인원 + 직원) × 투어 일수' }] },
];
function staffOf(product: CalcProduct, item: OpsItem, pax: number): StaffId | null {
    if (item.name === '가이드 겸 기사' || item.name === '가이드') return product.trek ? 'gMountain' : item.name === '가이드' ? 'gPro' : 'gDrive';
    if (item.name === '기사') return pax < 4 ? 'dSmall' : pax <= 10 ? 'dMid' : 'dLarge';
    return item.name === '보조가이드' ? 'gAssist' : item.name === '가이드·기사 숙박' ? 'sStay' : item.name === '생수' ? 'sWater' : null;
}

/* ── 유류비 ── */
/** 그 인원이 타는 차종. 상품에서 고른 차가 먼저다 */
export const carFor = (plan: FuelPlan, product: CalcProduct, pax: number) => plan.cars.find((car) => car.id === product.car) ?? plan.cars.find((car) => car.from != null && pax >= car.from && pax <= (car.to ?? Infinity));
/** 거리·연비·기름값이 모두 있을 때만 유류비를 돌려준다. 하나라도 없으면 null이고 상품에 적힌 유류비를 그대로 쓴다 */
export function fuelCost(plan: FuelPlan | undefined, product: CalcProduct, pax: number): number | null {
    const car = plan && carFor(plan, product, pax);
    const price = plan?.oils.find((oil) => oil.id === car?.oil)?.price;
    return !price || !car?.liters || !product.km ? null : Math.round(product.km * car.liters / 100 * price);
}
export const isFuel = (item: OpsItem) => item.name === '유류비';
/** 인건비가 아닌 운영비. 차량은 기사와 함께 빌려 기사 인건비에 들어 있으므로 차량 비용 줄은 따로 두지 않는다(2026-12-30 오너 규칙) */
export const isExtra = (item: OpsItem) => isFuel(item) || ['생수', '가이드·기사 숙박'].includes(item.name);
export const setFuel = (data: QuoteCalcData, patch: Partial<FuelPlan>): QuoteCalcData => (data.fuel ? { ...data, fuel: { ...data.fuel, ...patch } } : data);

/** 함께 가는 직원 수: 인건비 줄 하나가 한 명 */
const crewOf = (items: OpsItem[]) => items.filter((item) => ['가이드 겸 기사', '가이드', '기사', '보조가이드'].includes(item.name)).length;
/** 그 인원에 드는 운영비 줄. 한쪽 구간만 적힌 시트는 있는 쪽을 쓰고, 인건비 규칙이 있으면 그 단가로 바꾼다 */
export function opsFor(data: QuoteCalcData, product: CalcProduct, sheet: CostSheet, pax: number): { band: 'solo' | 'pair'; items: OpsItem[] } {
    const first = isSolo(data.rules, product, pax, sheet.days) ? 'solo' : 'pair', band = sheet.ops[first].length ? first : first === 'solo' ? 'pair' : 'solo';
    return { band, items: sheet.ops[band].map((item) => {
        if (isFuel(item) && !item.own) {
            const total = fuelCost(data.fuel, product, pax);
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
    /** 쓴 마진율 */
    rate: number;
    /** 마진이 상한에서 멈췄는가 */
    capped: boolean;
    /** 마진을 붙이지 않는 예비비(₮) */
    reserve: number;
    /** 인원이 늘 때 1인 금액이 오르지 않도록 이웃 인원과 고르게 나눴는가 */
    leveled: boolean;
    /** 바꾸기 전 금액 때문에 조정했는가: 내리지 않고 지켰거나(held), 인상 상한에서 멈췄다(cap) */
    limited?: Limited;
    total: number;
    /** 반올림 전 1인(원) */
    each: number;
    /** 1인 판매가(원) */
    price: number;
}
const CATS = ['숙박', '식사', '입장', '활동', '이동'];

export type Limited = 'held' | 'cap' | 'lift';
/** 바꾸기 전 금액보다 내리지 않고, 상한(raise)까지만 올린다. 타사에 맞춰 더 올리는 비율(lift)은 그 뒤에 만원 단위로 올린다. 상한은 만원 아래를 버린다. 바꾸기 전 금액이 없는 칸은 계산한 금액을 쓴다 */
export function limitPrice(price: number, before: number | null | undefined, raise: number | undefined, lift?: number): { price: number; limited?: Limited } {
    if (lift && price) return { price: Math.ceil(limitPrice(price, before, raise).price * (1 + lift) / 10000 - 1e-6) * 10000, limited: 'lift' };
    if (raise === undefined || !before || !price) return { price };
    const top = Math.max(before, Math.floor(before * (1 + raise) / 10000 + 1e-6) * 10000);
    return price < before ? { price: before, limited: 'held' } : price > top ? { price: top, limited: 'cap' } : { price };
}
/** 화면과 반영에 쓰는 계산. 인상 상한에 걸린 인원은 실제로 받는 금액에 맞춰 마진을 다시 적는다 */
export function priceSteps(data: QuoteCalcData, name: string, tier: Tier): PriceStep[] | null {
    const before = data.products[name]?.before?.[tier];
    return rawSteps(data, name, tier)?.map((step, i) => {
        const { price, limited } = limitPrice(step.price, before?.[i], data.rules.raise, data.products[name].lift);
        if (!limited) return step;
        const total = price * data.rules.rate * step.pax, margin = total - step.travel - step.ops - step.reserve;
        return { ...step, price, limited, total, margin, rate: margin / (step.travel + step.ops), each: price, capped: false, leveled: false };
    }) ?? null;
}
/** 바꾸기 전 금액을 보지 않은 계산 */
export function rawSteps(data: QuoteCalcData, name: string, tier: Tier): PriceStep[] | null {
    const product = data.products[name];
    const sheet = product?.sheet ? data.sheets[product.sheet] : undefined;
    if (!product || !sheet || (tier === 'economy' && product.fullOnly) || !sheet.lines.some((line) => line[tier])) return null;
    const { rules } = data, unit = 10000, reserve = rules.reserve ?? 0;
    const round = (each: number) => (rules.round === 'up' ? Math.ceil((each - 0.01) / unit) * unit : Math.round(each / unit) * unit);
    const steps = PAX.map((pax, index): PriceStep => {
        const solo = isSolo(rules, product, pax, sheet.days);
        const parts = CATS.map((cat) => ({ cat, amount: sheet.lines.filter((line) => line.cat === cat).reduce((sum, line) => sum + lineAmount(line, tier, index), 0) }));
        const travel = parts.reduce((sum, part) => sum + part.amount, 0);
        const { items } = opsFor(data, product, sheet, pax);
        const ops = items.reduce((sum, item) => sum + opsTotal(item), 0);
        const { rate, cap } = marginOf(data, product, pax, sheet.days), full = (travel + ops) * rate, capped = cap !== null && full > cap;
        const margin = capped ? cap : full, total = travel + ops + reserve + margin, each = total / rules.rate / pax;
        return { pax, solo, parts, travel, ops, reserve, leveled: false, margin, rate, capped, total, each, price: round(each) };
    });
    if (!rules.fit?.smooth) return steps;
    const least = steps.map((step) => ((step.travel + step.ops) * (1 + Math.min(step.rate, rules.fit!.floor)) + reserve) / rules.rate / step.pax);
    // 이웃 인원과 나누어도 가장 높은 마진율(ceil)은 넘지 않는다
    const most = steps.map((step) => ((step.travel + step.ops) * (1 + Math.max(step.rate, rules.fit!.ceil)) + reserve) / rules.rate / step.pax);
    return levelPrices(steps.map((step) => step.each), least, most).map((each, i) => {
        const step = steps[i];
        if (Math.abs(each - step.each) < 1) return step;
        const total = each * rules.rate * step.pax, margin = total - step.travel - step.ops - reserve;
        return { ...step, leveled: true, capped: false, total, margin, rate: margin / (step.travel + step.ops), each, price: round(each) };
    });
}
/**
 * 인원이 늘 때 1인 금액이 오르는 구간을 고르게 나눈다. 오르는 이웃끼리 묶어 인원수로 가중한 평균을 쓰므로 받는 돈의 합은 그대로이고,
 * 평균이 어느 인원의 최대 금액(most)보다 높으면 그 금액까지 내리고, 최소 금액(least)보다 낮으면 그 금액까지 올린다.
 * 둘 다 지킬 수 없으면 최대 금액이 먼저라, 그 인원에서만 금액이 조금 오른다(2026-12-31 오너 요청).
 */
export function levelPrices(each: number[], least: number[], most: number[] = []): number[] {
    const groups: Array<{ from: number; to: number; value: number }> = [];
    const valueOf = (from: number, to: number) => {
        const at = PAX.slice(from, to + 1);
        const mean = at.reduce<number>((sum, pax, i) => sum + pax * each[from + i], 0) / at.reduce<number>((sum, pax) => sum + pax, 0);
        return to > from ? Math.max(Math.min(mean, ...most.slice(from, to + 1)), ...least.slice(from, to + 1)) : mean;
    };
    each.forEach((value, i) => {
        groups.push({ from: i, to: i, value });
        while (groups.length > 1 && groups[groups.length - 2].value < groups[groups.length - 1].value) {
            const last = groups.pop()!, before = groups.pop()!;
            groups.push({ from: before.from, to: last.to, value: valueOf(before.from, last.to) });
        }
    });
    return groups.flatMap((group) => PAX.slice(group.from, group.to + 1).map((_, i) => Math.min(group.value, most[group.from + i] ?? Infinity)));
}

/** 상품의 새 판매가. 원가가 없으면 null */
export function newPrices(data: QuoteCalcData, name: string, tier: Tier): FiveNumbers {
    const steps = priceSteps(data, name, tier);
    if (steps) return steps.map((step) => step.price || null);
    return PAX.map(() => null);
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
export interface CalcRow { name: string; course: CourseRecord; product?: CalcProduct; now: Record<Tier, FiveNumbers>; next: Record<Tier, FiveNumbers>; changes: number; state: RowState; /** 연결한 상품 관리의 상품(shopPrices.ts) */ shop?: ShopChange[] }
export function calcRows(data: QuoteCalcData, courses: CourseLibrary): CalcRow[] {
    return Object.entries(courses).filter(([name]) => !data.products[name]?.gone).map(([name, course]) => {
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
/** 한국 시간 오늘(YYYY-MM-DD) */
export const todayInKorea = (now = new Date()) => new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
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
        guide: [['잘못 적혔다면', '상품을 열어 ‘견적 반영하기’를 누르면 새 금액으로 바뀌어요.'], ['일부러 정했다면', '반영하지 않으면 지금 금액이 그대로 있어요.']] },
    cheaper: { description: '코스 관리에 저장된 지금 금액이에요. 보통은 풀패키지가 더 비싸야 해요.', ask: '두 금액 중 어느 쪽이 잘못됐는지 봐 주세요.',
        guide: [['새 금액이 맞다면', '상품을 열어 실속과 풀패키지의 새 금액을 견줘 본 뒤 반영해요.'], ['지금 금액이 맞다면', '반영하지 않으면 그대로 있어요.']] },
    inversion: { description: '가이드와 기사가 따로 가기 시작하는 인원에서 운영비가 늘어 생겨요.', ask: '한 명 더 왔는데 1인 금액이 비싸져도 괜찮은지 봐 주세요.',
        guide: [['괜찮다면', '그대로 두면 돼요.'], ['어색하다면', '‘계산 규칙’에서 가이드 겸 기사 인원을 바꾸거나, 마진율 표를 고쳐요.']] },
    sheet: { description: '계산은 되지만 상품 일정과 원가가 서로 맞지 않아요.', ask: '상품마다 적힌 내용을 읽고, 원가가 실제 일정과 맞는지 봐 주세요.',
        guide: [['단가만 다르다면', '상품 안 ‘일자별 원가’와 ‘인건비와 기타 비용’에서 고치면 바로 다시 계산돼요.'], ['일정이 다르다면', '맞는 원가가 들어갈 때까지 반영하지 마세요.']] },
    oneperson: { description: '인원이 늘어도 숙박비가 같아서 원가가 낮게 잡혔을 수 있어요.', ask: '적힌 숙박비가 한 사람 값인지, 방 전체 값인지 봐 주세요.',
        guide: [['한 사람 값이라면', '상품 안 그 숙소 줄에서 ‘인원수 곱하기’를 눌러요. 금액이 올라가요.'], ['방 전체 값이라면', '그대로 두면 돼요.']] },
    nocost: { description: '원가가 없어 계산하지 못했어요. 지금 금액은 그대로 있어요.', ask: '이 상품을 계속 팔지 봐 주세요.',
        guide: [['계속 판다면', '상품을 열어 비슷한 상품의 원가를 가져온 뒤 단가를 고쳐요.'], ['팔지 않는다면', '그대로 두면 돼요.']] },
};

/* 확인할 것에 답하기 — 원가를 먼저 정하고 금액은 맨 뒤에 묻는다 */
export type AskKind = 'oneperson' | 'nocost' | 'sheet' | 'driver' | 'price';
/** seen: 답할 때 본 값. names: 함께 묻는 상품 */
export interface CalcAsk { key: string; kind: AskKind; names: string[]; seen: Record<string, string> }
const PRICE_CHECKS = ['typo', 'cheaper'];
const askKey = (kind: AskKind, name = '') => `${kind}:${name}`;
const onePersonLines = (data: QuoteCalcData, row: CalcRow) => (row.product?.sheet ? data.sheets[row.product.sheet].lines : []).map((line, index) => ({ line, index })).filter(({ line }) => isOnePersonOnly(line, 'economy') || isOnePersonOnly(line, 'full'));
/** 지금 그 상품에서 봐야 하는 값. 답한 뒤 이 값이 달라지면 다시 묻는다 */
function seenNow(data: QuoteCalcData, row: CalcRow, kind: AskKind): string {
    if (kind === 'price') return JSON.stringify([row.now, row.next]);
    if (kind === 'oneperson') return JSON.stringify(onePersonLines(data, row).map(({ line }) => [line.economy, line.full]));
    return row.product?.note ?? '';
}
const HOLD = 'hold:';
const answered = (data: QuoteCalcData, row: CalcRow, kind: AskKind) => data.decided?.[askKey(kind, row.name)] === seenNow(data, row, kind);
const heldBack = (data: QuoteCalcData, row: CalcRow) => data.decided?.[askKey('sheet', row.name)] === HOLD + seenNow(data, row, 'sheet');
const driverSeen = (data: QuoteCalcData) => String(data.rules.soloMax);
export function calcAsks(data: QuoteCalcData, rows: CalcRow[]): CalcAsk[] {
    const checks = calcChecks(data, rows);
    const inCheck = (...ids: string[]) => rows.filter((row) => checks.some((check) => ids.includes(check.id) && check.items.some((item) => item.name === row.name)));
    const one = (kind: AskKind, list: CalcRow[]): CalcAsk[] => list.map((row) => ({ key: askKey(kind, row.name), kind, names: [row.name], seen: { [askKey(kind, row.name)]: seenNow(data, row, kind) } }));
    return [
        ...one('oneperson', inCheck('oneperson')), ...one('nocost', inCheck('nocost')), ...one('sheet', inCheck('sheet').filter((row) => !heldBack(data, row))),
        ...(checks.some((check) => check.id === 'inversion') ? [{ key: askKey('driver'), kind: 'driver', names: inCheck('inversion').map((row) => row.name), seen: { [askKey('driver')]: driverSeen(data) } } as CalcAsk] : []),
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
export const answerDriver = (data: QuoteCalcData, soloMax: number): QuoteCalcData => decide(setRules(data, { soloMax }), { [askKey('driver')]: String(soloMax) });
/** 한 사람 몫만 적힌 숙박에 모두 인원수를 곱한다 */
export function multiplyOnePerson(data: QuoteCalcData, name: string): QuoteCalcData {
    const key = data.products[name].sheet!;
    const sheet = data.sheets[key].lines.reduce((now, line, index) => TIERS.reduce((next, { id }) => (isOnePersonOnly(line, id) ? multiplyByPax(next, index, id) : next), now), data.sheets[key]);
    return setSheet(data, key, sheet);
}
/** 비슷한 상품의 원가를 가져온다. 일정에 맞게 고치기 전에는 반영하지 않는다 */
export function borrowSheet(data: QuoteCalcData, name: string, fromName: string): QuoteCalcData {
    const from = data.products[fromName], key = `own_${name}`, own = data.products[name];
    const next = setSheet(data, key, { ...structuredClone(data.sheets[from.sheet!]), title: name });
    return answerSheet(setProduct(next, name, { sheet: key, trek: own?.trek ?? from.trek, far: own?.far ?? from.far, note: `‘${fromName}’의 원가를 가져왔어요. 이 상품 일정에 맞게 고친 뒤 반영하세요.` }), name, false);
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
        check('nocost', '원가가 없어요', open('nocost').filter((row) => row.state === 'nocost' || row.state === 'missing').map((row) => ({ name: row.name, text: '원가 필요' }))),
    ].filter((entry) => entry.items.length);
}
