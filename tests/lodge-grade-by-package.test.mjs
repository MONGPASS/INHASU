import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { packageGrade } from '../src/utils/lodgeGrade.ts';
import { nightStay } from '../src/utils/tourStay.ts';
import { LODGE_AREA_OPTIONS, LODGE_GRADE_OPTIONS } from '../src/utils/accommodationSheet.ts';
import { createAssignmentScheduleReader } from '../functions/lib/assignmentSchedule.ts';

// 2026-12-28 오너 요청: 숙소 배정에서 풀패키지로 지정하면 4성급 호텔·고급 게르 등 등급이 저절로 들어온다.
const bundled = await build({
    entryPoints: ['src/components/admin/accommodation/lodgeBoardModel.ts'], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent',
});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

const DAYS = ['울란바타르', '에르데네트', '홉스굴', '테를지'];
const tour = (extra = {}) => ({ id: 't', bookingId: 'b', source: 'quote_booking', startDate: '2027-07-01', endDate: '2027-07-05',
    schedule: { source: 'booking', warnings: [], days: DAYS.map((title, i) => ({ day: i + 1, date: `2027-07-0${i + 1}`, title, region: '', summary: '' })) }, ...extra });
const rows = (...accs) => DAYS.map((_, i) => ({ day: i + 1, date: `2027-07-0${i + 1}`, accommodation: accs[i] || {} }));
const model = (t, r = rows(), lodgeRegions = []) => m.buildLodgeModel(t, { rows: r, planned: 4, clearedAreas: new Set(), lodgeRegions });
const grades = result => result.nights.map(n => n.grade);

test('등급은 상품 카드와 같은 지역 규칙(nightStay)에서 나온다', () => {
    const want = { UB: '4성급호텔', Terelj: '고급 게르', Erdenet: '3성급 호텔', Moron: '3성급 호텔', 'Shine-Eder': '일반 게르', Tsagaannuur: '일반 게르', Bulgan: '일반 게르',
        'Baga gazriin chuluu': '일반 게르', Tsagaansuvarga: '고급 게르', 'Khongoriin els': '고급 게르', 'Yoliin am': '고급 게르', Bayanzag: '고급 게르', 이흐가즈린촐로: '일반 게르', 오랑터거: '일반 게르' };
    for (const [area, grade] of Object.entries(want)) assert.equal(packageGrade(area, undefined, 'full'), grade, area);
    // 홉스굴은 공통 규칙이 바뀌면 여기도 저절로 바뀐다.
    assert.equal(packageGrade('Huvsgul', undefined, 'full').replace(' ', ''), nightStay({ name: '일반/고급게르', title: '홉스굴' }, 'full'));
    assert.equal(packageGrade('Tsenher', undefined, 'full'), '일반 게르', '쳉헤르 온천은 일반 게르');
    for (const area of LODGE_AREA_OPTIONS) assert.ok(LODGE_GRADE_OPTIONS.includes(packageGrade(area, undefined, 'full')), area);
    assert.equal(packageGrade('', undefined, 'full'), '', '지역을 모르면 비워 둔다');
});

test('일정에 적힌 숙소가 먼저다', () => {
    const g = (area, name, type) => packageGrade(area, { name, type }, 'full');
    assert.equal(g('Terelj', '일반게르 4인1실'), '일반 게르');
    assert.equal(g('Terelj', '일반/고급게르'), '고급 게르');
    assert.equal(g('Terelj', '테를지 캠프', '고급 게르'), '고급 게르');
    assert.equal(g('Terelj', '로컬 게르 캠프'), '고급 게르', '등급을 모르는 게르는 풀패키지 기준');
    assert.equal(g('UB', '3성급 호텔'), '4성급호텔');
    assert.equal(g('Terelj', '숙박 없음'), '', '묵지 않는 날');
    assert.equal(g('Bulgan', '볼간 호텔'), '', '등급을 듣지 못한 호텔은 고르게 둔다');
    assert.equal(g('Huvsgul', '목조형 숙소'), '목조하우스');
});

