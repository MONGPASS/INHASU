/**
 * 타사 비교 — 다른 여행사의 비슷한 상품 금액을 모아 우리 금액과 견준다. 화면은 CalcMarket.tsx.
 * 자료는 kv의 quote_market 한 칸(functions/api/admin-quote-market.ts, 관리자 세션 전용)이고, 원가 자료(quote_calc)와 따로 둔다.
 */
import { NEAR, type CalcRow, type Tier } from './quoteCalc.ts';

export const MARKET_PAX = [2, 3, 4, 5, 6] as const;
/** 인원마다의 금액. any는 ‘몇 명일 때’가 적혀 있지 않은 금액 */
export type PriceKey = '2' | '3' | '4' | '5' | '6' | 'any';
export const PRICE_KEYS: PriceKey[] = ['2', '3', '4', '5', '6', 'any'];
export type Prices = Partial<Record<PriceKey, number>>;
/** 마지막으로 읽은 결과. read 읽음 · moved 금액을 찾지 못함 · odd 너무 크게 달라 그대로 둠 · refused 그 홈페이지가 막음 · down 열리지 않음 */
export type ReadResult = 'read' | 'moved' | 'odd' | 'refused' | 'down';
export interface MarketOffer {
    id: string;
    seller: string;
    title: string;
    url: string;
    /** 견줄 우리 코스 이름 */
    course: string;
    tier: Tier;
    kind: 'private' | 'join' | 'unknown';
    money: 'KRW' | 'USD';
    prices: Prices;
    /** ‘90만 원대부터’처럼 시작 금액만 적혀 있다 */
    about?: boolean;
    /** 그 홈페이지에서 금액 바로 앞에 적힌 글자. 있으면 자동으로 다시 읽는다 */
    marks?: Partial<Record<PriceKey, string>>;
    /** 조건 차이 */
    note?: string;
    /** 금액을 확인한 날(YYYY-MM-DD). 읽지 못한 날은 적지 않는다 */
    checkedAt: string;
    /** 자동으로 읽어 본 마지막 날과 결과 */
    triedAt?: string;
    result?: ReadResult;
    /** 바뀌기 전 금액(최근 것이 뒤) */
    history?: Array<{ date: string; prices: Prices }>;
}
export interface MarketData { version: 1; /** 며칠마다 다시 확인하는가 */ every: number; /** 1달러(원) */ usd: number; usdDate?: string; offers: MarketOffer[] }
export const EMPTY_MARKET: MarketData = { version: 1, every: 7, usd: 0, offers: [] };
export const EVERY = [{ value: '1', label: '매일' }, { value: '7', label: '7일마다' }, { value: '14', label: '14일마다' }, { value: '30', label: '30일마다' }];

const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isPrices = (v: any) => !!v && typeof v === 'object' && Object.entries(v).every(([k, n]) => (PRICE_KEYS as string[]).includes(k) && typeof n === 'number' && Number.isFinite(n) && n > 0);
/** 바깥 홈페이지 주소만 받는다(https, 이름이 있는 주소) */
export function marketUrl(input: string): URL | null {
    try {
        const url = new URL(input.trim()), host = url.hostname;
        return url.protocol === 'https:' && !url.username && !url.port && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) && !/\.(local|internal|localhost)$/i.test(host) ? url : null;
    } catch { return null; }
}
export function validMarket(value: any): value is MarketData {
    return !!value && value.version === 1 && Number.isInteger(value.every) && value.every > 0 && value.every <= 90 && typeof value.usd === 'number' && value.usd >= 0
        && Array.isArray(value.offers) && value.offers.length <= 300 && new Set(value.offers.map((o: any) => o?.id)).size === value.offers.length
        && value.offers.every((o: any) => [o?.id, o?.seller, o?.title, o?.course].every((s) => typeof s === 'string' && s.trim() && s.length <= 200)
            && typeof o.url === 'string' && (!o.url || !!marketUrl(o.url)) && ['economy', 'full'].includes(o.tier) && ['private', 'join', 'unknown'].includes(o.kind) && ['KRW', 'USD'].includes(o.money)
            && isPrices(o.prices) && isDay(o.checkedAt) && (o.triedAt === undefined || isDay(o.triedAt))
            && (o.marks === undefined || Object.entries(o.marks).every(([k, s]) => (PRICE_KEYS as string[]).includes(k) && typeof s === 'string' && s.length <= 100))
            && (o.history === undefined || (Array.isArray(o.history) && o.history.every((h: any) => isDay(h?.date) && isPrices(h.prices)))));
}

