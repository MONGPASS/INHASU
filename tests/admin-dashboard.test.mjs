import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { dashboardAnswerRate, dashboardAvailability, dashboardDailyNew, dashboardDate, dashboardNumber, dashboardPeriod,
    dashboardRevenue, dashboardSeoulDate, dashboardShortRange, dashboardTaskCards, dashboardTimestamp, dashboardDepartures, dashboardMonthRange } from '../src/utils/adminDashboard.ts';

const require = createRequire(import.meta.url);
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { MemoryRouter } = require('react-router-dom');

// Render the shipped dashboard body. Only its surrounding app shell and shared
// context adapter are substituted; no duplicated card or list renderer is used.
const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../src/pages/AdminDashboard.tsx', import.meta.url))],
    bundle: true, format: 'cjs', platform: 'node', packages: 'external', jsx: 'automatic', write: false,
    loader: { '.css': 'empty' },
    plugins: [{ name: 'dashboard-shell', setup(builder) {
        builder.onResolve({ filter: /\/AdminLayout$/ }, () => ({ path: 'layout', namespace: 'dashboard-test' }));
        builder.onResolve({ filter: /\/AdminWorkspaceContext$/ }, () => ({ path: 'context', namespace: 'dashboard-test' }));
        builder.onResolve({ filter: /\.css$/ }, () => ({ path: 'styles', namespace: 'dashboard-test' }));
        builder.onLoad({ filter: /.*/, namespace: 'dashboard-test' }, args => ({ loader: 'tsx', resolveDir: fileURLToPath(new URL('..', import.meta.url)), contents: args.path === 'styles'
            ? 'export default {};' : args.path === 'layout'
            ? 'export const AdminLayout = ({children}) => <main>{children}</main>;'
            : 'export const useAdminWorkspace = () => globalThis.__dashboardWorkspaceFixture;' }));
    } }],
});
const module = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, module, module.exports);
const { AdminDashboardBody, AdminDashboard } = module.exports;

const booking = (id, type, amount) => ({ id, key: `${type}:${id}`, type, reservationNumber: `예약-${id}`,
    customerName: type === 'product' ? '상품 고객' : '견적 고객', productName: '중앙 몽골 3일', email: '', phone: '',
    status: 'confirmed', statusLabel: '예약 확정', totalAmount: amount, startDate: '2026-10-14', endDate: '2026-10-16',
    createdAt: '2026-10-13T15:05:00Z', href: type === 'product' ? `/admin/reservations?id=${id}` : `/admin/quote-desk/bookings?id=${id}`,
    depositPaid: true, depositReported: false, contractSigned: true });
const inquiry = (id, type, pending = true) => ({ id, key: `${type}:${id}`, type, name: `${id} 고객`, destination: '고비 사막',
    email: '', phone: '', status: 'new', statusLabel: '신규', createdAt: '2026-10-13T15:10:00Z', pending,
    href: type === 'quote_request' ? `/admin/quote-desk/inbox?id=${id}` : `/admin/customer-workspace/legacy-quote/${id}` });
const fixture = () => ({ generatedAt: '2026-10-13T15:15:00Z', today: '2026-10-14',
    bookings: [booking('product-1', 'product', 0), booking('quote-1', 'quote_booking', 3300000)],
    inquiries: [inquiry('custom-request', 'quote_request'), inquiry('legacy-request', 'legacy_quote'), inquiry('answered-request', 'legacy_quote', false)],
    products: [], searchItems: [], tasks: [
        { key: 'deposit:product-1', kind: 'deposit_report', title: '상품 고객 입금 신고 확인', description: '한국시간 오늘 신고',
            href: '/admin/reservations?id=product-1', createdAt: '', priority: 'urgent' },
        { key: 'contract:quote-1', kind: 'contract', title: '견적 고객 계약 확인', description: '서명 후 최종 확정',
            href: '/admin/quote-desk/bookings?id=quote-1', createdAt: '', priority: 'normal' },
    ], warnings: [], availability: { reservations: true, requests: true, quotes: true, products: true },
    // Deliberately different from this shortened fixture: the server is the count source.
    metrics: { todayReservations: 41, unpaidReservations: 9, newQuotes: 15, ongoingTours: 4, confirmedSales: 7654321, depositReports: 2 },
});
// 실적 숫자는 지어낸 값이다(실제 매출은 코드에 두지 않는다).
const months = (fill, from = 0, until = 11) => Array.from({ length: 12 }, (_, i) => i >= from && i <= until ? fill(i) : { inquiries: null, bookings: null, people: null, sales: null });
const performance = () => ({ loading: false, error: '', refresh: async () => {}, setData: () => {}, data: {
    today: '2026-12-24', currentYear: 2027, pending: 3, skipped: 0, version: '', records: {}, years: [
        { year: 2025, people: 100, source: 'stored', months: months(() => ({ inquiries: 10, bookings: 2, people: null, sales: 1000000 })) },
        { year: 2026, people: 120, source: 'stored', months: months(i => ({ inquiries: 20, bookings: 3, people: null, sales: i === 0 ? 0 : 2000000 }), 0, 10) },
        { year: 2027, people: 8, source: 'live', months: months(() => ({ inquiries: 10, bookings: 2, people: 3, sales: 7654321 }), 0, 1) },
    ] } });