test('풀패키지로 지정하면 빈 등급이 채워지고, 되돌리면 사라진다', () => {
    const full = model(tour({ contractPackageType: 'full' }));
    assert.deepEqual(grades(full), ['4성급호텔', '3성급 호텔', full.nights[2].planGrade, '고급 게르']);
    assert.ok(full.nights.every(n => n.gradeFromPlan));
    assert.deepEqual(grades(model(tour({ packagePlan: 'full' }))), grades(full), '고객이 고른 풀패키지');
    for (const extra of [{ contractPackageType: 'value' }, { contractPackageType: 'value', packagePlan: 'full' }, { packagePlan: 'value' }, { packagePlan: 'mixed' }, {}]) {
        assert.deepEqual(grades(model(tour(extra))), ['', '', '', ''], JSON.stringify(extra));
    }
});

test('고른 등급과 이미 배정한 숙소의 등급은 바꾸지 않는다', () => {
    const r = rows({ type: '5성급 호텔' }, { id: 'x', name: '등록 숙소', type: '게스트하우스' }, { name: '등급 없는 숙소' }, {});
    const out = model(tour({ contractPackageType: 'full' }), r);
    assert.deepEqual(grades(out), ['5성급 호텔', '게스트하우스', '', '고급 게르']);
    assert.deepEqual(out.nights.map(n => n.gradeFromPlan), [false, false, false, true]);
    assert.deepEqual(r[3].accommodation, {}, '저장 값에는 넣지 않는다');
});

test('지역을 일정과 다르게 바꾸면 바꾼 지역의 등급을 쓴다', () => {
    const t = tour({ contractPackageType: 'full' });
    t.schedule.days[3].stay = { name: '일반게르 2인1실' };
    assert.equal(model(t).nights[3].grade, '일반 게르', '일정에 적힌 숙소');
    assert.equal(model(t, rows({}, {}, {}, { region: 'UB' })).nights[3].grade, '4성급호텔');
});

test('저절로 채운 등급은 패키지 판단에 들어가지 않고, 정해진 3성급·일반 게르에 묵어도 풀패키지로 남는다', () => {
    assert.equal(model(tour()).plan, null, '패키지를 모르는 예약을 풀패키지로 만들지 않는다');
    const erdenet = { id: 'e', name: '에르데네트 호텔', type: '3성급 호텔' };
    const kept = model(tour({ packagePlan: 'full' }), rows({}, erdenet));
    assert.equal(kept.plan, 'full'); assert.equal(kept.nights[0].grade, '4성급호텔');
    assert.equal(model(tour({ packagePlan: 'full' }), rows({ type: '4성급호텔' }, {}, {}, { type: '일반 게르' })).plan, 'mixed', '다르게 고른 등급은 그대로 센다');
    assert.equal(model(tour(), rows({ type: '고급 게르' })).nights[1].grade, '', '등급만 보고 짐작한 풀패키지에는 채우지 않는다');
});

test('숙소를 비우면 따라온 등급도 지우고, 직접 적은 숙소에는 보이던 등급을 함께 저장한다', () => {
    const lodges = [{ id: 'x', type: '3성급 호텔' }], planGrade = '고급 게르';
    const release = (acc, name, grade = planGrade) => m.releaseLodgePatch({ acc, planGrade: grade }, lodges, name);
    assert.equal(release({ id: 'x', name: '등록', type: '3성급 호텔' }).type, undefined);
    assert.equal(release({ id: 'x', name: '등록', type: '3성급 호텔' }, '새 캠프').type, planGrade);
    assert.equal(release({ id: 'x', name: '등록', type: '일반 게르' }).type, '일반 게르', '직접 고른 등급은 남긴다');
    assert.equal(release({}, '새').type, planGrade);
    assert.equal(release({ name: '새' }, '새 캠프').type, undefined, '이름만 고칠 때 비워 둔 등급을 채우지 않는다');
    assert.equal(release({ name: '새', type: planGrade }, '').type, undefined);
    assert.ok(!('type' in release({ name: '등록', type: '일반 게르' }, '', '')), '풀패키지가 아니면 예전과 같다');
});

test('서버는 그날 숙소의 이름과 종류만 일정에 담는다', async () => {
    const read = createAssignmentScheduleReader();
    const quote = await read('quote_booking', { data: JSON.stringify({ depart: '2027-07-01', booking: { days: [{ d: 1, dest: '테를지', stay: { name: '일반/고급게르', tags: ['게르'], memo: 'PRIVATE' } }, { d: 2, dest: 'UB' }] } }) });
    assert.deepEqual(quote.schedule.days.map(d => d.stay), [{ name: '일반/고급게르', type: '게르' }, undefined]);
    const product = await read('product', { start_date: '2027-07-01', document_content: JSON.stringify({ days: [{ day: 1, title: '테를지', accommodation: { name: '캠프', type: '고급게르', phone: 'PRIVATE' } }] }) });
    assert.deepEqual(product.schedule.days[0].stay, { name: '캠프', type: '고급게르' });
});

