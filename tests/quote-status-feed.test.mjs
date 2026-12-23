// 맞춤 견적 소개의 ‘견적 진행 현황’ 공개 목록: 단계 판단 · 빼는 요청 · 개인정보가 응답에 하나도 없는지.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestGet } from '../functions/api/quote-status.js';
import { QUOTE_FEED_LIMIT, QUOTE_STAGES, publicPeople, publicRegion, publicTravel, readQuoteFeed } from '../functions/lib/quoteStatusFeed.mjs';

const NOW = new Date('2026-12-23T03:00:00Z');
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

const makeDb = ({ links = true } = {}) => {
    const raw = new DatabaseSync(':memory:');
    raw.exec('CREATE TABLE requests(id TEXT PRIMARY KEY,received_at TEXT,name TEXT,phone TEXT,destination TEXT,budget TEXT,status TEXT,memo TEXT,data TEXT,token TEXT)');
    if (links) raw.exec('CREATE TABLE customer_resource_links(source TEXT,resource_id TEXT,user_id TEXT,created_at TEXT);CREATE TABLE users(id TEXT,role TEXT)');
    let n = 0;
    const add = (patch = {}, { status = '신규', name = '비밀이름', id = `secret-id-${++n}` } = {}) => {
        const data = { id, token: 'secret-token', name, phone: '01098765432', email: 'secret@example.com', kakaoId: 'secret-kakao', request: '비밀 요청 내용', memo: '비밀 메모',
            destination: '고비사막 투어', depart: '2027-07-13', return_: '2027-07-19', adult: 3, child: 1, infant: 0, fileKey: 'uploads/secret.pdf', activities: [], ...patch };
        raw.prepare('INSERT INTO requests VALUES(?,?,?,?,?,?,?,?,?,?)').run(id, `2026-12-${String(Math.min(n, 22)).padStart(2, '0')}T01:23:45.000Z`, name, data.phone, data.destination, '', status, data.memo, JSON.stringify(data), data.token);
        return id;
    };
    const db = { prepare: sql => ({ all: async () => ({ results: raw.prepare(sql).all() }) }) };
    return { raw, db, add };
};
const only = async (patch, options) => {
    const { db, add } = makeDb();
    add(patch, options);
    return (await readQuoteFeed(db, NOW)).items[0]?.stage ?? null;
};
const quote = { quote: { customer: '비밀이름', price: 1234567 } };
const sent = { ...quote, activities: [{ at: '2026-12-20T00:00:00Z', type: 'quote_notification_queued', detail: '발송' }] };

test('단계: 접수 → 견적서를 보냄 → 상담', async () => {
    assert.equal(await only({}), 'received');
    assert.equal(await only({}, { status: '진행중' }), 'received', '견적서를 보내기 전에는 진행중이어도 접수');
    assert.equal(await only({ ...quote, activities: [{ type: 'quote_document_changed' }] }), 'received', '저장하기만 한 견적은 보낸 것이 아니다');
    assert.equal(await only(sent), 'quoted');
    assert.equal(await only({ ...quote, notify: { quoteSentAt: '2026-10-01' } }), 'quoted');
    assert.equal(await only(sent, { status: '진행중' }), 'consulting');
    assert.equal(await only({ ...sent, changeRequests: [{ at: 'x' }] }), 'consulting', '고객이 수정을 요청');
    assert.equal(await only({ ...sent, decision: { status: 'accepted' } }), 'consulting');
    assert.equal(await only({ ...sent, decision: { status: 'accepted' }, booking: { depositRequest: { status: 'requested' } } }), 'consulting');
});

test('목록에서 빼는 요청', async () => {
    for (const status of ['보류', '완료', '예약확정']) assert.equal(await only(sent, { status }), null, status);
    assert.equal(await only({ ...sent, booking: { contractInfo: { depositStatus: '입금완료' } } }), null, '예약금 입금 뒤');
    assert.equal(await only({ ...sent, booking: { contract: { signedAt: '2026-12-01' } } }), null);
    assert.equal(await only({ depart: '2026-12-22' }), null, '출발일이 지남');
    assert.equal(await only({ depart: '2026-12-23' }), 'received', '한국 시간 오늘은 남긴다');
    assert.equal(await only({ source: 'walkin' }), null);
    assert.equal(await only({ source: 'course-share' }), null);
    for (const name of ['견적요청TEST', '테스트', 'Maidar Gantu']) assert.equal(await only({}, { name }), null, name);
});