const render = (state) => renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ['/admin'] },
    React.createElement(AdminDashboardBody, { loading: false, error: '', refresh: async () => {}, performance: { ...performance(), data: null, loading: !!state.loading }, ...state })));

test('대시보드는 서버 통합 집계를 그대로 사용하고 팀 금액 0원을 표시한다', () => {
    const data = fixture();
    const before = structuredClone(data);
    const html = render({ data });
    assert.ok(html.includes('답변 대기 견적: 15건'));
    assert.ok(html.includes('0원'));
    assert.ok(html.includes('3,300,000원'));
    assert.ok(!html.includes('9,900,000원'));
    assert.deepEqual(data, before);
});

test('최근 상품·견적 예약과 신규 문의를 각 원본 상세 주소로 연결한다', () => {
    const html = render({ data: fixture() });
    for (const href of ['/admin/reservations?id=product-1', '/admin/quote-desk/bookings?id=quote-1',
        '/admin/quote-desk/inbox?id=custom-request', '/admin/customer-workspace/legacy-quote/legacy-request']) assert.ok(html.includes(`href="${href}"`), href);
    // 옛 맞춤견적 관리(/admin/quotes)는 지웠다 — 견적 바로가기는 모두 새 견적 문의로 간다
    assert.ok(!html.includes('href="/admin/quotes'), 'old quotes page link');
    assert.ok(html.includes('href="/admin/quote-desk/inbox"'), 'quote inbox link');
    assert.ok(html.includes('상품 예약'));
    assert.ok(html.includes('견적 예약'));
    assert.ok(!html.includes('오늘 처리할 일') && !html.includes('견적 고객 계약 확인'), 'the work queue is gone');
    assert.ok(!html.includes('answered-request 고객'), 'answered inquiries are not new work');
    assert.ok(html.includes('2026.10.14 ~ 2026.10.16'));
});

test('부분 조회 실패에는 영향 집계를 0으로 표시하지 않고 확인한 예약과 경고를 함께 표시한다', () => {
    const data = fixture();
    data.availability.requests = false;
    data.warnings = ['견적 예약·문의 자료를 불러오지 못했습니다.'];
    data.metrics = { todayReservations: null, unpaidReservations: null, newQuotes: null, ongoingTours: null, confirmedSales: null, depositReports: null };
    data.bookings = [data.bookings[0]];
    data.tasks = [];
    data.inquiries = [];
    const html = render({ data });
    assert.ok(html.includes('견적 예약·문의 자료를 불러오지 못했습니다.'));
    assert.ok(html.includes('답변 대기 견적: —'));
    assert.ok(html.includes('상품 고객'));
    assert.ok(html.includes('불러온 예약만 표시합니다.'));
    assert.ok(!html.includes('확인된 0건'));
    assert.ok(!html.includes('답변을 기다리는 문의가 없습니다.'));
});

test('첫 조회 중에는 실제 빈 목록·0건으로 오해하게 하는 메시지를 표시하지 않는다', () => {
    const html = render({ data: null, loading: true });
    assert.ok(html.includes('aria-busy="true"'));
    assert.ok(html.includes('조회 중…'));
    assert.ok(html.includes('disabled=""'));
    assert.ok(html.includes('자료를 불러오고 있습니다.'));
    assert.ok(!html.includes('접수된 예약이 없습니다.'));
    for (const label of ['상담건수', '투어확정건수', '확정대기', '확정매출']) assert.ok(html.includes(`${label}: —`), label);
});