// 2026-12-28 오너 요청: 방수도 저절로(호텔 2인 1실, 게르 4인 1실), 1실 인원은 1~4인1실에서 고른다.
const roomsOf = result => result.nights.map(n => [n.occupancy, n.rooms]);
test('1실 인원은 호텔 2인·게르 4인이 기준이고 방수는 인원에 맞춰 올림한다', () => {
    const at = (travelers, r = rows()) => model(tour({ contractPackageType: 'full', travelers }), r);
    assert.deepEqual(roomsOf(at(5)), [['2 хүн/өрөө', 3], ['2 хүн/өрөө', 3], ['4 хүн/өрөө', 2], ['4 хүн/өрөө', 2]]);
    assert.deepEqual(roomsOf(at(24)).map(r => r[1]), [null, null, 6, 6], '적을 수 있는 방수를 넘으면 비워 둔다');
    assert.deepEqual(roomsOf(at(undefined)).map(r => r[1]), [null, null, null, null]);
    assert.deepEqual(roomsOf(model(tour({ travelers: 4 }))).map(r => r[1]), [null, null, null, null], '등급을 모르면 정하지 않는다');
    const chosen = at(6, rows({ occupancy: '3 хүн/өрөө' }, { roomCount: 5 }, { assignType: '3인1실' }, { type: '이용x/개별', assignType: '이용x/개별' }));
    assert.deepEqual(roomsOf(chosen), [['3 хүн/өрөө', 2], ['2 хүн/өрөө', 5], ['3 хүн/өрөө', 2], ['', null]]);
    assert.deepEqual(m.shareOptions(chosen.nights[1]).map(o => o.label), ['1인1실', '2인1실', '3인1실', '4인1실']);
    assert.equal(m.shareOptions(chosen.nights[0])[0].label, '기준대로 (2인1실)');
});

test('숙소를 정하면 1실 인원과 방수를 함께 저장하고, 다르게 고른 값은 지킨다', () => {
    const night = acc => model(tour({ travelers: 4 }), rows(acc)).nights[0];
    const apply = (acc, patch) => { const out = { ...acc, ...m.withRoomRule(night(acc), patch) }; return [out.occupancy || '', out.roomCount ?? null]; };
    const hotel = { id: 'h', name: '호텔', type: '3성급 호텔', occupancy: '1 хүн/өрөө' }, ger = { id: 'g', name: '캠프', type: '일반 게르' };
    assert.deepEqual(apply({}, hotel), ['2 хүн/өрөө', 2], '등록 숙소에 적힌 인원보다 기준이 먼저');
    const saved = { ...hotel, occupancy: '2 хүн/өрөө', roomCount: 2 };
    assert.deepEqual(apply(saved, ger), ['4 хүн/өрөө', 1], '호텔에서 게르로 바꾸면 다시 계산');
    assert.deepEqual(apply(saved, { occupancy: '1 хүн/өрөө' }), ['1 хүн/өрөө', 4]);
    assert.deepEqual(apply({ ...saved, roomCount: 3 }, { occupancy: '4 хүн/өрөө' }), ['4 хүн/өрөө', 1], '1실 인원을 다시 고르면 방수도 바뀐다');
    assert.deepEqual(apply({ ...saved, roomCount: 3 }, ger), ['4 хүн/өрөө', 3], '직접 적은 방수는 그대로');
    assert.deepEqual(apply({ ...saved, occupancy: '3 хүн/өрөө' }, ger)[0], '3 хүн/өрөө', '직접 고른 인원은 그대로');
    assert.deepEqual(apply(saved, { id: undefined, name: '', type: undefined }), ['', null], '숙소를 비우면 기준 값도 지운다');
    assert.deepEqual(apply(saved, { roomCount: null }), ['2 хүн/өрөө', 2]);
    assert.deepEqual(apply(saved, { roomCount: 5 }), ['2 хүн/өрөө', 5]);
    assert.deepEqual(m.withRoomRule(night(saved), { adminMemo: '메모' }), { adminMemo: '메모' });
    assert.deepEqual(m.withRoomRule(night({}), { adminMemo: '메모' }), { adminMemo: '메모' }, '숙소를 정하기 전에는 저장하지 않는다');
});