/* ── 홈페이지에서 금액 읽기 ── */
/** html에서 보이는 글자만 */
export const pageText = (html: string) => html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(del|s|strike)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&(#8361|#x20a9);/gi, '₩').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ');
/** 앞 글자(mark) 다음에 처음 나오는 금액. ‘720,000 (4명단독)’처럼 금액 뒤 괄호에 적힌 글자면 바로 앞 금액을 읽는다. 띄어쓰기는 보지 않는다. 못 찾으면 null */
export function priceAfter(text: string, mark: string, money: MarketOffer['money']): number | null {
    const letters = [...mark.replace(/\s+/g, '')];
    if (!letters.length) return null;
    for (const at of text.matchAll(new RegExp(letters.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*'), 'g'))) {
        const ahead = text.slice(Math.max(0, at.index! - 40), at.index!).match(money === 'USD' ? /\$\s*(\d{1,3}(?:,\d{3})+|\d{2,6})\s*[(（][^)）\d]*$/ : /(\d{1,3}(?:,\d{3})+)\s*원?\s*[(（][^)）\d]*$/);
        if (ahead) return Number(ahead[1].replace(/,/g, ''));
        const near = text.slice(at.index! + at[0].length, at.index! + at[0].length + 200);
        const found = money === 'USD' ? near.match(/\$\s*(\d{1,3}(?:,\d{3})+|\d{2,6})/) : near.match(/(\d{1,3}(?:,\d{3})+|\d{5,8})|(\d{1,4}(?:\.\d)?)\s*만/);
        const value = found ? (found[1] ? Number(found[1].replace(/,/g, '')) : Number(found[2]) * 10000) : 0;
        if (value >= (money === 'USD' ? 20 : 10000)) return value;
    }
    return null;
}
/** 읽은 글자로 한 상품을 새로 고친다. 하나라도 못 찾거나 절반 아래·두 배 위로 달라지면 금액을 바꾸지 않고 알린다 */
export function readOffer(offer: MarketOffer, page: { text: string } | ReadResult, today: string): MarketOffer {
    if (typeof page === 'string') return { ...offer, triedAt: today, result: page };
    const marks = Object.entries(offer.marks ?? {}).filter(([, mark]) => mark?.trim()) as Array<[PriceKey, string]>;
    const next: Prices = { ...offer.prices };
    for (const [key, mark] of marks) {
        const value = priceAfter(page.text, mark, offer.money), before = offer.prices[key];
        if (value === null) return { ...offer, triedAt: today, result: 'moved' };
        if (before && (value < before / 2 || value > before * 2)) return { ...offer, triedAt: today, result: 'odd' };
        next[key] = value;
    }
    const changed = PRICE_KEYS.some((key) => next[key] !== offer.prices[key]);
    return { ...offer, prices: next, checkedAt: today, triedAt: today, result: 'read', ...(changed ? { history: [...(offer.history ?? []), { date: offer.checkedAt, prices: offer.prices }].slice(-24) } : {}) };
}
/** robots.txt에서 모든 로봇(*)에게 막아 둔 주소인가. 더 길게 맞는 줄이 먼저다 */
export function robotsAllow(robots: string, path: string): boolean {
    let mine = false, naming = false;
    const rules: Array<{ allow: boolean; path: string }> = [];
    for (const raw of robots.split(/\r?\n/)) {
        const [, name, value] = raw.replace(/#.*/, '').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i) ?? [];
        if (!name) continue;
        const field = name.toLowerCase();
        if (field === 'user-agent') { mine = naming ? mine || value === '*' : value === '*'; naming = true; continue; }
        naming = false;
        if (mine && (field === 'allow' || field === 'disallow') && value) rules.push({ allow: field === 'allow', path: value });
    }
    const hit = rules.filter((rule) => new RegExp(`^${rule.path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$(?!$)/g, '\\$')}`).test(path))
        .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
    return hit ? hit.allow : true;
}

/* ── 다시 확인할 때 ── */
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
export const isAuto = (offer: MarketOffer) => !!offer.url && Object.values(offer.marks ?? {}).some((mark) => mark?.trim());
/** 자동으로 다시 읽을 때가 된 상품 */
export const dueOffers = (data: MarketData, today: string) => data.offers.filter((offer) => isAuto(offer) && days(offer.triedAt && offer.triedAt > offer.checkedAt ? offer.triedAt : offer.checkedAt, today) >= data.every);
/** 사람이 봐야 하는 까닭. 없으면 '' */
export function offerIssue(offer: MarketOffer, data: MarketData, today: string): string {
    if (offer.result === 'moved') return '금액 자리를 못 찾음';
    if (offer.result === 'odd') return '크게 달라져 확인 필요';
    if (offer.result === 'refused') return '홈페이지가 막아 둠';
    if (offer.result === 'down') return '홈페이지가 열리지 않음';
    return !isAuto(offer) && days(offer.checkedAt, today) >= data.every ? '직접 확인할 때가 됨' : '';
}

/* ── 견주기 ── */
export interface MarketLine { offer: MarketOffer; /** 고른 인원의 1인 금액(원). 그 인원이 없으면 null */ price: number | null; /** 우리 금액에서 뺀 차이. 양수면 우리가 비싸다 */ diff: number | null; /** 지난번 금액과의 차이 */ moved: number | null }
export interface MarketGroup { row: CalcRow; ours: Record<Tier, number | null>; lines: MarketLine[]; /** 견준 금액의 가운데 값과 범위. 견줄 금액이 없으면 null */ middle: number | null; range: [number, number] | null; /** 가운데 값보다 우리가 얼마나 비싼가(0.1이면 10%) */ gap: number | null; stance: 'high' | 'near' | 'low' | null }
/** 가운데 값. 짝수 개면 가운데 두 금액의 평균 */
export const middleOf = (values: number[]) => { const list = [...values].sort((a, b) => a - b), half = list.length / 2; return list.length % 2 ? list[Math.floor(half)] : (list[half - 1] + list[half]) / 2; };
const won = (offer: MarketOffer, data: MarketData, value?: number) => (value === undefined ? null : offer.money === 'USD' ? (data.usd ? Math.round(value * data.usd / 1000) * 1000 : null) : value);
/** 견줄 금액이 있는 상품이 먼저, 그 안에서는 코스 순서 그대로 */
export function marketGroups(data: MarketData, rows: CalcRow[], pax: number, near = NEAR): MarketGroup[] {
    const key = String(pax) as PriceKey, at = pax - 2;
    return rows.flatMap((row): MarketGroup[] => {
        const offers = data.offers.filter((offer) => offer.course === row.name);
        if (!offers.length) return [];
        const ours = { economy: row.next.economy[at] ?? row.now.economy[at] ?? null, full: row.next.full[at] ?? row.now.full[at] ?? null };
        const lines = offers.map((offer): MarketLine => {
            const price = won(offer, data, offer.prices[key]), mine = ours[offer.tier] ?? ours.full, last = offer.history?.at(-1)?.prices;
            const field = offer.prices[key] !== undefined ? key : 'any', before = won(offer, data, last?.[field]), now = won(offer, data, offer.prices[field]);
            return { offer, price, diff: price !== null && mine ? mine - price : null, moved: before !== null && now !== null && before !== now ? now - before : null };
        }).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
        const known = lines.filter((line) => line.diff !== null);
        // 실속끼리 견준 금액이 있으면 그것으로, 없으면 풀패키지로 정한다
        const level: Tier = known.some((line) => line.offer.tier === 'economy') && ours.economy ? 'economy' : 'full', prices = known.filter((line) => line.offer.tier === level || !ours.economy).map((line) => line.price!);
        const middle = prices.length ? middleOf(prices) : null, mine = ours[level] ?? ours.full, gap = middle && mine ? mine / middle - 1 : null;
        return [{ row, ours, lines, middle, range: prices.length ? [Math.min(...prices), Math.max(...prices)] : null, gap, stance: gap === null ? null : gap > near ? 'high' : gap < -near ? 'low' : 'near' }];
    }).sort((a, b) => Number(a.gap === null) - Number(b.gap === null));
}
export const wonOf = won;
export const saveOffer = (data: MarketData, offer: MarketOffer): MarketData => ({ ...data, offers: data.offers.some((o) => o.id === offer.id) ? data.offers.map((o) => (o.id === offer.id ? offer : o)) : [...data.offers, offer] });
export const removeOffer = (data: MarketData, id: string): MarketData => ({ ...data, offers: data.offers.filter((offer) => offer.id !== id) });
