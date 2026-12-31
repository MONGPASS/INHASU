import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ensureSiteSchema } from '../functions/lib/siteSchema.ts';
import { parsePerformanceRow, performanceChange, performanceChangeText, performancePlace, performanceSlot, performanceSpan } from '../src/utils/adminPerformance.ts';
import { formGaps, formOf, pasteFrom, readPastedTable, recordOf } from '../src/utils/adminPerformanceInput.ts';
import { chartPaths, chartStep, ringSlices } from '../src/utils/dashboardChart.ts';

const result = await build({ entryPoints: [fileURLToPath(new URL('../functions/api/admin-performance.ts', import.meta.url))], bundle: true, platform: 'node', format: 'esm', write: false });
const { default: app } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
const lib = await build({ entryPoints: [fileURLToPath(new URL('../functions/lib/adminPerformance.ts', import.meta.url))], bundle: true, platform: 'node', format: 'esm', write: false });
const { readAdminPerformance, PERFORMANCE_KEY } = await import('data:text/javascript;base64,' + Buffer.from(lib.outputFiles[0].contents).toString('base64'));
const now = new Date('2026-12-24T03:00:00Z');

async function fixture(t) {
    const raw = new DatabaseSync(':memory:');
    t.after(() => raw.close());
    const stmt = (sql, args = []) => ({ bind: (...values) => stmt(sql, values),
        async all() { return { results: raw.prepare(sql).all(...args) }; }, async first() { return raw.prepare(sql).get(...args) ?? null; },
        async raw() { return raw.prepare(sql).all(...args).map(row => Object.values(row)); }, async run() { return { meta: raw.prepare(sql).run(...args) }; },
        exec() { return /^\s*(select|pragma)\b/i.test(sql) ? { results: raw.prepare(sql).all(...args) } : { meta: raw.prepare(sql).run(...args) }; } });
    const DB = { prepare: sql => stmt(sql), batch: async rows => rows.map(row => row.exec()) };
    await ensureSiteSchema(DB);
    raw.exec(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
    raw.exec('CREATE TABLE users (id TEXT PRIMARY KEY, google_id TEXT, email TEXT, name TEXT, role TEXT, avatar_url TEXT, password_hash TEXT); CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id TEXT, expires_at INTEGER);');
    for (const role of ['admin', 'user']) {
        raw.prepare('INSERT INTO users (id,name,email,role) VALUES (?,?,?,?)').run(role, role, role + '@example.invalid', role);
        raw.prepare('INSERT INTO sessions VALUES (?,?,?)').run('session-' + role, role, Date.now() + 86400000);
    }
    let n = 0;
    const request = (name, receivedAt, extra = {}) => {
        const row = { id: `r${++n}`, name, phone: '', destination: '고비', status: '진행중', receivedAt, ...extra };
        raw.prepare('INSERT INTO requests (id,name,phone,destination,status,received_at,data,token) VALUES (?,?,?,?,?,?,?,?)')
            .run(row.id, row.name, row.phone, row.destination, row.status, receivedAt, JSON.stringify(row), 't' + n);
    };
    return { raw, DB, request };
}
const paid = (totalAmount, extra = {}) => ({ adult: 2, booking: { contractInfo: { totalAmount, depositStatus: '입금완료' }, ...extra } });
const sent = { activities: [{ type: 'quote_notification_queued' }] };
const year = (data, y) => data.years.find(item => item.year === y);

test('사업연도는 11월에 시작하고, 다음 해 여행의 이른 상담·예약은 그해 첫 달에 넣는다', () => {
    assert.deepEqual(performanceSlot('2026-11-01'), { year: 2027, month: 0 });
    assert.deepEqual(performanceSlot('2026-10-31'), { year: 2026, month: 11 });
    assert.deepEqual(performancePlace('2026-08-14', '2027-08-03'), { year: 2027, month: 0 });
    assert.deepEqual(performancePlace('2026-12-08', '2027-02-27'), { year: 2027, month: 1 });
    assert.deepEqual(performancePlace('2026-08-14', ''), { year: 2026, month: 9 });
    assert.equal(performancePlace('', '2027-01-01'), null);
});

test('지난 실적 표 붙여넣기: 세로·가로 모양을 읽고 못 읽은 칸은 빈칸으로 덮지 않는다', () => {
    const tall = readPastedTable('월\t상담건수\t예약확정 건수\t달성액\n11월\t5\t2\t₩1,200,000\n12월\t-\t\t300만\n합계\t5\t2\t4,200,000');
    assert.deepEqual(tall, [['inquiries', 0, '5'], ['bookings', 0, '2'], ['sales', 0, '1,200,000'], ['inquiries', 1, '-'], ['sales', 1, '3,000,000']]);
    const wide = readPastedTable('상담건수\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10\t11\t12');
    assert.deepEqual([wide.length, wide[0], wide[11]], [12, ['inquiries', 0, '1'], ['inquiries', 11, '12']]);
    assert.deepEqual(readPastedTable('안녕하세요'), []);
    assert.equal(pasteFrom('12', 'inquiries', 0), null);
    assert.deepEqual(pasteFrom('1\t2\n3\t4', 'bookings', 10), [['bookings', 10, '1'], ['travelers', 10, '2'], ['bookings', 11, '3'], ['travelers', 11, '4']]);
    const form = formOf(undefined);
    assert.equal(recordOf(form).inquiries[0], null);
    assert.equal(formGaps(form), 36, '인원은 달마다 적기 시작한 때만 센다');
    form.sales[3] = '-'; form.sales[4] = '0'; form.people = '12';
    const record = recordOf(form);
    assert.deepEqual([record.sales[3], record.sales[4], record.people, record.none], [null, 0, 12, ['sales-3']]);
    assert.deepEqual(formOf(record), form);
});

test('대시보드 그래프는 자료 없는 달에서 선을 끊고 눈금은 최댓값을 덮는다', () => {
    assert.equal(chartPaths([1, 2, null, 3, 4], 6).line.match(/M/g).length, 2);
    assert.deepEqual(chartPaths([null, 1, null], 3), { line: '', area: '' });
    for (const max of [0, 1, 7, 38, 1234, 98765432]) assert.ok(chartStep(max) * 3 >= max && chartStep(max) > 0, max);
    assert.equal(ringSlices([90, 10]).length, 2);
});

test('시트에서 복사한 줄을 읽고 빈칸은 자료 없음으로 둔다', () => {
    assert.deepEqual(parsePerformanceRow('₩1,000\t\t₩0\t4\t5\t6\t7\t8\t9\t10\t11\t-'), [1000, null, 0, 4, 5, 6, 7, 8, 9, 10, 11, null]);
    assert.deepEqual(parsePerformanceRow('- 2 3 4 5 6 7 8 9 10 11 12')[0], null);
    assert.equal(parsePerformanceRow('1 2 3'), 'invalid');
    assert.equal(parsePerformanceRow('1 2 3 4 5 6 7 8 9 10 11 107600.00%'), 'invalid');
    assert.equal(performanceChange(5, 0), null);
    assert.equal(performanceChangeText(-35), '▼ 35%');
});

test('상담은 고객마다 한 번, 투어확정은 예약금이 확인된 예약만 세고 시험 견적은 뺀다', async t => {
    const f = await fixture(t);
    f.request('가나', '2026-11-05T01:00:00Z', sent);
    f.request('다라(1안)', '2026-12-03T01:00:00Z', sent); f.request('다라(2안)', '2026-12-03T02:00:00Z', sent);
    f.request('여행 고객', '2026-12-04T01:00:00Z'); f.request('여행 고객', '2026-12-05T01:00:00Z');
    f.request('마바', '2026-08-14T01:00:00Z', { depart: '2027-08-03', ...paid(5000) });      // 2027년 여행 → 2027년 11월
    f.request('사아', '2026-12-08T01:00:00Z', { depart: '2027-02-27', ...paid(3000) });
    f.request('사아', '2026-12-09T01:00:00Z', sent);                                          // 이미 확정한 고객의 다른 안
    f.request('자차', '2026-12-10T01:00:00Z', { booking: { contractInfo: { totalAmount: 700, depositStatus: '미입금' } } });
    f.request('카타', '2026-12-10T01:00:00Z', { status: '보류', ...sent });
    // 코스 공유 견적: 고객 이름을 적었거나 예약이 된 것만 센다
    const share = { source: 'course-share', ...sent };
    f.request('여행 고객', '2026-12-10T01:00:00Z', share); f.request('은하수 호수 패키지 (3박 4일)', '2026-12-10T01:00:00Z', share);
    f.request('파하', '2026-12-10T01:00:00Z', share);
    f.request('은하수 남고비 7박8일', '2026-12-10T01:00:00Z', { ...share, ...paid(9000) });
    f.request('견적요청TEST', '2026-12-11T01:00:00Z', { phone: '010-1111-2222', ...paid(99999) });
    f.request('시험 전화', '2026-12-11T01:00:00Z', { phone: '01011112222', ...paid(99999) }); // 시험 견적과 같은 연락처
    // 관리자가 대신 접수했거나 링크를 열어 관리자 계정에 연결된 실제 고객도 센다
    f.raw.exec("CREATE TABLE IF NOT EXISTS customer_resource_links (source TEXT, resource_id TEXT, user_id TEXT, created_at TEXT)");
    f.raw.prepare("INSERT INTO customer_resource_links (source,resource_id,user_id,created_at) SELECT 'request', id, 'admin', '' FROM requests WHERE name IN ('가나','사아')").run();
    const data = await readAdminPerformance(f.DB, now);
    const y = year(data, 2027);
    assert.equal(data.currentYear, 2027);
    assert.deepEqual(y.months.slice(0, 3), [{ inquiries: 2, bookings: 1, people: 2, sales: 5000 }, { inquiries: 8, bookings: 2, people: 4, sales: 12000 }, { inquiries: null, bookings: null, people: null, sales: null }]);
    assert.equal(y.people, 6);
    assert.equal(data.pending, 4, '가나 · 다라 · 자차 · 파하');
    assert.equal(year(data, 2026).source, 'none');
    assert.equal(year(data, 2026).months[9].bookings, null, 'a year without entered figures is never shown as a partial count');
});

test('금액을 모르는 확정 예약이 있는 달의 매출은 작게 적지 않고 비운다', async t => {
    const f = await fixture(t);
    f.request('가', '2026-11-05T01:00:00Z', paid(5000));
    f.raw.prepare("INSERT INTO reservations (id,customer_name,status,total_price,created_at,start_date,deposit_status,travelers) VALUES ('p','나','confirmed',NULL,'2026-11-06 00:00:00','2027-05-01','paid',3)").run();
    const y = year(await readAdminPerformance(f.DB, now), 2027);
    assert.equal(y.months[0].bookings, 2);
    assert.equal(y.months[0].sales, null);
    assert.equal(y.people, 5);
    assert.equal(y.months[0].people, 5);
    f.raw.prepare("UPDATE reservations SET travelers = NULL WHERE id = 'p'").run();
    assert.equal(year(await readAdminPerformance(f.DB, now), 2027).months[0].people, null, '인원을 모르는 예약이 있으면 그 달 인원은 비운다');
});

test('실적은 관리자만 읽고 고치며, 공개 자료 주소로는 나가지 않고, 먼저 저장한 값을 덮지 않는다', async t => {
    const f = await fixture(t);
    const call = (path, role, init = {}) => app.request('http://local' + path, { ...init, headers: { 'content-type': 'application/json', ...(role ? { cookie: 'auth_session=session-' + role } : {}) } }, { DB: f.DB });
    assert.equal((await call('/')).status, 401);
    assert.equal((await call('/', 'user')).status, 403);
    const twelve = Array.from({ length: 12 }, (_, i) => i);
    const body = version => JSON.stringify({ version, record: { people: 50, inquiries: twelve, bookings: twelve, sales: twelve.map(i => i * 1000) } });
    assert.equal((await call('/2026', 'user', { method: 'PUT', body: body('') })).status, 403);
    assert.equal((await call('/2026', 'admin', { method: 'PUT', body: '{"version":"","record":{}}' })).status, 400);
    const saved = await call('/2026', 'admin', { method: 'PUT', body: body('') });
    assert.equal(saved.status, 200);
    assert.match(saved.headers.get('cache-control'), /no-store/);
    const data = await saved.json();
    assert.deepEqual([year(data, 2026).source, year(data, 2026).people, year(data, 2026).months[11].sales], ['stored', 50, 11000]);
    assert.equal(year(data, 2026).months[0].people, null, '월별 인원을 적지 않은 해는 0명이 아니라 자료 없음');
    assert.equal((await call('/2025', 'admin', { method: 'PUT', body: body('') })).status, 409);
    // 진행 중인 해에 적은 상담은 관리자에서 센 수에 더한다
    f.request('가', '2026-12-05T01:00:00Z');
    const extra = await (await call('/2027', 'admin', { method: 'PUT', body: JSON.stringify({ version: data.version, record: { people: null, inquiries: [2, ...Array(11).fill(null)], bookings: Array(12).fill(null), sales: Array(12).fill(null) } }) })).json();
    assert.equal(year(extra, 2027).source, 'live');
    assert.ok(!fs.readFileSync(new URL('../functions/api/data/[key].js', import.meta.url), 'utf8').includes(PERFORMANCE_KEY));
});

test('월별 확정 인원수를 저장하고, 잘못된 칸 수는 받지 않는다', async t => {
    const f = await fixture(t);
    const put = travelers => app.request('http://local/2026', { method: 'PUT', headers: { 'content-type': 'application/json', cookie: 'auth_session=session-admin' },
        body: JSON.stringify({ version: '', record: { people: 78, inquiries: Array(12).fill(1), bookings: Array(12).fill(1), travelers, sales: Array(12).fill(1000) } }) }, { DB: f.DB });
    assert.equal((await put([1, 2])).status, 400);
    const travelers = Array.from({ length: 12 }, (_, i) => i + 1);
    const saved = await (await put(travelers)).json();
    assert.deepEqual(year(saved, 2026).months.map(m => m.people), travelers);
    assert.deepEqual(saved.records[2026].travelers, travelers);
});

test('견주는 기간은 11월부터 이번 달까지다', () => {
    assert.equal(performanceSpan(0), '11월');
    assert.equal(performanceSpan(2), '11–1월');
});
