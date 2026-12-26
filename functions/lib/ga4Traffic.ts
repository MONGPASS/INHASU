/**
 * Traffic sources for the admin dashboard, read from the GA4 Data API with a service account.
 * Secrets: GA4_PROPERTY_ID (numeric) and GA4_SERVICE_ACCOUNT_JSON (the downloaded key, as a secret).
 * The service account needs the Viewer role on the GA4 property.
 */
import type { AdminTrafficData, AdminTrafficPeriod, AdminTrafficSite, AdminTrafficSiteDay } from '../../src/types/adminTraffic';

/** 이름을 붙인 곳. 위에서부터 먼저 맞는 것을 쓴다(제미나이는 구글보다, 블로그·카페는 네이버보다 먼저). */
const SOURCE_NAMES: [RegExp, string][] = [
    [/mongoliasky/, '구 홈페이지'], [/creatorlink/, '크리에이터링크'], [/claude_check/, '점검용 접속'],
    [/chatgpt|openai/, '챗GPT'], [/gemini|bard\.google/, '제미나이'], [/perplexity/, '퍼플렉시티'], [/copilot/, '코파일럿'], [/claude\.ai/, '클로드'],
    [/blog\.naver|^naver_?blog$/, '네이버 블로그'], [/cafe\.naver/, '네이버 카페'], [/(map|place)\.naver/, '네이버 지도'], [/mail\.naver/, '네이버 메일'], [/naver/, '네이버 검색'],
    [/instagram|^ig$/, '인스타그램'], [/facebook|^fb$|^fb\.me$/, '페이스북'], [/youtube|youtu\.be/, '유튜브'], [/threads/, '스레드'], [/tiktok/, '틱톡'],
    [/mail\.google/, '지메일'], [/google/, '구글 검색'], [/story\.kakao/, '카카오스토리'], [/kakao/, '카카오톡 채널'], [/daum/, '다음 검색'], [/bing/, '빙 검색'], [/band\.us/, '밴드'],
];

/** GA session source/medium → 화면에 보일 이름. 모르는 곳은 묶지 않고 사이트 주소를 그대로 보여 준다. */
export function trafficSourceName(source: string, medium: string): string {
    const s = (source || '').trim().toLowerCase(), m = (medium || '').toLowerCase();
    if (s === '(direct)' && (m === '(none)' || m === '(not set)' || !m)) return '직접 방문';
    if (!s || s === '(not set)' || s === '(direct)') return '출처 확인 안 됨';
    const name = SOURCE_NAMES.find(([pattern]) => pattern.test(s))?.[1] || s.replace(/^www\./, '');
    return /^(cpc|ppc|paid.*)$/.test(m) ? `${name.replace(/ 검색$/, '')} 광고` : name;
}

/** 구 홈페이지도 같은 GA 측정 ID를 쓰므로 주소(hostName)로 나눈다. */
const OLD_SITE = /mongoliasky|creatorlink/;
const onOldSite = { filter: { fieldName: 'hostName', stringFilter: { matchType: 'PARTIAL_REGEXP', value: OLD_SITE.source } } };
const newSiteOnly = { notExpression: onOldSite };

const DATE_RANGES: Record<AdminTrafficPeriod, [{ startDate: string; endDate: string }, { startDate: string; endDate: string }]> = {
    today: [{ startDate: 'today', endDate: 'today' }, { startDate: 'yesterday', endDate: 'yesterday' }],
    yesterday: [{ startDate: 'yesterday', endDate: 'yesterday' }, { startDate: '2daysAgo', endDate: '2daysAgo' }],
    '7d': [{ startDate: '6daysAgo', endDate: 'today' }, { startDate: '13daysAgo', endDate: '7daysAgo' }],
    '30d': [{ startDate: '29daysAgo', endDate: 'today' }, { startDate: '59daysAgo', endDate: '30daysAgo' }],
    '90d': [{ startDate: '89daysAgo', endDate: 'today' }, { startDate: '179daysAgo', endDate: '90daysAgo' }],
};
// own key only: `in` would also accept prototype names such as "constructor"
export const isTrafficPeriod = (value: string): value is AdminTrafficPeriod => Object.prototype.hasOwnProperty.call(DATE_RANGES, value);