test('첫 조회 실패는 재조회 화면을 표시하며 최근 자료가 있으면 새 실패에도 유지한다', () => {
    const error = '운영 자료 조회에 실패했습니다.';
    const failed = render({ data: null, error });
    assert.ok(failed.includes('role="alert"'));
    assert.ok(failed.includes(error));
    assert.ok(failed.includes('새로고침'));
    assert.ok(!failed.includes('접수된 예약이 없습니다.'));
    const cached = render({ data: fixture(), error });
    assert.ok(cached.includes('마지막으로 불러온 자료를 표시하고 있습니다.'));
    assert.ok(cached.includes('상품 고객'));
});

test('성공한 빈 자료는 실제 0건과 빈 상태를 표시한다', () => {
    const data = fixture();
    data.bookings = []; data.inquiries = []; data.tasks = [];
    data.metrics = { todayReservations: 0, unpaidReservations: 0, newQuotes: 0, ongoingTours: 0, confirmedSales: 0, depositReports: 0 };
    const html = render({ data });
    assert.ok(html.includes('다가오는 출발이 없습니다.'));
    assert.ok(html.includes('접수된 예약이 없습니다.'));
    assert.ok(html.includes('답변을 기다리는 문의가 없습니다.'));
});

test('대시보드 entry도 공통 workspace hook의 같은 자료를 사용한다', () => {
    globalThis.__dashboardWorkspaceFixture = { data: fixture(), loading: false, error: '', refresh: async () => {} };
    try {
        const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(AdminDashboard)));
        assert.ok(html.includes('답변 대기 견적: 15건'));
        assert.ok(html.includes('견적 고객'));
        assert.ok(html.includes('관리자님'), 'greeting heading in the body');
    } finally { delete globalThis.__dashboardWorkspaceFixture; }
});

test('표시 날짜는 한국시간으로 고정하고 여행 날짜·팀 금액 0·조회 불가를 구분한다', () => {
    assert.equal(dashboardNumber(0), '0');
    assert.equal(dashboardNumber(null), '—');
    assert.equal(dashboardNumber(NaN), '—');
    assert.equal(dashboardDate('2026-10-14'), '10월 14일 (수)');
    assert.equal(dashboardDate('2026-02-30'), '');
    assert.equal(dashboardTimestamp('2026-10-13 15:05:00'), dashboardTimestamp('2026-10-13T15:05:00Z'));
    assert.match(dashboardTimestamp('2026-10-13T15:05:00Z'), /10\.\s*14\./);
    assert.equal(dashboardTimestamp('invalid'), '접수일 미정');
    assert.equal(dashboardPeriod('', ''), '일정 미정');
    assert.equal(dashboardPeriod('2026-10-14', '2026-10-14'), '2026.10.14');
    assert.deepEqual(dashboardAvailability(null), { bookings: false, inquiries: false, tasks: false });
    const data = fixture(); data.availability.requests = false;
    assert.deepEqual(dashboardAvailability(data), { bookings: false, inquiries: false, tasks: false });
});

test('기간별 확정 매출은 한국시간 접수일로 합산하고 전체 기간은 서버 집계를 그대로 쓴다', () => {
    const data = fixture();
    data.bookings.push({ ...booking('boundary-in', 'product', 1000), createdAt: '2026-09-30T15:30:00Z' },   // KST 10.01 00:30
        { ...booking('boundary-out', 'product', 20000), createdAt: '2026-09-30T14:30:00Z' },                 // KST 09.30 23:30
        { ...booking('waiting', 'product', 500000), status: 'pending_payment' },
        { ...booking('old-unknown', 'product', null), createdAt: '2025-03-01T00:00:00Z' });
    assert.deepEqual(dashboardRevenue(data, '전체 기간'), { value: 7654321, range: '전체' });
    assert.deepEqual(dashboardRevenue(data, '이번 달'), { value: 3301000, range: '10.01 – 10.14' });
    assert.equal(dashboardRevenue(data, '지난 30일').value, 3321000);
    assert.equal(dashboardRevenue(data, '올해').value, 3321000, 'an unknown amount outside the period does not hide it');
    data.bookings.push({ ...booking('new-unknown', 'quote_booking', null), createdAt: '2026-10-10T01:00:00Z' });
    assert.equal(dashboardRevenue(data, '이번 달').value, null, 'an unknown amount inside the period is never counted as 0');
    data.availability.requests = false;
    assert.equal(dashboardRevenue(data, '지난 30일').value, null);
    assert.deepEqual(dashboardRevenue(null, '이번 달'), { value: null, range: '' });
});

