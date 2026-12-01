// 투어 상세 갱신(2026-11-27 디자인 ‘투어 상품 상세’): 목차 · 투어 가격 · 여행 후기 요약(동행 유형·좋았던 점) · 유의 사항 · 자주 묻는 질문.
// 서버 검사는 실제 Hono·Lucia·SQLite를 쓰고 운영 자료·외부 서비스에는 닿지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { build } from 'esbuild';
import { Hono } from 'hono';
import { ensureSiteSchema } from '../functions/lib/siteSchema.ts';

const load = async (entry, options = {}) => {
    const out = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', ...options });
    return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
};
const o = await load('src/components/review/reviewOptions.ts');
const read = (file) => readFileSync(file, 'utf8');

test('후기 고르기 항목: 저장한 적 없으면 기본 목록, 잘못된 값·빈 이름·겹친 id는 버린다', () => {
    assert.deepEqual(o.parseReviewOptions(undefined), o.DEFAULT_REVIEW_OPTIONS);
    assert.deepEqual(o.parseReviewOptions('{broken'), o.DEFAULT_REVIEW_OPTIONS);
    assert.equal(o.DEFAULT_REVIEW_OPTIONS.points.length, 6, '후기 작성 디자인의 좋았던 점 여섯 가지(풍경 추가)');
    const parsed = o.parseReviewOptions(JSON.stringify({
        companions: [{ id: 'family', label: ' 가족  여행 ' }, { id: 'family', label: '겹침' }, { id: '', label: '이름만' }, { id: 'x y!', label: '부부 여행' }],
        points: [{ id: 'food', label: '' }],
    }));
    assert.deepEqual(parsed.companions, [{ id: 'family', label: '가족 여행' }, { id: 'xy', label: '부부 여행' }]);
    assert.deepEqual(parsed.points, o.DEFAULT_REVIEW_OPTIONS.points, '한쪽 목록이 비면 그쪽만 기본 목록');
    assert.equal(o.parseReviewOptions({ points: Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, label: `항목 ${i}` })) }).points.length, o.REVIEW_OPTION_MAX);
    assert.equal(o.newReviewOptionId([{ id: 'opt1', label: 'a' }, { id: 'opt3', label: 'b' }]), 'opt4');
});

test('후기 요약: 가장 많이 고른 동행 유형과 좋았던 점별 수 — 고른 적 없는 항목·지운 항목은 뺀다', () => {
    const reviews = [
        { companion: 'family', liked: ['food', 'guide'] },
        { companion: 'friends', liked: ['guide'] },
        { companion: 'friends', liked: ['guide', 'gone'] },
        { companion: 'removed', liked: [] },
        { companion: '', liked: [] },
    ];
    const s = o.summariseReviewTags(reviews, o.DEFAULT_REVIEW_OPTIONS);
    assert.equal(s.companion, '친구 여행');
    assert.deepEqual(s.points.map((p) => [p.id, p.count]), [['food', 1], ['guide', 3]]);
    assert.deepEqual(o.summariseReviewTags([{ companion: '', liked: [] }], o.DEFAULT_REVIEW_OPTIONS), { companion: '', points: [] });
    // 저장 값 읽기
    assert.deepEqual(o.parseLikedPoints('["food","food","bad id!"," guide "]'), ['food', 'badid', 'guide']);
    assert.deepEqual(o.parseLikedPoints(null), []);
    assert.deepEqual(o.parseLikedPoints('{not json'), []);
    // ‘“가족 여행”으로 좋아요’의 조사
    assert.equal(o.roParticle('가족 여행'), '으로');
    assert.equal(o.roParticle('친구'), '로');
    assert.equal(o.roParticle('커플'), '로');
});

