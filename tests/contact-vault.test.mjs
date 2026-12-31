// 고객 연락처 암호화 저장(functions/lib/contactVault.ts)과 기록 정리(storedRecords.ts). 값은 모두 합성 자료다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { CONTACT_COLUMNS, LOOKUP_LENGTH, contactDatabase, contactLookup, contactSlots, contactVault } from '../functions/lib/contactVault.ts';
import { removeStoredPassportNumbers, sealStoredContacts } from '../functions/lib/storedRecords.ts';
import { claimRequestsByGoogleEmail, claimReservationsByGoogleEmail } from '../functions/lib/customerAccess.ts';
import { onRequestPatch, onRequestGet } from '../functions/api/requests/[id].js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { CONTACT_DATA_KEY: 'synthetic-test-key-synthetic-test-key-0001' };
const vault = await contactVault(env);

function sqlite() {
    const raw = new DatabaseSync(':memory:');
    raw.exec(fs.readFileSync(path.join(root, 'schema.sql'), 'utf8'));
    raw.exec(`CREATE TABLE reservations(id TEXT PRIMARY KEY,user_id TEXT,source TEXT,customer_name TEXT,customer_email TEXT,customer_phone TEXT,contract_data TEXT,document_content TEXT,created_at TEXT);
      CREATE TABLE quotes(id TEXT PRIMARY KEY,phone TEXT,email TEXT,document_content TEXT);
      CREATE TABLE inquiries(id TEXT PRIMARY KEY,email TEXT,message TEXT);`);
    const stmt = (sql, args = []) => ({
        bind: (...next) => stmt(sql, next),
        async all() { return { results: raw.prepare(sql).all(...args) }; },
        async first(column) { const row = raw.prepare(sql).get(...args) ?? null; return column ? row?.[column] ?? null : row; },
        async run() { const result = raw.prepare(sql).run(...args); return { meta: { changes: Number(result.changes) } }; },
        async raw() { return raw.prepare(sql).all(...args).map(row => Object.values(row)); },
    });
    return { raw, prepare: sql => stmt(sql), batch: async list => { const out = []; for (const item of list) out.push(await item.run()); return out; } };
}
const record = extra => ({ id: 'r1', token: 'token-synthetic-0001', name: '합성', phone: '01012345678', email: 'Synthetic@Example.com', kakaoId: 'a"b\\c', status: '진행중', adult: 1,
    booking: { travelers: [{ nameKo: '하나', phone: '01099998888', passportNo: 'M00000001' }, { nameKo: '둘', phone: '' }],
        contract: { signedAt: '2026-01-01T00:00:00Z', signImg: 'data:sig', termsVersion: 'v1', snapshot: { travelers: [{ nameKo: '하나', phone: '01099998888', passportNo: 'M00000001' }] } } }, ...extra });
const addRequest = (raw, rec, at = '2026-01-01') => raw.prepare('INSERT INTO requests(id,received_at,name,phone,status,data,token) VALUES(?,?,?,?,?,?,?)').run(rec.id, at, rec.name, rec.phone, rec.status, JSON.stringify(rec), rec.token);

test('값·JSON은 원래 글자 그대로 돌아오고 같은 값은 같은 글자가 된다', async () => {
    const text = JSON.stringify(record(), null, 1);
    const sealed = await vault.sealJson(text);
    for (const secret of ['01012345678', 'Synthetic@Example.com', '01099998888', 'a\\"b']) assert.ok(!sealed.includes(secret), secret);
    assert.ok(sealed.includes('"phone": ""'), '빈 값은 그대로');
    assert.deepEqual(JSON.parse(sealed).booking.travelers[0].nameKo, '하나');
    assert.equal(await vault.open(sealed), text);
    assert.equal(await vault.sealJson(sealed), sealed, '이미 암호화한 글은 바꾸지 않는다');
    const wrapped = JSON.stringify(JSON.stringify({ travelers: [{ phone: '01012345678' }] }));
    const sealedTwice = await vault.sealJson(wrapped);
    assert.ok(!sealedTwice.includes('01012345678')); assert.equal(await vault.open(sealedTwice), wrapped);
    assert.equal(await vault.seal('010-1234-5678'), await vault.seal('010-1234-5678'));
    assert.equal(await vault.lookup('010-1234-5678'), await vault.lookup('01012345678'));
    assert.equal(await vault.lookup(' SYNTHETIC@example.com '), (await vault.seal('Synthetic@Example.com')).slice(0, LOOKUP_LENGTH));
});

