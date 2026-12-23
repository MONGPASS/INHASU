import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { ensureSiteSchema } from '../functions/lib/siteSchema.ts';
import { onRequest as middleware } from '../functions/_middleware.js';
import { earlyMarkup, readSeed, routeFiles, seedMarkup } from '../functions/lib/pageBoot.ts';
import { pageData } from '../src/constants/pageData.ts';
import { routeAssets } from '../scripts/route-assets.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bundle = async (contents, platform = 'node', external = []) => (await build({
    stdin: { contents, resolveDir: root, loader: 'ts' }, bundle: true, platform, format: 'esm', write: false, logLevel: 'silent', target: 'es2022',
    external,
})).outputFiles[0].text;
const load = async (contents, external) => import('data:text/javascript;base64,' + Buffer.from(await bundle(contents, 'node', external)).toString('base64'));

test('미리 담는 자료의 주소는 화면이 실제로 부르는 주소와 글자까지 같다', async () => {
    const { api, HOME_SETTING_KEY, GUIDE_MEDIA_KEY } = await load(`
        export { api } from './src/lib/api';
        export { HOME_SETTING_KEY } from './src/components/home/homeSettings';
        export { GUIDE_MEDIA_KEY } from './src/components/guide/guideMedia';`);
    const called = [], original = globalThis.fetch;
    globalThis.fetch = async url => { called.push(url); return Response.json([]); };
    try {
        await Promise.all([api.products.summary(), api.products.tours(), api.products.get('tour-a'), api.banners.get(), api.categories.list(), api.categories.list('magazine'),
            api.categories.get('gobi'), api.settings.get(), api.settings.get(HOME_SETTING_KEY), api.settings.get(GUIDE_MEDIA_KEY), api.magazines.summary(), api.magazines.get('article-a'),
            api.reviews.list(), api.reviews.listForProduct('tour-a', true), api.tourFaqs.list()]);
    } finally { globalThis.fetch = original; }
    const known = new Set([...called, '/api/data/lodges', '/api/data/lodge_cats']);
    for (const page of ['/', '/products', '/products/tour-a', '/category/gobi', '/category/horse-riding-tour', '/reviews', '/travel-guide', '/travel-guide/all', '/travel-guide/lodging', '/travel-guide/article-a']) {
        const { seed, early } = pageData(page);
        assert.ok(seed.length + early.length > 0, page);
        for (const url of [...seed, ...early]) assert.ok(known.has(url), `${page} ${url}`);
    }
    for (const page of ['/admin', '/admin/products', '/mypage', '/login', '/products/tour%20one', '/documents/itinerary/a', '/payment']) assert.deepEqual(pageData(page), { seed: [], early: [] });
    assert.deepEqual(pageData('/products/'), pageData('/products'));
    // 후기 원본(작성자 칸 포함)은 검색 로봇이 읽는 문서에 싣지 않는다
    for (const page of ['/', '/reviews', '/products/tour-a']) assert.equal(pageData(page).seed.some(url => url.startsWith('/api/reviews')), false);
});

test('미리 받은 자료는 그 화면에서 잠깐만 쓰고, 저장하거나 실패하면 서버에서 새로 받는다', async () => {
    const lib = await load(`export { readBoot, takePrepared, clearPrepared, prepareData } from './src/lib/preparedData'; export { preloadTarget } from './src/lib/pagePreload';`, ['../pages/*', '../theme-*', './LandTheme']);
    const originals = [globalThis.window, globalThis.fetch, Date.now];
    const location = { pathname: '/products' };
    globalThis.window = { location };
    const seed = { '/api/products?summary=1': [{ id: 'a' }] };
    const doc = text => ({ getElementById: () => (text == null ? null : { textContent: text }) });
    const early = () => ({ location, __mwEarly: { '/api/reviews': Promise.resolve([1]), '/api/failed': Promise.reject(new Error('x')), '/api/stuck': new Promise(() => {}) } });
    try {
        lib.readBoot(doc(JSON.stringify(seed)), early());
        const first = await lib.takePrepared('/api/products?summary=1');
        first[0].id = 'changed';
        assert.equal((await lib.takePrepared('/api/products?summary=1'))[0].id, 'a');
        assert.deepEqual(await lib.takePrepared('/api/reviews'), [1]);
        assert.equal(await lib.takePrepared('/api/failed'), undefined);
        assert.equal(await lib.takePrepared('/api/stuck'), undefined, '답이 오지 않는 자료를 끝없이 기다리면 안 된다');
        assert.equal(lib.takePrepared('/api/unknown'), undefined);
        location.pathname = '/admin/products';
        assert.equal(lib.takePrepared('/api/products?summary=1'), undefined);
        location.pathname = '/products';
        lib.clearPrepared();
        assert.equal(lib.takePrepared('/api/products?summary=1'), undefined);
        lib.readBoot(doc(JSON.stringify(seed)), { location });
        const now = Date.now();
        Date.now = () => now + 11_000;
        assert.equal(lib.takePrepared('/api/products?summary=1'), undefined);
        lib.readBoot(doc('{broken'), { location });
        lib.readBoot(doc(null), { location });
        const calls = [];
        globalThis.fetch = async url => { calls.push(url); return url.includes('banners') ? new Response('no', { status: 500 }) : Response.json({ url }); };
        lib.prepareData('/'); lib.prepareData('/');
        assert.equal(calls.length, new Set(calls).size);
        location.pathname = '/';
        assert.deepEqual(await lib.takePrepared('/api/categories'), { url: '/api/categories' });
        assert.equal(await lib.takePrepared('/api/banners'), undefined);
    } finally { [globalThis.window, globalThis.fetch, Date.now] = originals; }

    const here = { origin: 'https://site.test', pathname: '/' };
    const link = (href, extra = {}) => ({ href, target: '', hasAttribute: () => false, ...extra });
    assert.equal(lib.preloadTarget(link('https://site.test/products/tour-a?people=2'), here), '/products/tour-a');
    for (const skipped of [link('https://other.test/products'), link('https://site.test/admin/products'), link('https://site.test/'), link('https://site.test/내견적.html?t=secret'), link('https://site.test/mypage'), link('https://site.test/products', { target: '_blank' }), link('javascript:void(0)')]) {
        assert.equal(lib.preloadTarget(skipped, here), null, skipped.href);
    }
});

