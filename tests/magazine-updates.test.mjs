import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { build } from 'esbuild';
import { ensureSiteSchema } from '../functions/lib/siteSchema.ts';
import { readMagazineRows } from '../functions/lib/magazineRows.ts';

// 매거진 API(2026-11-30): 순서(sort_order)·인기 게시물(is_featured)·태그(tag)를 저장하고,
// PUT은 보낸 칸만 바꾼다(순서만·카테고리만 보내도 본문·사진이 지워지지 않는다).
const bundle = await build({ entryPoints: ['functions/api/magazines.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
const app = (await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`)).default;
app.onError((error, c) => c.json({ error: error.cause?.message || error.message }, 500));

async function fixture(t) {
    const raw = new DatabaseSync(':memory:'); t.after(() => raw.close());
    const statement = (sql, args = []) => ({ bind: (...values) => statement(sql, values),
        async run() { return { meta: raw.prepare(sql).run(...args) }; },
        async all() { return { results: raw.prepare(sql).all(...args) }; },
        async first() { return raw.prepare(sql).get(...args) ?? null; },
        async raw() { return raw.prepare(sql).all(...args).map(row => Object.values(row)); },
        exec() { return /^\s*(select|pragma)/i.test(sql) ? { results: raw.prepare(sql).all(...args) } : { meta: raw.prepare(sql).run(...args) }; } });
    const DB = { prepare: sql => statement(sql), async batch(entries) {
        raw.exec('BEGIN'); try { const result = entries.map(entry => entry.exec()); raw.exec('COMMIT'); return result; }
        catch (reason) { raw.exec('ROLLBACK'); throw reason; }
    } }; await ensureSiteSchema(DB);
    raw.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,google_id TEXT,email TEXT,name TEXT,role TEXT,avatar_url TEXT,password_hash TEXT);
        CREATE TABLE sessions(id TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);`);
    raw.prepare('INSERT INTO users(id,email,name,role) VALUES(?,?,?,?)').run('admin', 'admin@example.invalid', '로컬 테스트', 'admin');
    raw.prepare('INSERT INTO sessions VALUES(?,?,?)').run('magazine-admin', 'admin', Date.now() + 86400000);
    raw.prepare(`INSERT INTO magazines(id,title,subtitle,content,thumbnail,category,author,is_published,created_at) VALUES(?,?,?,?,?,?,?,?,?)`)
        .run('old', '먼저 쓴 글', '요약', '<p>본문</p>', '/img/a.webp', '여행 팁', '볼라', 1, '2026-11-01 00:00:00');
    raw.prepare(`INSERT INTO magazines(id,title,category,is_published,created_at) VALUES(?,?,?,?,?)`)
        .run('new', '나중에 쓴 글', '여행 팁', 1, '2026-11-20 00:00:00');
    const read = id => ({ ...raw.prepare('SELECT * FROM magazines WHERE id=?').get(id) });
    const request = (path, { body, method = 'PUT', admin = true } = {}) => app.request(path, { method, headers: {
        ...(admin ? { cookie: 'auth_session=magazine-admin' } : {}), 'Content-Type': 'application/json',
    }, body: body === undefined ? undefined : JSON.stringify(body) }, { DB });
    return { raw, read, request };
}

test('매거진 표에 순서·인기·태그 칸이 생긴다', async t => {
    const { raw } = await fixture(t);
    const columns = raw.prepare('PRAGMA table_info(magazines)').all().map(c => c.name);
    for (const name of ['sort_order', 'is_featured', 'tag']) assert.ok(columns.includes(name), name);
});

test('순서만 보내면 순서만 바뀌고 본문·사진·발행 상태는 그대로다', async t => {
    const { request, read } = await fixture(t), original = read('old');
    const res = await request('/old', { body: { order: 2 } });
    assert.equal(res.status, 200);
    const after = read('old');
    assert.equal(after.sort_order, 2);
    for (const key of ['title', 'subtitle', 'content', 'thumbnail', 'category', 'author', 'is_published']) assert.equal(after[key], original[key], key);
});

test('카테고리만 보내도 다른 칸을 지우지 않는다(카테고리 이름 바꾸기)', async t => {
    const { request, read } = await fixture(t), original = read('old');
    assert.equal((await request('/old', { body: { category: '여행 팁2' } })).status, 200);
    assert.deepEqual({ ...read('old'), updated_at: original.updated_at }, { ...original, category: '여행 팁2' });
});

test('인기 게시물과 태그를 저장하고, 빈 제목은 거절한다', async t => {
    const { request, read } = await fixture(t);
    assert.equal((await request('/new', { body: { is_featured: true, tag: '은하수, 겨울여행' } })).status, 200);
    assert.equal(read('new').is_featured, 1); assert.equal(read('new').tag, '은하수, 겨울여행');
    assert.equal((await request('/new', { body: { is_featured: false } })).status, 200);
    assert.equal(read('new').is_featured, 0); assert.equal(read('new').tag, '은하수, 겨울여행', '보내지 않은 태그는 그대로');
    assert.equal((await request('/new', { body: { title: '  ' } })).status, 400);
    assert.equal(read('new').title, '나중에 쓴 글');
});

test('새 글은 순서·인기·태그와 함께 만들어지고, 목록은 순서(작은 수 먼저) → 최근 글 순으로 order 이름도 함께 내려 준다', async t => {
    const { request } = await fixture(t);
    const created = await request('/', { method: 'POST', body: { id: 'fresh', title: '새 글', category: '여행 팁', is_published: true, is_featured: true, tag: '태그', order: 0 } });
    assert.equal(created.status, 200);
    assert.equal((await request('/old', { body: { order: 1 } })).status, 200);
    assert.equal((await request('/new', { body: { order: 2 } })).status, 200);
    const list = await (await request('/', { method: 'GET' })).json();
    assert.deepEqual(list.map(m => m.id), ['fresh', 'old', 'new'], '0(새 글)이 맨 앞, 그다음 1·2');
    assert.equal(list[0].is_featured, 1); assert.equal(list[0].tag, '태그'); assert.equal(list[1].order, 1);
});

test('?summary=1은 본문을 빼고 목록 화면이 쓰는 칸·순서·공개 범위를 그대로 준다', async t => {
    const { raw, request } = await fixture(t);
    raw.prepare('INSERT INTO magazines(id,title,content,is_published,created_at) VALUES(?,?,?,?,?)').run('draft', '임시 글', '<p>비공개</p>', 0, '2026-11-10 00:00:00');
    const get = async (path, admin) => (await request(path, { method: 'GET', admin })).json();
    for (const admin of [false, true]) {
        const full = await get('/', admin), summary = await get('/?summary=1', admin);
        assert.deepEqual(summary.map(m => m.id), full.map(m => m.id));
        assert.equal(summary.some(m => m.id === 'draft'), admin);
        assert.ok(summary.every(m => !('content' in m)));
        summary.forEach((m, i) => { for (const [key, value] of Object.entries(m)) assert.deepEqual(value, full[i][key], key); });
        for (const key of ['title', 'subtitle', 'thumbnail', 'category', 'is_published', 'order', 'created_at']) assert.ok(key in summary[0], key);
    }
    assert.match((await get('/', false)).find(m => m.id === 'old').content, /본문/);
});

test('?summary=1도 옛 is_active로 숨긴 글을 고객에게 내려 주지 않는다', async t => {
    const { raw, request } = await fixture(t);
    raw.exec('ALTER TABLE magazines ADD COLUMN is_active INTEGER DEFAULT 1');
    raw.prepare('UPDATE magazines SET is_active=0 WHERE id=?').run('old');
    const rows = await (await request('/?summary=1', { method: 'GET', admin: false })).json();
    assert.deepEqual(rows.map(m => m.id), ['new']);
});

test('/search-text는 공개 글의 본문 글자만 주고, 사진이 통째로 든 큰 본문은 싣지 않는다', async t => {
    const { raw, request } = await fixture(t);
    raw.prepare('UPDATE magazines SET content=? WHERE id=?').run('<h2>환전&nbsp;방법</h2><p><img src="/img/secret-file.webp">투그릭</p>', 'old');
    raw.prepare('UPDATE magazines SET content=? WHERE id=?').run(`<p>글</p><img src="data:image/png;base64,${'A'.repeat(300_001)}">`, 'new');
    raw.prepare('INSERT INTO magazines(id,title,content,is_published) VALUES(?,?,?,?)').run('draft', '임시 글', '<p>비공개</p>', 0);
    const res = await request('/search-text', { method: 'GET', admin: false });
    assert.equal(res.status, 200);
    const rows = Object.fromEntries((await res.json()).map(row => [row.id, row.text]));
    assert.deepEqual(Object.keys(rows).sort(), ['new', 'old']);
    assert.equal(rows.old, '환전 방법 투그릭');
    assert.equal(rows.new, '');
});

test('검색 노출 문서·sitemap용 목록은 본문을 읽지 않는다', async t => {
    const { raw } = await fixture(t);
    raw.exec('ALTER TABLE magazines ADD COLUMN is_active INTEGER DEFAULT 1');
    const sqls = [];
    const db = { prepare: sql => { sqls.push(sql); return { all: async () => ({ results: raw.prepare(sql).all() }) }; } };
    const rows = await readMagazineRows(db, 'created_at DESC');
    assert.deepEqual(rows.map(row => row.id), ['new', 'old']);
    assert.ok(rows.every(row => !('content' in row) && 'is_active' in row && 'title' in row));
    assert.ok(sqls.every(sql => !/content|\*/.test(sql)));
});