/** One batch, 새 홈페이지만: totals for both ranges, visitors by source, quote leads by source, then yesterday vs the day before (visitors, visitors by source). 경로는 방문 횟수가 아니라 사람 수로 센다 — 켜 둔 화면 하나가 한 시간마다 새 방문으로 잡혀 경로 비중을 크게 바꾼 적이 있다(2026-12). */
export function trafficReportRequest(period: AdminTrafficPeriod) {
    const [current, previous] = DATE_RANGES[period];
    const bySource = [{ name: 'sessionSource' }, { name: 'sessionMedium' }];
    const lead = { andGroup: { expressions: [newSiteOnly, { filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: 'generate_lead' } } }] } };
    const dimensionFilter = newSiteOnly;
    return { requests: [
        { dateRanges: [current, previous], metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }], dimensionFilter },
        { dateRanges: [current], dimensions: bySource, metrics: [{ name: 'activeUsers' }], dimensionFilter, limit: 1000 },
        { dateRanges: [current, previous], dimensions: bySource, metrics: [{ name: 'eventCount' }], dimensionFilter: lead, limit: 1000 },
        { dateRanges: DATE_RANGES.yesterday, metrics: [{ name: 'activeUsers' }], dimensionFilter },
        { dateRanges: DATE_RANGES.yesterday, dimensions: bySource, metrics: [{ name: 'activeUsers' }], dimensionFilter, limit: 1000 },
    ] };
}

export const SITE_DAYS = 14;
/** 새·구 홈페이지의 날짜별 방문자와 유입 경로. 일괄 조회는 보고서 5개가 한도라 따로 부른다. */
export function trafficSitesRequest() {
    const dateRanges = [{ startDate: `${SITE_DAYS - 1}daysAgo`, endDate: 'today' }], day = [{ name: 'date' }, { name: 'hostName' }];
    return { requests: [
        { dateRanges, dimensions: day, metrics: [{ name: 'activeUsers' }], limit: 1000 },
        { dateRanges, dimensions: [...day, { name: 'sessionSource' }, { name: 'sessionMedium' }], metrics: [{ name: 'activeUsers' }], limit: 10000 },
    ] };
}

interface GaRow { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }
interface GaReport { rows?: GaRow[]; dimensionHeaders?: { name?: string }[]; metadata?: { timeZone?: string } }
const int = (value: string | undefined) => { const n = Number(value); return Number.isFinite(n) ? Math.round(n) : 0; };
/** With two date ranges GA appends a `dateRange` dimension whose value is "date_range_0" / "date_range_1". */
const rangeIndex = (report: GaReport, row: GaRow) => {
    const at = (report.dimensionHeaders || []).findIndex(header => header.name === 'dateRange');
    return at < 0 ? 0 : row.dimensionValues?.[at]?.value === 'date_range_1' ? 1 : 0;
};