test('열쇠가 없거나 짧으면 아무것도 바꾸지 않고, 다른 열쇠로는 풀지 못해도 값을 잃지 않는다', async () => {
    const db = {};
    assert.equal(contactVault({}), null); assert.equal(contactVault({ CONTACT_DATA_KEY: 'short' }), null);
    assert.equal(contactDatabase(db, {}), db); assert.equal(await contactLookup({}, 'a@b.c'), '-');
    const other = await contactVault({ CONTACT_DATA_KEY: 'another-synthetic-key-another-synthetic-key' });
    const sealed = await vault.seal('01012345678');
    assert.equal(await other.open(sealed), sealed); assert.equal(await other.seal(sealed), sealed);
});

test('감싼 DB는 저장할 때 암호화하고 읽을 때 되돌리며, 옛 기록도 그대로 읽고 비교한다', async () => {
    const db = sqlite(), wrapped = contactDatabase(db, env);
    assert.equal(contactDatabase(wrapped, env), wrapped, '두 번 감싸지 않는다');
    addRequest(db.raw, record({ id: 'old', token: 'token-synthetic-old1' }));
    const rec = record(), data = JSON.stringify(rec);
    await wrapped.prepare('INSERT OR IGNORE INTO requests\n (id, received_at, name, phone, destination, budget, status, memo, data, token)\n VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind('r1', '2026-01-02', rec.name, rec.phone, '고비', '', '신규', '', data, rec.token).run();
    const stored = db.raw.prepare("SELECT * FROM requests WHERE id='r1'").get();
    assert.match(stored.phone, /^enc1\./); assert.ok(!stored.data.includes('01099998888')); assert.equal(stored.name, '합성');
    for (const id of ['old', 'r1']) {
        const row = await wrapped.prepare('SELECT * FROM requests WHERE id = ?').bind(id).first();
        assert.equal(row.phone, '01012345678'); assert.equal(JSON.parse(row.data).email, 'Synthetic@Example.com');
        // 읽은 글을 그대로 비교하는 동시 저장 확인(암호화 전·후 모두)
        const saved = await wrapped.prepare('UPDATE requests SET status = ?, phone = COALESCE(?, phone), data = ? WHERE id = ? AND data = ?').bind('완료', null, row.data, id, row.data).run();
        assert.equal(saved.meta.changes, 1, id);
        assert.equal((await wrapped.prepare('UPDATE requests SET status=? WHERE id=? AND data IS ?').bind('x', id, row.data + ' ').run()).meta.changes, 0);
    }
    assert.ok(!db.raw.prepare("SELECT data FROM requests WHERE id='old'").get().data.includes('01099998888'), '저장하면 옛 기록도 암호화된다');
    assert.equal((await wrapped.prepare('SELECT id FROM requests WHERE phone = ? AND received_at > ?').bind('01012345678', '2025').all()).results.length, 2);
    assert.deepEqual(await wrapped.prepare('select "phone" from "requests" where "requests"."id" = ?').bind('r1').raw(), [['01012345678']]);
    assert.equal(await wrapped.prepare('SELECT phone FROM requests WHERE id=?').bind('r1').first('phone'), '01012345678');
    const [first] = await wrapped.batch([wrapped.prepare("UPDATE requests SET phone=? WHERE id=? AND COALESCE(phone,'')=?").bind('01000001111', 'r1', '01012345678')]);
    assert.equal(first.meta.changes, 1); assert.match(db.raw.prepare("SELECT phone FROM requests WHERE id='r1'").get().phone, /^enc1\./);
    const nulls = await wrapped.prepare('UPDATE reservations SET contract_data=? WHERE id=? AND contract_data IS ?').bind('{}', 'none', null).run();
    assert.equal(nulls.meta.changes, 0);
});

test('Google 이메일 연결은 암호화 전·후 기록을 모두 찾는다', async () => {
    const db = sqlite(), wrapped = contactDatabase(db, env), user = { id: 'u1', googleId: 'g', role: 'user', email: 'synthetic@example.com' };
    addRequest(db.raw, record({ id: 'plain', token: 'token-synthetic-0002' })); addRequest(db.raw, record({ id: 'sealed', token: 'token-synthetic-0003' }));
    db.raw.prepare("INSERT INTO reservations(id,source,customer_email) VALUES('p','phone','synthetic@example.com'),('s','phone',?),('other','phone','x@example.com')").run(await vault.seal('Synthetic@example.com'));
    const sealed = await vault.sealJson(db.raw.prepare("SELECT data FROM requests WHERE id='sealed'").get().data);
    db.raw.prepare("UPDATE requests SET data=? WHERE id='sealed'").run(sealed);
    assert.equal(await claimRequestsByGoogleEmail({ ...env, DB: wrapped }, user), 2);
    assert.equal(await claimReservationsByGoogleEmail({ ...env, DB: wrapped }, user), 2);
});

test('관리자 견적 저장: 저장 값은 암호문, 응답은 원래 번호, 여권번호는 빠진다', async () => {
    const db = sqlite(), run = { ...env, ADMIN_TOKEN: 'synthetic-admin', DB: contactDatabase(db, env) };
    addRequest(db.raw, record());
    const headers = { 'x-admin-token': 'synthetic-admin', 'content-type': 'application/json' };
    const booking = { ...record().booking, notes: '메모' };
    const patched = await onRequestPatch({ env: run, params: { id: 'r1' }, request: new Request('https://example.com/api/requests/r1', { method: 'PATCH', headers, body: JSON.stringify({ booking, phone: '01055556666' }) }) });
    assert.equal(patched.status, 200, await patched.clone().text());
    const stored = db.raw.prepare("SELECT phone,data FROM requests WHERE id='r1'").get();
    assert.match(stored.phone, /^enc1\./); assert.ok(!/01055556666|01099998888/.test(stored.data));
    assert.equal('passportNo' in JSON.parse(stored.data).booking.travelers[0], false);
    const { item } = await (await onRequestGet({ env: run, params: { id: 'r1' }, request: new Request('https://example.com/api/requests/r1', { headers }) })).json();
    assert.equal(item.phone, '01055556666'); assert.equal(item.booking.travelers[0].phone, '01099998888');
});

test('functions의 모든 SQL에서 연락처 칸에 쓰는 값은 빠짐없이 암호화 대상으로 읽힌다', () => {
    const names = new Set(Object.values(CONTACT_COLUMNS).flatMap(columns => Object.keys(columns)));
    let checked = 0;
    (function walk(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const file = path.join(dir, entry.name);
            if (entry.isDirectory()) { walk(file); continue; }
            if (!/\.(ts|js|mjs)$/.test(file) || /contactVault|storedRecords/.test(file)) continue;
            for (const match of fs.readFileSync(file, 'utf8').matchAll(/\.prepare\(\s*(`(?:[^`\\]|\\[\s\S])*`|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g)) {
                const sql = match[1].slice(1, -1);
                assert.ok(!/\?\d/.test(sql), `번호 붙은 물음표는 쓰지 않는다: ${sql}`);
                const table = /^\s*(?:insert\s+(?:or\s+\w+\s+)?into|update)\s+(\w+)/i.exec(sql)?.[1];
                const columns = table && CONTACT_COLUMNS[table];
                if (!columns || sql.includes('${')) continue;
                const slots = contactSlots(sql).filter(slot => slot && !slot.compare).length;
                const written = /^\s*insert/i.test(sql) ? sql.slice(sql.indexOf('(') + 1, sql.indexOf(')')).split(',').filter(name => columns[name.trim()]).length
                    : sql.split(/\bwhere\b/i)[0].split(',').filter(part => { const m = /^\s*(?:update\s+\w+\s+set\s+)?(\w+)\s*=\s*(?:coalesce\()?\?/i.exec(part); return m && columns[m[1]]; }).length;
                assert.ok(slots >= written, sql); if (written) checked++;
            }
        }
    })(path.join(root, 'functions'));
    assert.ok(checked >= 8, `확인한 저장 SQL ${checked}개`); assert.ok(names.has('phone'));
    assert.equal(contactSlots('update "reservations" set "customer_phone" = ?, "notes" = ? where "reservations"."id" = ?').map(slot => slot?.kind || '').join(), 'value,,');
    assert.equal(contactSlots('SELECT * FROM users WHERE email = ?')[0], null, '로그인 계정 표는 대상이 아니다');
});

test('기록 정리: 건수만 세고, 실행하면 연락처를 암호화하며 다시 실행해도 같다', async () => {
    const db = sqlite(), wrapped = contactDatabase(db, env);
    addRequest(db.raw, record());
    db.raw.exec("INSERT INTO quotes(id,phone,email) VALUES('q','010-1111-2222','q@example.com'); INSERT INTO inquiries VALUES('i','i@example.com','문의')");
    const before = await sealStoredContacts(wrapped, vault, false);
    assert.deepEqual(before.requests, { total: 1, waiting: 1, changed: 0 }); assert.match(db.raw.prepare('SELECT phone FROM quotes').get().phone, /^010/);
    const done = await sealStoredContacts(wrapped, vault, true);
    assert.deepEqual([done.requests.changed, done.quotes.changed, done.inquiries.changed], [1, 1, 1]);
    const after = await sealStoredContacts(wrapped, vault, false);
    assert.ok(Object.values(after).every(count => count.waiting === 0));
    assert.equal((await wrapped.prepare('SELECT * FROM quotes').first()).phone, '010-1111-2222');
});

test('여권번호 정리: 여행자 정보와 서명된 계약 사본의 번호만 지우고 나머지는 그대로 둔다', async () => {
    const db = sqlite(), wrapped = contactDatabase(db, env), rec = record({ return_: '2027-05-01' });
    addRequest(db.raw, rec); addRequest(db.raw, record({ id: 'r2', token: 't2', booking: { travelers: [{ nameKo: '셋', passportNo: '' }] } })); addRequest(db.raw, record({ id: 'r3', token: 't3', booking: null }));
    db.raw.prepare("INSERT INTO requests(id,data) VALUES('bad','{\"passportNo\"')").run();
    await sealStoredContacts(wrapped, vault, true);
    const count = await removeStoredPassportNumbers(wrapped, false, '2026-12-31');
    assert.deepEqual(count, { total: 4, records: 1, travelerNumbers: 1, contractRecords: 1, contractNumbers: 1, upcoming: 1, changed: 0, waiting: 2, unreadable: 1 });
    assert.ok(!JSON.stringify(count).includes('M0000'));
    assert.equal((await removeStoredPassportNumbers(wrapped, true, '2026-12-31')).changed, 2);
    const left = JSON.parse((await wrapped.prepare('SELECT data FROM requests WHERE id=?').bind('r1').first()).data);
    const expected = structuredClone(rec); delete expected.booking.travelers[0].passportNo; delete expected.booking.contract.snapshot.travelers[0].passportNo;
    assert.deepEqual(left, expected);
    const again = await removeStoredPassportNumbers(wrapped, false, '2026-12-31');
    assert.deepEqual([again.records, again.travelerNumbers, again.contractNumbers, again.waiting], [0, 0, 0, 0]);
});