test('예약 구분·7일 신규 예약·답변 처리율은 받은 자료만으로 계산한다', () => {
    const data = fixture();
    data.bookings.push({ ...booking('cancelled', 'product', 900000), status: 'cancelled' },
        { ...booking('waiting', 'quote_booking', null), status: 'reservation_requested', createdAt: '2026-10-09T03:00:00Z' });
    const days = dashboardDailyNew(data);
    assert.equal(days.length, 7);
    // Same rule as the server's todayReservations: every booking received that day, cancelled included.
    assert.deepEqual(days.at(-1), { key: '2026-10-14', label: '10.14 (수)', count: 3, today: true });
    assert.equal(days[0].key, '2026-10-08');
    assert.equal(days.find(day => day.key === '2026-10-09').count, 1);

    assert.deepEqual(dashboardAnswerRate(data), { month: 10, received: 3, answered: 1 });
    data.availability.quotes = false;
    assert.equal(dashboardAnswerRate(data), null);
    assert.equal(dashboardSeoulDate('2026-10-13 15:05:00'), '2026-10-14');
    assert.equal(dashboardSeoulDate('invalid'), '');
});

test('오늘 확인할 업무는 서버 키로 예약을 찾아 출발일 가까운 순으로 묶는다', () => {
    const data = fixture();
    data.bookings.push({ ...booking('soon', 'product', 1), startDate: '2026-10-18', endDate: '2026-10-20', customerName: '곧 출발' });
    data.tasks = [
        { key: 'assignment:product:product-1', kind: 'assignment', title: '출발 전 배정 확인', description: '상품 고객 · 2026-10-14', href: '/a1', createdAt: '', priority: 'urgent' },
        { key: 'assignment:product:soon', kind: 'assignment', title: '출발 전 배정 확인', description: '곧 출발 · 2026-10-18', href: '/a2', createdAt: '', priority: 'urgent' },
        { key: 'contract:product:missing', kind: 'contract', title: '계약 동의 확인', description: '목록 밖 고객 · 몽골', href: '/c1', createdAt: '', priority: 'normal' },
        { key: 'quote:quote_request:x', kind: 'quote', title: '견적 문의 답변', description: 'x', href: '/q', createdAt: '', priority: 'normal' },
    ];
    const cards = dashboardTaskCards(data);
    assert.deepEqual(cards.assignment.map(card => [card.name, card.dday]), [['상품 고객', 0], ['곧 출발', 4]]);
    assert.deepEqual(cards.contract.map(card => [card.name, card.dday]), [['목록 밖 고객', null]]);
    assert.equal(cards.deposit_report.length, 0);
});

test('대시보드 행의 짧은 여행 기간은 연도가 바뀌면 끝 날짜에도 연도를 붙인다', () => {
    assert.deepEqual(dashboardShortRange('2026-09-12', '2026-09-15'), { range: '26.09.12 – 09.15', nights: '3박 4일' });
    assert.deepEqual(dashboardShortRange('2026-12-31', '2027-01-03'), { range: '26.12.31 – 27.01.03', nights: '3박 4일' });
    assert.deepEqual(dashboardShortRange('2026-10-14', '2026-10-14'), { range: '26.10.14', nights: '당일' });
    assert.deepEqual(dashboardShortRange('', ''), { range: '일정 미정', nights: '' });
});

test('지표 카드는 고른 해의 상담·확정·대기·매출이고 전년은 같은 달과 비교한다', () => {
    const html = render({ data: fixture(), performance: performance() });
    assert.ok(html.includes('상담건수: 20건') && html.includes('전년 같은 달 40건'));
    assert.ok(html.includes('투어확정건수: 4건') && html.includes('상담 대비 20%') && html.includes('전년 같은 달 6건'));
    assert.ok(html.includes('확정대기: 3건'));
    assert.ok(html.includes('확정매출: 15,308,642원') && html.includes('전년 같은 달 2,000,000원'));
    for (const href of ['/admin/quote-desk/builder', '/admin/reservations', '/admin/calendar', '/admin/quote-desk/inbox']) assert.ok(html.includes(`href="${href}"`), href);
    for (const title of ['월별 실적', '연도별 매출 비교', '출발 준비 현황', '유입 경로', '최근 예약', '견적 문의']) assert.ok(html.includes(title), title);
    for (const gone of ['오늘 처리할 일', '예약 구성']) assert.ok(!html.includes(gone), gone);
});