test('첫 문서는 공개 자료만 담고, 글 속의 script가 태그를 닫지 못하며, 고친 내용이 바로 실린다', async () => {
    const shell = '<!doctype html><html><head><title>x</title><meta name="robots" content=""><script type="module" crossorigin src="/assets/index-AbCd1234.js"></script>'
        + '<script id="mw-route-assets" type="application/json">{"files":["/assets/ProductDetail-AbCd1234.js","/assets/ProductDetail-AbCd1234.css"],"routes":{"/products/:id":[0,1]}}</script></head><body><div id="root"></div></body></html>';
    const script = await bundle(`
        import { onRequestGet } from './functions/[[path]].ts';
        import { app } from './functions/api/[[route]].ts';
        export default { fetch(request, env, ctx) {
            if (new URL(request.url).pathname.startsWith('/api/')) return app.fetch(request, env, ctx);
            const page = async () => new Response(${JSON.stringify(shell)}, { headers: { 'Content-Type': 'text/html' } });
            return onRequestGet({ request, env: { ...env, ASSETS: { fetch: page } }, next: page });
        } };`, 'browser');
    const mf = new Miniflare({ modules: true, script, compatibilityDate: '2026-10-13', d1Databases: ['DB'] });
    try {
        const db = await mf.getD1Database('DB');
        await ensureSiteSchema(db);
        const stops = '\n울란바토르 공항|공항\n홉스굴 호수|홉스굴';
        const blocks = JSON.stringify([{ type: 'image', content: {} }, { type: 'design', content: { values: { map_stops: '  \n ' } } }, { type: 'design', content: { values: { map_stops: stops } } }]);
        const add = db.prepare('INSERT INTO products (id,name,description,category,status,detail_blocks,itinerary_blocks,booking_count,price) VALUES (?,?,?,?,?,?,?,?,?)');
        await db.batch([
            add.bind('open-tour', '공개 투어 </script><script>bad()</script>', '소개', '홉스굴', 'active', blocks, '[]', 3, 1000),
            add.bind('broken-tour', '블록이 깨진 투어', '', '홉스굴', 'active', '{oops', '[]', 0, 1000),
            add.bind('hidden-tour', '비공개 투어', '', '홉스굴', 'inactive', '[]', '[]', 0, 1000),
        ]);
        await db.prepare("INSERT INTO categories (id,name,type,is_active,sort_order) VALUES ('khuvsgul','홉스굴','product',1,0),('secret','숨긴 분류','product',0,1)").run();
        await db.prepare("INSERT INTO reviews (id,product_id,user_name,rating,content,is_approved) VALUES ('r1','open-tour','손님',5,'미승인 후기',0)").run();

        const get = async url => { const res = await mf.dispatchFetch('https://mongolia-milkyway.com' + url); return { res, html: await res.text() }; };
        const seedOf = html => JSON.parse(html.match(/<script id="mw-page-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1] || 'null');

        const tours = JSON.parse((await get('/api/products?summary=tour')).html);
        assert.deepEqual(tours.map(tour => [tour.id, tour.mapStops, tour.booking_count]).sort(), [['broken-tour', '', 0], ['open-tour', stops, 3]]);
        assert.equal('detail_blocks' in tours[0], false);

        const home = await get('/');
        assert.doesNotMatch(home.html, /비공개 투어|숨긴 분류|미승인 후기|<script>bad/);
        assert.deepEqual(Object.keys(seedOf(home.html)).sort(), [...pageData('/').seed].sort());
        assert.equal(seedOf(home.html)['/api/products?summary=1'].find(p => p.id === 'open-tour').name, '공개 투어 </script><script>bad()</script>');
        assert.match(home.html, /__mwEarly/);

        const detail = await get('/products/open-tour');
        assert.deepEqual(seedOf(detail.html)['/api/products/open-tour'], JSON.parse((await get('/api/products/open-tour')).html));
        assert.match(detail.html, /<link rel="modulepreload" crossorigin href="\/assets\/ProductDetail-AbCd1234\.js">/);
        assert.match(detail.res.headers.get('Link'), /<\/assets\/index-AbCd1234\.js>; rel=modulepreload; crossorigin/);
        assert.doesNotMatch(detail.html, /mw-route-assets|미승인 후기/);
        await db.prepare("UPDATE products SET name='고친 이름' WHERE id='open-tour'").run();
        assert.equal(seedOf((await get('/products/open-tour')).html)['/api/products/open-tour'].name, '고친 이름');

        for (const url of ['/products/hidden-tour', '/admin/products', '/mypage']) {
            const page = await get(url);
            assert.doesNotMatch(page.html, /mw-page-data|__mwEarly|비공개 투어/, url);
        }
    } finally { await mf.dispose(); }
});

test('자료를 못 읽거나 너무 크면 담지 않고 문서는 그대로 보낸다', async () => {
    assert.deepEqual(await readSeed({}, 'https://site.test', '/', async () => null), {});
    assert.deepEqual(await readSeed({}, 'https://site.test', '/', async () => ({ fetch: async () => { throw new Error('db'); } })), {});
    const partial = await readSeed({}, 'https://site.test', '/', async () => ({ fetch: async request => (request.url.endsWith('/api/banners') ? Response.json({ banners: [] }) : new Response('{}', { status: 500 })) }));
    assert.deepEqual(partial, { '/api/banners': { banners: [] } });
    assert.equal(seedMarkup({}), '');
    assert.equal(seedMarkup({ big: 'x'.repeat(200_001) }), '');
    assert.equal(earlyMarkup('/admin'), '');
    const table = '<script id="mw-route-assets" type="application/json">{"files":["/assets/a.js","https://evil.test/x.js"],"routes":{"/category/:slug":[0,1]}}</script>';
    assert.deepEqual(routeFiles(table, '/category/new-region'), ['/assets/a.js']);
    assert.deepEqual(routeFiles('<html>', '/products'), []);
});

test('화면별 파일 표는 정적 import를 따라가고 첫 묶음이 이미 부르는 파일은 뺀다', () => {
    const manifest = {
        'index.html': { file: 'assets/index.js', css: ['assets/index.css'], imports: ['_react.js'] },
        '_react.js': { file: 'assets/react.js' },
        '_shared.js': { file: 'assets/shared.js', css: ['assets/shared.css'], imports: ['_react.js'] },
        'src/a.tsx': { file: 'assets/a.js', imports: ['_shared.js', 'index.html'] },
    };
    assert.deepEqual(routeAssets(manifest, { '/a': ['src/a.tsx'] }), { files: ['/assets/a.js', '/assets/shared.js', '/assets/shared.css'], routes: { '/a': [0, 1, 2] } });
    assert.throws(() => routeAssets(manifest, { '/b': ['src/b.tsx'] }), /src\/b\.tsx/);
});

test('이름에 내용 해시가 든 파일만 오래 저장하고, 없는 파일 대신 온 문서는 저장하지 않는다', async () => {
    const run = async (url, type, status = 200) => (await middleware({
        request: new Request('https://mongolia-milkyway.com' + url),
        next: async () => new Response('body', { status, headers: { 'Content-Type': type, 'Cache-Control': 'no-cache' } }),
    })).headers.get('Cache-Control');
    for (const [url, type] of [['/assets/index-CDaOutIP.js', 'application/javascript'], ['/assets/index-Bm74iJMV.css', 'text/css; charset=utf-8'], ['/assets/logo_horizontal-BstgnGcK.webp', 'image/webp']]) assert.match(await run(url, type), /immutable/, url);
    assert.equal(await run('/assets/index-CDaOutIP.js', 'text/html; charset=utf-8'), 'no-store');
    assert.equal(await run('/assets/index-CDaOutIP.js', 'application/javascript', 404), 'no-store');
    for (const url of ['/booking.js', '/assets/guide-picket-template-dark-v2.png', '/assets/icons/line.webp', '/style.css']) assert.equal(await run(url, 'image/png'), 'no-cache', url);
    assert.equal(await run('/img/home/1.webp', 'image/webp'), 'public, max-age=14400, stale-while-revalidate=604800');
});
