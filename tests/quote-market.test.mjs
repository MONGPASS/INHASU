import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { dueOffers, marketGroups, marketUrl, offerIssue, pageText, priceAfter, readOffer, robotsAllow, validMarket } from '../src/components/admin/quoteCalc/market.ts';
import { QUOTE_MARKET_KEY, readMarket, refreshOffers, saveMarket } from '../functions/lib/quoteMarket.ts';

const TODAY = '2027-01-10';
const offer = (patch = {}) => ({ id: 'a', seller: '가여행사', title: '사막 투어', url: 'https://tour.example.com/a', course: '코스 하나', tier: 'economy', kind: 'private', money: 'KRW', prices: { 2: 900000, 4: 700000 }, marks: { 2: '2명 단독', 4: '4명 단독' }, checkedAt: '2027-01-01', ...patch });
const market = (...offers) => ({ version: 1, every: 7, usd: 1000, offers });
const PAGE = '<style>.a{content:"2명 단독 1원"}</style><table><tr><td>4명&nbsp;단독</td><td><del>999,000원</del><b>720,000</b>원</td></tr><tr><td>2명 단독<br>(가이드 동행)</td><td>880,000원</td></tr></table>';

test('앞 글자 다음의 금액을 읽는다', () => {
    const text = pageText(PAGE);
    assert.equal(priceAfter(text, '4명단독', 'KRW'), 720000, '취소선 금액은 건너뛴다');
    assert.equal(priceAfter(text, '2명 단독', 'KRW'), 880000);
    assert.equal(priceAfter(text, '3명 단독', 'KRW'), null);
    const behind = '요금 610,000 (★6명단독★) 720,000 (4명단독) 880,000 (2명단독/드라이브 가이드) 단체 500,000 (20명이상)';
    assert.deepEqual(['6명 단독', '4명 단독', '2명 단독'].map((mark) => priceAfter(behind, mark, 'KRW')), [610000, 720000, 880000], '금액 뒤 괄호에 적힌 인원');
    assert.equal(priceAfter('4박 5일 코스 · 5박 6일 코스 안내', '4박 5일', 'KRW'), null);
    assert.equal(priceAfter('4박 5일 공항 → 사막 90만 원대부터', '4박5일', 'KRW'), 900000);
    assert.equal(priceAfter('Gobi (4 days) $1,250', 'Gobi (4 days)', 'USD'), 1250);
});
test('다시 읽으면 바뀐 금액과 지난 금액을 함께 남긴다', () => {
    const next = readOffer(offer(), { text: pageText(PAGE) }, TODAY);
    assert.deepEqual([next.prices[2], next.prices[4], next.checkedAt, next.result], [880000, 720000, TODAY, 'read']);
    assert.deepEqual(next.history, [{ date: '2027-01-01', prices: { 2: 900000, 4: 700000 } }]);
    assert.equal(readOffer(next, { text: pageText(PAGE) }, '2027-01-20').history.length, 1, '그대로면 기록을 더하지 않는다');
});
test('못 찾거나 너무 달라지면 금액과 확인한 날을 그대로 두고 알린다', () => {
    const lost = readOffer(offer(), { text: '2명 단독 880,000원' }, TODAY);
    assert.deepEqual([lost.prices, lost.checkedAt, lost.result], [offer().prices, '2027-01-01', 'moved']);
    const odd = readOffer(offer(), { text: '2명 단독 90,000원 4명 단독 700,000원' }, TODAY);
    assert.deepEqual([odd.prices, odd.result], [offer().prices, 'odd']);
    assert.ok(offerIssue(odd, market(odd), TODAY));
    assert.equal(readOffer(offer(), 'refused', TODAY).checkedAt, '2027-01-01');
});
test('정한 날이 지난 자동 상품만 다시 읽고, 직접 넣은 상품은 확인하라고 알린다', () => {
    const manual = offer({ id: 'b', marks: undefined }), fresh = offer({ id: 'c', checkedAt: '2027-01-08' }), tried = offer({ id: 'd', triedAt: '2027-01-09', result: 'down' });
    const data = market(offer(), manual, fresh, tried);
    assert.deepEqual(dueOffers(data, TODAY).map((o) => o.id), ['a']);
    assert.equal(offerIssue(manual, data, TODAY), '직접 확인할 때가 됨');
    assert.equal(offerIssue(fresh, data, TODAY), '');
});
test('같은 인원끼리만 견주고, 인원 표시가 없는 금액은 비교 결과에 넣지 않는다', () => {
    const row = { name: '코스 하나', course: {}, now: { economy: [], full: [] }, next: { economy: [1000000, null, 700000, null, null], full: [1200000, null, 900000, null, null] } };
    const data = market(offer(), offer({ id: 'u', money: 'USD', prices: { 4: 500 }, marks: undefined }), offer({ id: 'x', prices: { any: 100000 }, marks: undefined }));
    const [group] = marketGroups(data, [row], 4);
    assert.deepEqual(group.lines.map((line) => [line.offer.id, line.price, line.diff]), [['u', 500000, 200000], ['a', 700000, 0], ['x', null, null]]);
    assert.deepEqual([group.stance, group.middle, group.range], ['high', 600000, [500000, 700000]], '가운데 값과 견준다');
    assert.equal(marketGroups(data, [row], 3)[0].gap, null);
    assert.equal(marketGroups(market(offer({ tier: 'full' })), [row], 4)[0].lines[0].diff, 200000);
});
test('막아 둔 주소는 읽지 않고, 다른 사이트로 넘기면 따라가지 않는다', async () => {
    assert.equal(robotsAllow('User-agent: Other\nDisallow: /\n\nUser-agent: *\nDisallow: /cart', '/tour/1'), true);
    assert.equal(robotsAllow('User-agent: a\nUser-agent: *\nDisallow: /tour\nAllow: /tour/open', '/tour/1'), false);
    assert.equal(robotsAllow('User-agent: *\nDisallow: /tour\nAllow: /tour/open', '/tour/open/1'), true);
    assert.equal(robotsAllow('User-agent: *\nDisallow: /*.pdf$', '/a.pdf?x'), true);
    for (const bad of ['http://a.com', 'https://127.0.0.1/', 'https://localhost/', 'https://a.local/', 'https://u:p@a.com/', 'https://a.com:8443/', 'x']) assert.equal(marketUrl(bad), null, bad);
    const seen = [], reply = (body, init) => new Response(body, init);
    const get = async (url) => {
        seen.push(url);
        const { hostname, pathname } = new URL(url);
        if (pathname === '/robots.txt') return hostname === 'shut.example.com' ? reply('User-agent: *\nDisallow: /') : reply('', { status: 404 });
        if (hostname === 'away.example.com') return reply(null, { status: 302, headers: { location: 'https://other.example.org/a' } });
        return reply(PAGE);
    };
    const data = market(offer(), offer({ id: 'same' }), offer({ id: 'shut', url: 'https://shut.example.com/a' }), offer({ id: 'away', url: 'https://away.example.com/a' }), offer({ id: 'hand', marks: undefined }));
    const next = await refreshOffers(data, undefined, TODAY, get);
    assert.deepEqual(next.offers.map((o) => o.result), ['read', 'read', 'refused', 'down', undefined]);
    assert.equal(seen.filter((url) => url === 'https://tour.example.com/a').length, 1, '같은 주소는 한 번만 읽는다');
    assert.ok(!seen.includes('https://shut.example.com/a') && !seen.some((url) => url.includes('other.example.org')));
    assert.deepEqual((await refreshOffers(data, ['same'], TODAY, get)).offers.map((o) => o.result), [undefined, 'read', undefined, undefined, undefined]);
});
test('관리자만 읽고 쓰며, 다른 화면의 저장을 덮지 않는다', async () => {
    const db = new DatabaseSync(':memory:');
    const DB = { prepare: (sql) => { const run = (...args) => ({ first: async () => db.prepare(sql).get(...args) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) }); return { bind: (...args) => run(...args), ...run() }; } };
    assert.deepEqual((await readMarket(DB)).data.offers, []);
    const version = await saveMarket(DB, market(offer()), '', new Date('2027-01-10T00:00:00Z'));
    assert.ok(version);
    assert.equal(await saveMarket(DB, market(), 'old'), null);
    assert.equal((await readMarket(DB)).data.offers.length, 1);
    assert.equal(validMarket(market(offer(), offer())), false, '같은 id');
    assert.equal(validMarket(market(offer({ url: 'http://a.com' }))), false);
    assert.equal(validMarket(market(offer({ prices: { 4: -1 } }))), false);
    assert.ok(!readFileSync('functions/api/data/[key].js', 'utf8').includes(QUOTE_MARKET_KEY));
    assert.match(readFileSync('functions/api/admin-quote-market.ts', 'utf8'), /app\.use\('\*', requireAdmin/);
    assert.match(readFileSync('functions/api/[[route]].ts', 'utf8'), /app\.route\('\/admin\/quote-market'/);
});
