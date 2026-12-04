import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { build } from 'esbuild';
import { ensureSiteSchema } from '../functions/lib/siteSchema.ts';

const compiled = await build({ entryPoints: ['functions/lib/customerNotifications.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
const { dispatchCustomerNotification: dispatch, customerNoticeChannel, APPROVED_NOTIFICATION_PROFILE_ID } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].contents).toString('base64')}`);

// 휴대폰 번호 없이 이메일만 있는 고객(운영에서 알림 10건이 연속 실패한 경우)에게는 이메일로 안내한다.
async function fixture(t, { phone = '', email = 'guest@example.com', resendStatus = 200 } = {}) {
    const raw = new DatabaseSync(':memory:'); t.after(() => raw.close());
    const statement = (sql, args = []) => ({ bind: (...values) => statement(sql, values),
        async run() { return { meta: raw.prepare(sql).run(...args) }; },
        async all() { return { results: raw.prepare(sql).all(...args) }; },
        async first() { return raw.prepare(sql).get(...args) ?? null; },
        exec() { return /^\s*(select|pragma)/i.test(sql) ? { results: raw.prepare(sql).all(...args) } : { meta: raw.prepare(sql).run(...args), results: [] }; } });
    const DB = { prepare: sql => statement(sql), batch: async entries => entries.map(entry => entry.exec()) }; await ensureSiteSchema(DB);
    raw.exec('CREATE TABLE requests(id TEXT PRIMARY KEY,name TEXT,phone TEXT,token TEXT,status TEXT,data TEXT)');
    const data = { email, destination: '테렐지', depart: '2027-04-03', return_: '2027-04-04', adult: 2, quote: { name: '테렐지 견적' },
        booking: { contractInfo: { depositStatus: '입금대기', totalAmount: 4000000, depositAmount: 1000000, balanceAmount: 3000000 }, travelers: [{ passportNo: 'PRIVATE-PASSPORT' }] } };
    raw.prepare('INSERT INTO requests VALUES(?,?,?,?,?,?)').run('q1', '이메일 고객', phone, 'customer-token', '예약진행', JSON.stringify(data));
    const env = { DB, SOLAPI_API_KEY: 'mock-key', SOLAPI_API_SECRET: 'mock-secret', SOLAPI_PF_ID: APPROVED_NOTIFICATION_PROFILE_ID, RESEND_API_KEY: 'mock-resend' };
    const mails = [], kakao = [], original = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
        if (String(url).includes('solapi')) { kakao.push(JSON.parse(init.body)); return Response.json({ groupId: 'kakao-receipt', statusCode: '2000' }); }
        assert.equal(url, 'https://api.resend.com/emails'); mails.push(JSON.parse(init.body));
        return resendStatus === 200 ? Response.json({ id: `mail-${mails.length}` }) : Response.json({ message: '<b>invalid</b> recipient' }, { status: resendStatus });
    };
    t.after(() => { globalThis.fetch = original; });
    return { env, raw, mails, kakao };
}
const input = (kind, eventKey = `${kind}:event`) => ({ source: 'quote_booking', bookingId: 'q1', kind, eventKey });

test('경로 선택: 휴대폰이 있으면 알림톡, 없고 이메일만 있으면 이메일, 둘 다 없으면 없음', () => {
    assert.equal(customerNoticeChannel({ phone: '01012345678', email: 'a@b.co' }), 'kakao');
    assert.equal(customerNoticeChannel({ phone: '', email: 'a@b.co' }), 'email');
    assert.equal(customerNoticeChannel({ phone: '123', email: '' }), null);
});

test('휴대폰 번호가 없으면 같은 고객 링크를 담은 이메일로 보내고 이메일 경로로 기록한다', async t => {
    const { env, raw, mails, kakao } = await fixture(t);
    const result = await dispatch(env, input('request_received'));
    assert.equal(result.state, 'accepted'); assert.equal(result.providerId, 'mail-1'); assert.equal(kakao.length, 0);
    const mail = mails[0];
    assert.deepEqual(mail.to, ['guest@example.com']);
    assert.equal(mail.subject, '[몽골리아 은하수 여행사] 맞춤 여행 견적 요청 접수');
    assert.ok(mail.html.includes(`https://mongolia-milkyway.com/${encodeURI('내견적.html')}?t=customer-token`));
    assert.ok(mail.html.includes('이메일 고객님'));
    assert.ok(!mail.html.includes('PRIVATE-'));
    assert.equal(raw.prepare("SELECT channel FROM admin_delivery_attempts WHERE kind='request_received'").get().channel, 'email');
    // 같은 이벤트는 한 번만.
    const again = await dispatch(env, input('request_received')); assert.equal(again.duplicate, true); assert.equal(mails.length, 1);
});

test('예약금 안내 이메일에는 금액과 입금 계좌가 들어가고 HTML은 이스케이프된다', async t => {
    const { env, raw, mails } = await fixture(t);
    raw.prepare("UPDATE requests SET name=? WHERE id='q1'").run('<script>고객</script>');
    raw.prepare("UPDATE requests SET data=json_set(data,'$.decision',json('{\"status\":\"accepted\"}')) WHERE id='q1'").run();
    const result = await dispatch(env, input('deposit_requested'));
    assert.equal(result.state, 'accepted', result.error);
    assert.ok(mails[0].html.includes('1,000,000원'));
    assert.ok(mails[0].html.includes('&lt;script&gt;'));
    assert.ok(!mails[0].html.includes('<script>'));
});

test('휴대폰도 이메일도 없으면 예전처럼 연락처 확인 오류로 남고 아무것도 보내지 않는다', async t => {
    const { env, mails, kakao } = await fixture(t, { email: 'not-an-email' });
    const result = await dispatch(env, input('request_received'));
    assert.equal(result.state, 'failed'); assert.equal(result.error, '고객 연락처를 확인해 주세요.');
    assert.equal(mails.length + kakao.length, 0);
});

test('휴대폰 번호가 있으면 이메일이 있어도 알림톡만 보낸다', async t => {
    const { env, mails, kakao } = await fixture(t, { phone: '01012345678' });
    const result = await dispatch(env, input('request_received'));
    assert.equal(result.state, 'accepted'); assert.equal(kakao.length, 1); assert.equal(mails.length, 0);
});

test('메일 설정이 없거나 메일 서비스가 거절하면 이유를 남기고 실패로 기록한다', async t => {
    const { env, mails } = await fixture(t);
    let result = await dispatch({ ...env, RESEND_API_KEY: '' }, input('request_received', 'no-key'));
    assert.equal(result.state, 'failed'); assert.equal(result.error, '메일 발송 설정이 필요합니다.'); assert.equal(mails.length, 0);
    const rejected = await fixture(t, { resendStatus: 422 });
    result = await dispatch(rejected.env, input('request_received', 'rejected'));
    assert.equal(result.state, 'failed'); assert.equal(result.error, 'invalid recipient');
});