test('관리자 계정으로 넣은 요청은 빼고, 계정 연결 표가 없는 DB에서도 읽는다', async () => {
    const { raw, db, add } = makeDb();
    const staff = add(), customer = add();
    raw.exec("INSERT INTO users VALUES('a','admin'),('c','user')");
    const link = raw.prepare("INSERT INTO customer_resource_links VALUES('request',?,?,'')");
    link.run(staff, 'a'); link.run(customer, 'c');
    assert.equal((await readQuoteFeed(db, NOW)).items.length, 1);
    const fresh = makeDb({ links: false }); fresh.add();
    assert.equal((await readQuoteFeed(fresh.db, NOW)).items.length, 1);
});

test('공개 응답에는 다섯 칸만 있고 고객 정보·번호·정확한 날짜와 인원이 없다', async () => {
    const { db, add } = makeDb();
    add({}); add(sent); add({ ...sent, decision: { status: 'accepted', by: '비밀이름' } });
    add({ destination: '비밀교회 선교 여행', adult: 23, child: 0 });
    const response = await onRequestGet({ request: new Request('https://mongolia-milkyway.com/api/quote-status'), env: { DB: db } });
    const text = await response.text(), body = JSON.parse(text);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(Object.keys(body).sort(), ['counts', 'items', 'ok']);
    assert.deepEqual(Object.keys(body.counts), QUOTE_STAGES);
    assert.equal(body.items.length, 4);
    for (const item of body.items) assert.deepEqual(Object.keys(item).sort(), ['people', 'received', 'region', 'stage', 'travel']);
    for (const secret of [/비밀/, /secret/i, /98765432/, /@/, /2027-07/, /2026-12/, /13일/, /1234567/, /23명/, /교회/, /token|"id"|name|phone|email|memo|request/i])
        assert.doesNotMatch(text, secret);
    assert.deepEqual(body.items[0], { stage: 'received', region: '몽골', travel: '2027년 출발', people: '10명 이상', received: '2026년 12월 접수' }, '단체는 지역 글과 달을 내보내지 않는다');
});

test('뭉뚱그리기: 지역·인원·출발 시기', () => {
    assert.deepEqual(['중앙 몽골 투어', '고비사막 투어', '홉스굴 투어', '몽골 트레킹 투어', '잘 모르겠어요 (여행사 추천 요청)', '', '<b>x</b>'].map(publicRegion),
        ['중앙몽골', '고비사막', '홉스굴', '트레킹', '몽골', '몽골', '몽골']);
    assert.deepEqual([0, 1, 2, 3, 5, 6, 9, 10, 50].map(publicPeople), ['인원 미정', '1~2명', '1~2명', '3~5명', '3~5명', '6~9명', '6~9명', '10명 이상', '10명 이상']);
    assert.equal(publicTravel('2027-07-13', 4), '2027년 7월 출발');
    assert.equal(publicTravel('비밀', 4), '출발일 미정');
});

test('건수는 전체, 줄은 정해진 수까지 최신순', async () => {
    const { db, add } = makeDb();
    for (let i = 0; i < QUOTE_FEED_LIMIT + 4; i++) add({});
    add(sent);
    const feed = await readQuoteFeed(db, NOW);
    assert.equal(feed.items.length, QUOTE_FEED_LIMIT);
    assert.deepEqual(feed.counts, { received: QUOTE_FEED_LIMIT + 4, quoted: 1, consulting: 0 });
});

test('미리보기 주소는 DB를 읽지 않고 표시된 예시만, 운영 주소는 예시를 쓰지 않는다', async () => {
    const env = { DB: { prepare() { throw new Error('읽으면 안 됨'); } } };
    const preview = await (await onRequestGet({ request: new Request('https://branch.inhasu.pages.dev/api/quote-status'), env })).json();
    assert.equal(preview.sample, true);
    const live = await onRequestGet({ request: new Request('https://mongolia-milkyway.com/api/quote-status'), env });
    assert.equal(live.status, 503);
    assert.deepEqual(await live.json(), { ok: false, error: 'unavailable' });
    const empty = await (await onRequestGet({ request: new Request('https://mongolia-milkyway.com/api/quote-status'), env: { DB: makeDb().db } })).json();
    assert.deepEqual(empty.items, []);
    assert.equal(empty.sample, undefined);
});

test('화면: PC·휴대폰이 같은 구역을 쓰고 단계 순서가 서버와 같다', () => {
    const keys = [...read('src/components/estimate-intro/useQuoteStatus.ts').matchAll(/\{ key: '(\w+)', label/g)].map(m => m[1]);
    assert.deepEqual(keys, QUOTE_STAGES);
    assert.match(read('src/components/estimate-intro/QuoteIntroDesktop.tsx'), /<QuoteStatusSection \/>/);
    assert.match(read('src/components/estimate-intro/QuoteIntroMobile.tsx'), /<QuoteStatusSection compact \/>/);
});
