import { EMPTY_MARKET, isAuto, marketUrl, pageText, readOffer, robotsAllow, validMarket, type MarketData, type ReadResult } from '../../src/components/admin/quoteCalc/market.ts';
import { readKv, writeKv } from './quoteCalcStore.ts';

/** 다른 여행사 금액. 누구나 읽는 /api/data 허용 목록에 넣지 말 것. */
export const QUOTE_MARKET_KEY = 'quote_market';
const AGENT = 'Mozilla/5.0 (compatible; InhasuPriceCheck/1.0)';
/** 한 번에 읽는 주소 수. Cloudflare의 요청 하나당 바깥 연결 수(50)를 넘지 않게 */
const MAX_PAGES = 20;

export async function readMarket(DB: any): Promise<{ data: MarketData; version: string }> {
    const { value, version } = await readKv(DB, QUOTE_MARKET_KEY);
    if (value === null) return { data: EMPTY_MARKET, version: '' };
    if (!validMarket(value)) throw new Error('타사 금액 형식이 잘못됐습니다.');
    return { data: value, version };
}
export const saveMarket = (DB: any, data: MarketData, version: string, now?: Date) => writeKv(DB, QUOTE_MARKET_KEY, data, version, now);

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
/** 넘겨주기(redirect)는 같은 사이트 안에서만 따라간다 */
const sameSite = (a: string, b: string) => a.replace(/^www\./, '') === b.replace(/^www\./, '');
async function load(url: URL, get: Fetch): Promise<Response | null> {
    let at = url;
    for (let hop = 0; hop < 4; hop++) {
        const response = await get(at.href, { headers: { 'User-Agent': AGENT, Accept: 'text/html,text/plain', 'Accept-Language': 'ko' }, redirect: 'manual', signal: AbortSignal.timeout(12000) });
        if (response.status < 300 || response.status >= 400) return response;
        const next = marketUrl(new URL(response.headers.get('location') ?? '', at).href);
        if (!next || !sameSite(next.hostname, url.hostname)) return null;
        at = next;
    }
    return null;
}
async function bodyText(response: Response): Promise<string> {
    const bytes = (await response.arrayBuffer()).slice(0, 3_000_000);
    const head = new TextDecoder('latin1').decode(bytes.slice(0, 2000));
    const charset = (response.headers.get('content-type') + head).match(/charset=["']?([\w-]+)/i)?.[1] ?? 'utf-8';
    try { return new TextDecoder(charset).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}
/** 그 홈페이지가 로봇에게 막아 둔 곳은 읽지 않는다 */
async function readPage(url: URL, robots: Map<string, Promise<string | null>>, get: Fetch): Promise<{ text: string } | ReadResult> {
    try {
        if (!robots.has(url.origin)) robots.set(url.origin, load(new URL('/robots.txt', url), get).then(async (r) => (!r || r.status >= 500 ? null : r.ok ? await bodyText(r) : '')).catch(() => null));
        const rules = await robots.get(url.origin)!;
        if (rules === null) return 'down';
        if (!robotsAllow(rules, url.pathname + url.search)) return 'refused';
        const page = await load(url, get);
        if (!page) return 'down';
        if (page.status === 401 || page.status === 403 || page.status === 429) return 'refused';
        return page.ok ? { text: pageText(await bodyText(page)) } : 'down';
    } catch { return 'down'; }
}
/** 고른 상품(없으면 자동으로 읽는 모두)을 다시 읽는다. 오래 못 본 것부터 */
export async function refreshOffers(data: MarketData, ids?: string[], today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10), get: Fetch = fetch): Promise<MarketData> {
    const seen = (offer: MarketData['offers'][number]) => offer.triedAt ?? offer.checkedAt;
    const targets = data.offers.filter((offer) => isAuto(offer) && (!ids || ids.includes(offer.id))).sort((a, b) => seen(a).localeCompare(seen(b)));
    const urls = [...new Set(targets.map((offer) => offer.url))].slice(0, MAX_PAGES), robots = new Map<string, Promise<string | null>>(), pages = new Map<string, { text: string } | ReadResult>();
    // 한꺼번에 몰리지 않게 네 곳씩
    for (let i = 0; i < urls.length; i += 4) await Promise.all(urls.slice(i, i + 4).map(async (url) => { const target = marketUrl(url); pages.set(url, target ? await readPage(target, robots, get) : 'down'); }));
    const wanted = new Set(targets.map((offer) => offer.id));
    return { ...data, offers: data.offers.map((offer) => { const page = wanted.has(offer.id) ? pages.get(offer.url) : undefined; return page ? readOffer(offer, page, today) : offer; }) };
}