/** GA는 방문이 없는 날을 빼고 주므로 날짜를 먼저 채운다(GA 속성 시간대 기준). 구 홈페이지는 측정이 시작된 날부터만 숫자가 있고 그 전은 null이다. */
export function buildTrafficSites(reports: GaReport[], now: number): AdminTrafficSiteDay[] {
    const [visitors, bySource] = reports;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: bySource?.metadata?.timeZone || visitors?.metadata?.timeZone || 'Asia/Seoul' }).format(now);
    const days = new Map(Array.from({ length: SITE_DAYS }, (_, index) => {
        const date = new Date(Date.parse(`${today}T00:00:00Z`) + (index + 1 - SITE_DAYS) * 86_400_000).toISOString().slice(0, 10);
        const site = () => ({ visitors: 0, sources: new Map<string, number>() });
        return [date.replaceAll('-', ''), { date, sites: [site(), site()] }] as const;
    }));
    let oldSince = '';
    const read = (report: GaReport | undefined, add: (site: { visitors: number; sources: Map<string, number> }, count: number, dims: string[]) => void) =>
        (report?.rows || []).forEach(row => {
            const dims = (row.dimensionValues || []).map(item => item.value || ''), old = OLD_SITE.test(dims[1]?.toLowerCase() || '');
            if (old && (!oldSince || dims[0] < oldSince)) oldSince = dims[0];
            const day = days.get(dims[0]);
            if (day) add(day.sites[old ? 1 : 0], int(row.metricValues?.[0]?.value), dims);
        });
    read(visitors, (site, count) => { site.visitors += count; });
    read(bySource, (site, count, dims) => {
        const name = trafficSourceName(dims[2], dims[3]);
        site.sources.set(name, (site.sources.get(name) || 0) + count);
    });
    const done = (site: { visitors: number; sources: Map<string, number> }): AdminTrafficSite =>
        ({ ...site, sources: [...site.sources].map(([name, count]) => ({ name, visitors: count })).sort((a, b) => b.visitors - a.visitors) });
    return [...days].map(([key, { date, sites }]) => ({ date, newSite: done(sites[0]), oldSite: oldSince && key >= oldSince ? done(sites[1]) : null }));
}

export function buildTrafficData(period: AdminTrafficPeriod, reports: GaReport[], generatedAt: string): AdminTrafficData {
    const [totals, sources, leads, dayTotals, daySources] = reports;
    const total = [{ visitors: 0, sessions: 0, pageViews: 0 }, { visitors: 0, sessions: 0, pageViews: 0 }];
    (totals?.rows || []).forEach(row => {
        const t = total[rangeIndex(totals, row)];
        t.visitors += int(row.metricValues?.[0]?.value); t.sessions += int(row.metricValues?.[1]?.value); t.pageViews += int(row.metricValues?.[2]?.value);
    });
    const channels = new Map<string, { name: string; visitors: number; leads: number }>();
    const channelOf = (row: GaRow) => {
        const name = trafficSourceName(row.dimensionValues?.[0]?.value || '', row.dimensionValues?.[1]?.value || '');
        if (!channels.has(name)) channels.set(name, { name, visitors: 0, leads: 0 });
        return channels.get(name)!;
    };
    (sources?.rows || []).forEach(row => {
        channelOf(row).visitors += int(row.metricValues?.[0]?.value);
    });
    const leadTotals = [0, 0];
    (leads?.rows || []).forEach(row => {
        const index = rangeIndex(leads, row), count = int(row.metricValues?.[0]?.value);
        leadTotals[index] += count;
        if (index === 0) channelOf(row).leads += count;
    });
    let daily: Extract<AdminTrafficData, { configured: true }>['daily'];
    if (dayTotals && daySources) {
        daily = { visitors: [0, 0], channels: {} };
        for (const row of dayTotals.rows || []) daily.visitors[rangeIndex(dayTotals, row)] += int(row.metricValues?.[0]?.value);
        for (const row of daySources.rows || []) {
            const channel = trafficSourceName(row.dimensionValues?.[0]?.value || '', row.dimensionValues?.[1]?.value || '');
            (daily.channels[channel] ||= [0, 0])[rangeIndex(daySources, row)] += int(row.metricValues?.[0]?.value);
        }
    }
    return {
        configured: true, period, generatedAt,
        current: { ...total[0], leads: leadTotals[0] },
        previous: { ...total[1], leads: leadTotals[1] },
        channels: [...channels.values()],
        ...(daily && { daily }),
    };
}

/* ───────── service account → access token (RS256 JWT, WebCrypto) ───────── */

interface ServiceAccount { client_email: string; private_key: string; token_uri?: string }
export function parseServiceAccount(raw: string | undefined): ServiceAccount | null {
    try {
        const value = JSON.parse(raw || '');
        return typeof value?.client_email === 'string' && typeof value?.private_key === 'string' ? value : null;
    } catch { return null; }
}