test('월별 실적은 올해와 전년도만 같은 달끼리 견주고 자료 없는 달을 0으로 적지 않는다', () => {
    const html = render({ data: fixture(), performance: performance() });
    const monthly = html.slice(html.indexOf('월별 실적</h2>'), html.indexOf('연도별 매출 비교</h2>'));
    assert.ok(!monthly.includes('2025년</'), '2025년은 보여 주지 않는다');
    const text = cell => cell.replace(/<[^>]+>/g, '');
    const rows = [...monthly.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map(m => [...m[1].matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map(c => text(c[1]))).filter(r => r.length);
    assert.deepEqual(rows.map(r => r[0]), ['11월', '12월이번 달', '1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11–12월 합계', '한 해 합계']);
    assert.equal([...monthly.matchAll(/aria-current="date"/g)].length, 1, '이번 달만 강조한다');
    // 칸 순서: 상담·확정 건수·확정 인원·확정 매출마다 [전년도, 올해]
    assert.deepEqual([rows[0][7], rows[11][7], rows[12][7], rows[13][7]], ['0', '—', '2,000,000', '20,000,000'], 'a real 0 stays 0, a missing month is —');
    assert.ok(rows[0][8].startsWith('7,654,321') && rows[0][8].includes('▲ 765만'));
    assert.equal(rows[2][8], '', '아직 오지 않은 달은 비운다');
    assert.ok(rows[12][8].startsWith('15,308,642'), '합계는 같은 기간끼리 견준다');
    assert.deepEqual([rows[0][5], rows[0][6], rows[13][5]], ['—', '3', '120'], '월별 인원을 적지 않은 해는 —, 한 해 인원은 저장된 값');
    // 순서는 카드 → 출발 준비·예약·문의 칸 → 월별 실적 → 연도별 표(2026-12-24 오너 요청).
    assert.ok(html.indexOf('출발 준비 현황') < html.indexOf('월별 실적</h2>') && html.indexOf('견적 문의</h2>') < html.indexOf('월별 실적</h2>'));
    const yearly = html.slice(html.indexOf('연도별 매출 비교</h2>'));
    assert.ok(yearly.includes('120명') && yearly.includes('▲ 20%') && yearly.includes('진행 중'));
});

test('출발 준비 현황은 오늘 이후 가까운 출발 셋과 예약 자체 표시(입금·서명·확정)로 단계를 계산한다', () => {
    const data = fixture();
    data.bookings = [
        { ...booking('a', 'quote_booking', 1), status: 'pending_payment', depositPaid: true, contractSigned: false, startDate: '2026-10-20', customerName: '서명 전' },
        { ...booking('b', 'product', 1), status: 'pending', depositPaid: true, contractSigned: true, startDate: '2026-10-16', customerName: '확정 전' },
        { ...booking('c', 'product', 1), status: 'confirmed', depositPaid: true, contractSigned: true, startDate: '2026-11-02', customerName: '확정' },
        { ...booking('d', 'product', 1), status: 'cancelled', startDate: '2026-10-15', customerName: '취소' },
        { ...booking('e', 'product', 1), status: 'confirmed', startDate: '2026-10-01', customerName: '지난 출발' },
        { ...booking('f', 'product', 1), status: 'pending', depositPaid: false, contractSigned: false, startDate: '2026-12-01', customerName: '네 번째' },
    ];
    const list = dashboardDepartures(data);
    assert.deepEqual(list.map(d => [d.name, d.date, d.step, d.percent]), [
        ['확정 전', '10.16 출발', '계약 서명 완료 → 예약 확정 대기', 60],
        ['서명 전', '10.20 출발', '예약금 확인 완료 → 계약 서명 대기', 40],
        ['확정', '11.02 출발', '예약 확정 완료 → 출발 대기', 80],
    ]);
    assert.deepEqual(dashboardDepartures(null), []);
});