test('목차·구역: 투어 소개 · 일정 · 포함 사항 · 투어 가격 · 후기 · 유의 사항 · FAQ, PC·휴대폰이 같은 부품을 쓴다', () => {
    const data = read('src/components/product/detail/productDetailData.ts');
    const tabs = data.slice(data.indexOf('export function detailTabs'), data.indexOf('export function scrollToSection'));
    const order = [...tabs.matchAll(/id: '(td-[a-z]+)', label: '([^']+)'/g)].map((m) => `${m[1]}:${m[2]}`);
    assert.deepEqual(order, ['td-about:투어 소개', 'td-plan:일정', 'td-incl:포함 사항', 'td-price:투어 가격', 'td-rev:후기', 'td-notice:유의 사항', 'td-faq:FAQ']);
    assert.match(tabs, /f\.hasPrice && \{ id: 'td-price'/, '인원별 요금이 없으면 투어 가격 칸을 뺀다');
    assert.match(tabs, /f\.hasNotice && \{ id: 'td-notice'/);
    assert.match(data, /hasNotice: !!noticeTemplate\(\),/, '유의 사항은 모든 상품 공통 — 디자인 블록이 없는 상품에도 보인다');
    assert.match(data, /if \(own\) return own;\n\s*if \(!def\) return null;\n\s*return \(key: string\) => shared\[key\] \|\| def\.fields\.find\(\(f\) => f\.key === key\)\?\.default \|\| '';/);
    for (const file of ['src/components/product-desktop/ProductDetailDesktop.tsx', 'src/components/product-mobile/ProductDetailMobile.tsx']) {
        const src = read(file);
        const at = (text) => { const i = src.indexOf(text); assert.ok(i > 0, `${file}: ${text}`); return i; };
        const ids = ['id="td-about"', 'id="td-plan"', 'id="td-incl"', 'id="td-price"', 'id="td-rev"', 'id="td-notice"', 'id="td-faq"'].map(at);
        assert.deepEqual(ids, ids.slice().sort((a, b) => a - b), `${file}: 구역 순서`);
        assert.match(src, /<TourPriceTable pricing=\{pricing\}/, '표의 줄을 누르면 예약 상자와 같은 pricing이 바뀐다');
        assert.match(src, /<ReviewSection reviews=\{shownReviews\}/);
        assert.match(src, /<NoticeSection product=\{product\}/);
        assert.match(src, /<FaqFolds items=\{faq\}/);
        assert.doesNotMatch(src, /DesignFaqFolds|DesignNoticeFold|유의 사항·FAQ/);
    }
    const blocks = read('src/components/product/detail/TourDetailBlocks.tsx');
    assert.match(blocks, /onClick=\{\(\) => setPeople\(o\.people\)\} aria-pressed=\{on\}/);
    assert.match(blocks, /\{open \? '후기 접기' : `여행후기 \$\{count\}건 보기`\}/);
    assert.match(blocks, /const TOUR_LINES_SHOWN = 4;/);
    assert.match(blocks, /const v = useNoticeValues\(product\);/);
    // 휴대폰 예약 줄: 카카오톡 상담 · 찜 · 예약하기(바로 예약 화면으로) + 손잡이로 펼치는 예약 인원·금액 판
    const mobile = read('src/components/product-mobile/ProductDetailMobile.tsx');
    assert.match(mobile, /<a href=\{KAKAO_CHANNEL_CHAT_URL\} target="_blank" rel="noopener noreferrer" aria-label="카카오톡 상담"/);
    assert.match(mobile, /<button type="button" onClick=\{onBook\}\n\s*style=\{\{ flex: '1 1 auto', height: 52, border: 'none', borderRadius: 9999, background: SD\.mint500, color: SD\.white/);
    assert.match(mobile, /onClick=\{toggleSheet\} aria-expanded=\{sheet\} aria-label="예약 인원·금액 보기"/);
});

test('자주 묻는 질문: 상품 질문 먼저 + 공통 질문, 공통이 없으면 예전 디자인 블록 질문, 다 없으면 기본 질문', () => {
    const data = read('src/components/product/detail/productDetailData.ts');
    assert.match(data, /if \(!isFetched\) return own;\n\s*return mergeFaqItems\(own, common\.length > 0 \? common : design\);/);
    assert.match(data, /const merged = \[\.\.\.own, \.\.\.shared\.filter\(\(f\) => f && f\.q && !seen\.has\(faqKey\(f\.q\)\)\)\];\n\s*return merged\.length > 0 \? merged : DEFAULT_PRODUCT_FAQS;/);
    const tab = read('src/pages/AdminProductManage.tsx');
    assert.match(tab, /\{ value: 'faq', label: 'FAQ' \}/);
    assert.match(tab, /<ProductFaqEditor faqs=\{formData\.faqs \|\| \[\]\} blocks=\{formData\.detailBlocks \|\| \[\]\}/);
    const faqTab = read('src/components/admin/ProductFaqEditor.tsx');
    assert.match(faqTab, /api\.tourFaqs\.saveBulk\(clean\)/, '공통 질문은 상품 저장과 따로 /api/tour-faqs에 저장');
    assert.match(faqTab, /designRows\.length > 0 \? designRows : TOUR_FAQ_STARTER_ROWS/, '저장 전에는 지금 상품 페이지 질문 → 기본 질문으로 채운다');
});

// ── 서버: 후기의 동행 유형·좋았던 점 ──
async function fixture(t) {
    const reviews = (await load('functions/api/reviews.ts')).default;
    const raw = new DatabaseSync(':memory:', { enableDoubleQuotedStringLiterals: true });
    t.after(() => raw.close());
    const statement = (sql, args = []) => ({
        bind: (...values) => statement(sql, values),
        first: async () => raw.prepare(sql).get(...args) ?? null,
        all: async () => ({ results: raw.prepare(sql).all(...args) }),
        raw: async () => raw.prepare(sql).all(...args).map((row) => Object.values(row)),
        run: async () => ({ meta: raw.prepare(sql).run(...args) }),
        exec: () => (/^\s*(SELECT|PRAGMA)/i.test(sql) ? { results: raw.prepare(sql).all(...args) } : { meta: raw.prepare(sql).run(...args), results: [] }),
    });
    const DB = { prepare: (sql) => statement(sql), batch: async (rows) => rows.map((row) => row.exec()) };
    await ensureSiteSchema(DB);
    raw.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,google_id TEXT,email TEXT,name TEXT,role TEXT,avatar_url TEXT,password_hash TEXT);
        CREATE TABLE sessions(id TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);`);
    for (const id of ['admin', 'owner', 'other']) {
        raw.prepare('INSERT INTO users(id,google_id,email,name,role) VALUES(?,?,?,?,?)').run(id, `google-${id}`, `${id}@example.invalid`, id, id === 'admin' ? 'admin' : 'user');
        raw.prepare('INSERT INTO sessions VALUES(?,?,?)').run(`test-${id}`, id, Date.now() + 86400000);
    }
    const app = new Hono();
    app.route('/reviews', reviews);
    const request = (path, { user, method = 'GET', body } = {}) => app.request('https://site.test' + path, {
        method, headers: { ...(user ? { cookie: `auth_session=test-${user}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }, { DB, ENVIRONMENT: 'production' });
    return { raw, request };
}

test('후기 저장: 동행 유형·좋았던 점을 함께 저장하고, 모양이 틀린 값은 버리며, 남의 후기는 고칠 수 없다', async (t) => {
    const f = await fixture(t);
    assert.deepEqual(f.raw.prepare("SELECT name FROM pragma_table_info('reviews') WHERE name IN ('companion','liked_points') ORDER BY name").all().map((r) => r.name), ['companion', 'liked_points']);

    const created = await f.request('/reviews', { user: 'owner', method: 'POST', body: {
        product_id: 'p1', product_name: '테스트 투어', rating: 5, content: '정말 즐거운 여행이었습니다.', companion: 'family', liked_points: ['food', 'guide', 'food', '<script>', 7],
    } });
    assert.equal(created.status, 200);
    const { id } = await created.json();
    const stored = () => f.raw.prepare('SELECT companion, liked_points FROM reviews WHERE id = ?').get(id);
    assert.deepEqual({ ...stored() }, { companion: 'family', liked_points: '["food","guide"]' });

    // 목록 응답에 그대로 실린다(상품 상세가 센다)
    const listed = (await (await f.request('/reviews?product_id=p1&approved=1')).json())[0];
    assert.equal(listed.companion, 'family');
    assert.equal(listed.liked_points, '["food","guide"]');

    // 고르지 않은 후기는 빈 값
    const plain = await (await f.request('/reviews', { user: 'owner', method: 'POST', body: { product_name: '테스트 투어', rating: 4, content: '고르지 않고 쓴 후기입니다.' } })).json();
    assert.deepEqual({ ...f.raw.prepare('SELECT companion, liked_points FROM reviews WHERE id = ?').get(plain.id) }, { companion: '', liked_points: '[]' });

    // 남은 고칠 수 없고, 글쓴이·관리자는 고친다(예전 후기에 관리자가 붙이는 경우)
    assert.equal((await f.request(`/reviews/${id}`, { user: 'other', method: 'PUT', body: { companion: 'solo' } })).status, 403);
    assert.equal(stored().companion, 'family');
    assert.equal((await f.request(`/reviews/${id}`, { user: 'admin', method: 'PUT', body: { companion: 'bad value!', liked_points: ['schedule'] } })).status, 200);
    assert.deepEqual({ ...stored() }, { companion: '', liked_points: '["schedule"]' });
    assert.equal((await f.request(`/reviews/${id}`, { user: 'owner', method: 'PUT', body: { companion: 'couple' } })).status, 200);
    assert.deepEqual({ ...stored() }, { companion: 'couple', liked_points: '["schedule"]' }, '보내지 않은 칸은 그대로 둔다');
});