const base64url = (bytes: ArrayBuffer | Uint8Array) => {
    let binary = '';
    new Uint8Array(bytes).forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const jsonPart = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)));

export async function signServiceAccountJwt(account: ServiceAccount, nowSeconds: number): Promise<string> {
    const pem = account.private_key.replace(/\\n/g, '\n').replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '');
    const der = Uint8Array.from(atob(pem), char => char.charCodeAt(0));
    const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const unsigned = `${jsonPart({ alg: 'RS256', typ: 'JWT' })}.${jsonPart({
        iss: account.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly',
        aud: account.token_uri || 'https://oauth2.googleapis.com/token', iat: nowSeconds, exp: nowSeconds + 3600,
    })}`;
    const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
    return `${unsigned}.${base64url(signature)}`;
}

export class TrafficError extends Error {
    readonly status: number;
    constructor(message: string, status: number) { super(message); this.status = status; }
}

let cachedToken: { email: string; token: string; expires: number } | null = null;
async function accessToken(account: ServiceAccount, fetcher: typeof fetch, now: number): Promise<string> {
    if (cachedToken && cachedToken.email === account.client_email && cachedToken.expires > now + 60_000) return cachedToken.token;
    const assertion = await signServiceAccountJwt(account, Math.floor(now / 1000));
    const res = await fetcher(account.token_uri || 'https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    });
    const data = await res.json().catch(() => null) as { access_token?: unknown; expires_in?: unknown } | null;
    if (!res.ok || typeof data?.access_token !== 'string') throw new TrafficError('GA4 서비스 계정 인증에 실패했습니다. 등록한 JSON 키를 확인해 주세요.', 502);
    cachedToken = { email: account.client_email, token: data.access_token, expires: now + int(String(data.expires_in || 3600)) * 1000 };
    return data.access_token;
}

export interface TrafficEnv { GA4_PROPERTY_ID?: string; GA4_SERVICE_ACCOUNT_JSON?: string }

/** Unconfigured is a normal answer (the dashboard explains the setup); GA failures are errors, never zeros. */
export async function readTraffic(env: TrafficEnv, period: AdminTrafficPeriod, fetcher: typeof fetch = fetch, now = Date.now()): Promise<AdminTrafficData> {
    const property = (env.GA4_PROPERTY_ID || '').trim(), account = parseServiceAccount(env.GA4_SERVICE_ACCOUNT_JSON);
    if (!/^\d+$/.test(property) || !account) return { configured: false, period };
    const token = await accessToken(account, fetcher, now);
    const call = (method: string, body: unknown) => fetcher(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:${method}`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    // 날짜별 조회만 실패하면 나머지는 그대로 보여 준다.
    const [res, sites] = await Promise.all([
        call('batchRunReports', trafficReportRequest(period)),
        call('batchRunReports', trafficSitesRequest()).then(async r => {
            const body = r.ok ? await r.json() as { reports?: GaReport[] } : null;
            return body?.reports?.length === 2 ? buildTrafficSites(body.reports, now) : undefined;
        }).catch(() => undefined),
    ]);
    const data = await res.json().catch(() => null) as { reports?: GaReport[] } | null;
    if (res.status === 403) throw new TrafficError('서비스 계정에 GA4 속성 읽기 권한이 없습니다. GA4 속성 액세스 관리에서 뷰어로 추가해 주세요.', 502);
    if (res.status === 429) throw new TrafficError('GA4 조회 한도를 넘었습니다. 잠시 후 다시 시도해 주세요.', 503);
    if (!res.ok || !Array.isArray(data?.reports)) throw new TrafficError('GA4 통계를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.', 502);
    return { ...buildTrafficData(period, data.reports, new Date(now).toISOString()), ...(sites && { sites }) };
}

/** Test hook: forget the isolate-level token. */
export const resetTrafficTokenCache = () => { cachedToken = null; };
