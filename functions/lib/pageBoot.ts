import { pageData } from '../../src/constants/pageData.ts';

/**
 * 첫 문서에 함께 담아 보내는 것(2026-12-23 속도 개선):
 *  - 화면에 필요한 공개 자료(#mw-page-data)와, 문서가 도착하자마자 나란히 받기 시작할 자료(window.__mwEarly)
 *  - 이 화면의 코드·모양 파일을 미리 받으라는 안내(modulepreload)
 * 자료는 같은 API를 **쿠키 없이** 서버 안에서 불러 만든다 — 로그인하지 않은 손님에게 가는 응답과 같고 비공개 자료가 섞이지 않는다.
 * 매번 새로 읽으므로 관리자에서 고친 내용이 바로 보인다. 못 만들면 빼고 보내며, 화면은 예전처럼 스스로 받는다.
 */
const SEED_WAIT = 900;
const SEED_LIMIT = 200_000;

type ApiApp = { fetch(request: Request, env: unknown, ctx?: unknown): Response | Promise<Response> };
/** Node 테스트에서는 사이트 API 묶음을 못 불러 자료 없이 문서만 만든다. */
const loadApi = (): Promise<ApiApp | null> => import('../api/[[route]].ts').then(module => module.app as unknown as ApiApp, () => null);

export async function readSeed(env: unknown, origin: string, pathname: string, load = loadApi): Promise<Record<string, unknown>> {
    const { seed } = pageData(pathname);
    if (!seed.length) return {};
    const app = await load();
    if (!app) return {};
    const ctx = { waitUntil() {}, passThroughOnException() {} };
    const work = Promise.all(seed.map(async url => {
        const response = await app.fetch(new Request(origin + url), env, ctx);
        return response.ok ? [url, await response.json()] as const : null;
    })).then(rows => Object.fromEntries(rows.filter(row => row !== null)), () => ({}));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<Record<string, unknown>>(resolve => { timer = setTimeout(() => resolve({}), SEED_WAIT); });
    return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** '<'를 모두 바꿔 저장된 글이 script 태그를 닫지 못하게 한다. */
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function seedMarkup(seed: Record<string, unknown>): string {
    if (!Object.keys(seed).length) return '';
    const json = safeJson(seed);
    return json.length > SEED_LIMIT ? '' : `<script id="mw-page-data" type="application/json">${json}</script>`;
}

export function earlyMarkup(pathname: string): string {
    const { early } = pageData(pathname);
    if (!early.length) return '';
    return `<script>(function(e){${safeJson(early)}.forEach(function(u){(e[u]=fetch(u,{credentials:"include"}).then(function(r){if(!r.ok)throw 0;return r.json()})).catch(function(){})})})(window.__mwEarly={})</script>`;
}

/** 빌드가 index.html에 적어 둔 표(scripts/route-assets.mjs): 화면 이름 → 그 화면이 쓰는 파일 주소 */
export function routeKey(pathname: string): string {
    const path = pathname.replace(/\/+$/, '') || '/';
    if (path === '/') return '';
    const exact = ['/products', '/reviews', '/travel-guide', '/travel-guide/all', '/travel-guide/blog', '/travel-guide/videos', '/travel-guide/lodging', '/custom-estimate/intro', '/calendar-2027', '/faq', '/about', '/promotions'];
    if (exact.includes(path)) return path;
    const category = path.match(/^\/category\/([\w-]+)$/);
    if (category) return path;
    if (/^\/products\/[^/]+$/.test(path)) return '/products/:id';
    if (/^\/travel-guide\/[^/]+$/.test(path)) return '/travel-guide/:id';
    if (/^\/reviews\/[^/]+$/.test(path) && path !== '/reviews/write') return '/reviews/:id';
    return '';
}

export function routeFiles(shell: string, pathname: string): string[] {
    const key = routeKey(pathname);
    const table = key && shell.match(/<script id="mw-route-assets" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
    if (!table) return [];
    try {
        const { files, routes } = JSON.parse(table) as { files: string[]; routes: Record<string, number[]> };
        return (routes[key] || (key.startsWith('/category/') ? routes['/category/:slug'] : undefined) || [])
            .map(index => files[index]).filter(file => /^\/assets\/[\w./-]+\.(?:js|css)$/.test(file));
    } catch { return []; }
}

export const preloadMarkup = (files: string[]) => files.map(file => file.endsWith('.css')
    ? `<link rel="preload" as="style" crossorigin href="${file}">` : `<link rel="modulepreload" crossorigin href="${file}">`).join('');
