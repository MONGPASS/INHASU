import test from 'node:test';
import assert from 'node:assert/strict';
import { validQuoteCalc } from '../src/components/admin/quoteCalc/quoteCalc.ts';
import { addRest, customCourse, customNotes, customPrices, customSheet, customSteps, dayItems, dropCustom, endOf, guessKm, itemKey, itemLibrary, moveDay, placeDay, putCustom, removeDay, resize, setDay, setEnd, setStart, startCustom } from '../src/components/admin/quoteCalc/customQuote.ts';

// 숫자는 모두 지어낸 값이다(실제 원가를 적지 말 것 — 공개 저장소).
const each = (unit) => ({ unit, base: unit, amt: [2, 3, 4, 5, 6].map((n) => n * unit) });
const flat = (unit) => ({ unit, base: unit, amt: Array(5).fill(unit) });
const line = (d, place, cat, name, economy, full = economy) => ({ d, place, region: '시험', cat, name, economy: economy && (cat === '이동' ? flat(economy) : each(economy)), full: full && (cat === '이동' ? flat(full) : each(full)) });
const ops = (days) => { const item = (name, unit, n) => ({ name, unit, base: unit, total: unit * n }); const fuel = { name: '유류비', unit: null, base: null, total: 1000 * days };
    return { solo: [item('가이드 겸 기사', 300, days), item('가이드·기사 숙박', 100, days - 1), fuel], pair: [item('가이드', 200, days), item('기사', 150, days), item('가이드·기사 숙박', 100, (days - 1) * 2), fuel] }; };
const make = () => ({
    version: 1,
    rules: { rate: 2, deposit: 50000, round: 'near', soloMax: 3, farDriver: true, margin: { cap: 0, rows: [{ from: 2, to: 6, rates: [0.2, 0.2, 0.2], capped: false }] }, bands: [], fuel: { routes: [], rows: [] }, special: [], rooms: [], floor: '', refs: [] },
    sheets: {
        a: { title: 'A', source: 'A', days: 4, ops: ops(4), lines: [
            line(1, '시내', '이동', '공항 픽업·샌딩', 40000), line(1, '시내', '숙박', '숙소', 100000), line(2, '초원', '활동', '말타기', 90000), line(2, '초원', '숙박', '게르 캠프', 60000), line(2, '초원', '식사', '현지식', 20000), line(2, '초원', '식사', '현지식', 20000),
            line(3, '호수', '입장', '입장', 10000), line(3, '호수', '숙박', '게르 캠프', 80000), line(4, '시내', '식사', '점심', 30000), line(4, '시내', '이동', '공항 픽업·샌딩', 40000)] },
        b: { title: 'B', source: 'B', days: 2, ops: ops(2), lines: [line(1, '사막', '활동', '낙타', null, 70000), line(1, '사막', '숙박', '고급 게르 캠프', null, 150000)] },
    },
    products: { 가: { sheet: 'a', km: 800 }, 나: { sheet: 'b', km: 600, far: true, fullOnly: true } },
});
const start = (data) => startCustom(data, '가', 'c1');

test('일정을 바꾸지 않으면 기준 상품과 같은 금액이고, 순서만 바꿔도 금액은 같다', () => {
    const data = make(), quote = start(data);
    data.products.가.lift = 0.1; // 상품의 판매가 조정도 그대로 따라온다
    for (const tier of ['economy', 'full']) for (const step of customSteps(data, quote, tier)) { assert.equal(step.price, step.base); assert.ok(step.price > step.from.price); }
    const swapped = moveDay(quote, 1, 2);
    assert.deepEqual(swapped.days.map((day) => day.d), [1, 3, 2, 4]);
    assert.deepEqual(customPrices(data, swapped, 'economy'), customPrices(data, quote, 'economy'));
    assert.equal(moveDay(quote, 0, -1), quote);
    // 끝날과 첫날을 바꿔도 공항 픽업·샌딩은 투어의 시작과 끝에 남는다
    assert.deepEqual(customSheet(data, moveDay(quote, 0, 3)).sheet.lines.filter((l) => l.cat === '이동').map((l) => l.d), [1, 4]);
});

test('시작일은 일수를 지켜 옮기고, 종료일을 바꾸면 마지막 날 앞에서 늘거나 준다', () => {
    const data = make(), quote = setStart(start(data), '2027-02-27');
    assert.equal(endOf(quote), '2027-03-02');
    const longer = setEnd(quote, '2027-03-04');
    assert.deepEqual(longer.days.map((day) => [day.d, !!day.rest]), [[1, false], [2, false], [3, false], [3, true], [3, true], [4, false]]);
    assert.equal(new Set(longer.days.map((day) => day.id)).size, 6);
    assert.deepEqual(setEnd(longer, '2027-03-01').days.map((day) => day.d), [1, 2, 4]);
    assert.equal(setEnd(quote, '2027-02-20'), quote, '시작일보다 앞이면 그대로');
    assert.equal(setEnd(start(data), '2027-03-04').start, '2027-03-01', '시작일이 없으면 일수를 지켜 채운다');
    assert.equal(resize(quote, 0).days.length, 1);
    assert.equal(removeDay(resize(quote, 1), 0).days.length, 1);
});

test('하루를 더하거나 빼면 원가·인건비·직원 숙박·유류비가 함께 바뀐다', () => {
    const data = make(), quote = start(data), base = customSheet(data, quote), rest = customSheet(data, addRest(quote, 3));
    const amount = (made, band, name) => made.sheet.ops[band].find((item) => item.name === name).total;
    assert.equal(rest.sheet.days, 5);
    assert.deepEqual(rest.sheet.lines.filter((l) => l.d === 4).map((l) => l.name), ['게르 캠프'], '연박은 숙박과 식사만');
    assert.equal(amount(rest, 'solo', '가이드 겸 기사') - amount(base, 'solo', '가이드 겸 기사'), 300);
    assert.equal(amount(rest, 'pair', '가이드·기사 숙박') - amount(base, 'pair', '가이드·기사 숙박'), 200, '직원 두 명이 하룻밤');
    assert.equal(guessKm(data, addRest(quote, 3)), 800, '쉬는 날은 이동하지 않는다');
    assert.equal(guessKm(data, removeDay(quote, 1)), 600);
    assert.equal(customSheet(data, removeDay(quote, 1)).product.km, 600);
    assert.equal(amount(customSheet(data, { ...quote, km: 1600 }), 'solo', '유류비'), 8000);
    const up = customPrices(data, addRest(quote, 3), 'economy'), down = customPrices(data, removeDay(quote, 2), 'economy');
    customPrices(data, quote, 'economy').forEach((price, i) => { assert.ok(up[i] > price); assert.ok(down[i] < price); });
});

test('마지막 날에는 묵지 않고, 숙소가 없어진 가운데 날은 알려 준다', () => {
    const data = make(), quote = moveDay(start(data), 3, 2), library = itemLibrary(data);
    assert.ok(!dayItems(data, quote, 3, library).some(({ line: l }) => l.cat === '숙박'));
    assert.match(customNotes(data, quote).join(), /3일차에 묵을 숙소가 없어요/);
    const fixed = setDay(quote, 2, { stay: '숙박|게르 캠프|초원' });
    assert.deepEqual(customNotes(data, fixed), []);
    assert.ok(customPrices(data, fixed, 'economy')[0] > customPrices(data, quote, 'economy')[0]);
});

test('항목을 끄고 더하며, 같은 이름의 두 끼는 하나씩 끈다', () => {
    const data = make(), quote = start(data), library = itemLibrary(data);
    const meals = dayItems(data, quote, 1, library).filter(({ line: l }) => l.cat === '식사').map((item) => item.key);
    assert.equal(new Set(meals).size, 2);
    const off = setDay(quote, 1, { off: [meals[1]] }), added = setDay(quote, 2, { add: [itemKey({ cat: '활동', name: '말타기', place: '초원' })] });
    assert.equal(customSteps(data, quote, 'economy')[0].travel - customSteps(data, off, 'economy')[0].travel, 40000);
    assert.equal(customSteps(data, added, 'economy')[0].travel - customSteps(data, quote, 'economy')[0].travel, 180000);
    assert.equal(customSteps(data, quote, 'economy')[0].travel - customSteps(data, { ...quote, noPickup: true }, 'economy')[0].travel, 40000);
});

test('다른 상품의 하루를 넣으면 먼 곳 규칙이 따라오고, 풀패키지만 있는 원가는 실속에도 쓴다', () => {
    const data = make(), quote = placeDay(start(data), 1, '나', 1, true);
    assert.equal(quote.days[1].id, 'd2');
    const made = customSheet(data, quote);
    assert.equal(made.product.far, true);
    assert.equal(made.sheet.lines.find((l) => l.name === '낙타').economy.unit, 70000);
    assert.equal(customSteps(data, quote, 'economy')[0].solo, false);
    assert.match(customNotes(data, quote).join(), /나은\(는\) 풀패키지 원가만/);
    assert.equal(customSteps(data, startCustom(data, '나', 'c2'), 'economy'), null);
});

test('견적서로 넘길 코스는 고친 일정·금액이고 원래 코스는 그대로다', () => {
    const data = make(), days = [1, 2, 3, 4].map((d) => ({ d, date: '예전', dest: `곳${d}`, items: [`일${d}`], stay: { name: `숙소${d}` }, meals: ['', '', ''] }));
    const courses = { 가: { destination: '시험', nights: '3박 4일', price: { deposit: 100000, balances: [], options: [{ label: '추가' }] }, days } }, before = structuredClone(courses);
    const quote = setDay(addRest(moveDay(start(data), 1, 2), 3), 1, { add: [itemKey({ cat: '활동', name: '말타기', place: '초원' })] }), course = customCourse(data, courses, quote);
    assert.equal(course.nights, '4박 5일');
    assert.deepEqual(course.days.map((day) => day.d), [1, 2, 3, 4, 5]);
    assert.deepEqual(course.days[1].items, ['일3', '초원 말타기']);
    assert.match(course.days[3].dest, /하루 더/);
    assert.ok(course.days.every((day) => !('date' in day)));
    assert.equal(course.days[4].stay.name, '');
    assert.equal(course.price.balances[0].economy + 100000, customPrices(data, quote, 'economy')[0]);
    assert.deepEqual(courses, before);
});

test('저장한 맞춤 견적은 자료 안에 남고 형식을 검사한다', () => {
    const data = make(), quote = start(data), saved = putCustom(data, quote);
    assert.ok(validQuoteCalc(JSON.parse(JSON.stringify(saved))));
    assert.equal(putCustom(saved, { ...quote, title: '새 이름' }).customs.length, 1);
    assert.deepEqual(dropCustom(saved, 'c1').customs, []);
    assert.ok(!validQuoteCalc({ ...data, customs: [{ ...quote, days: [{ id: 'd1', course: '가', d: '1' }] }] }));
    assert.ok(!validQuoteCalc({ ...data, customs: [{ ...quote, start: '내일' }] }));
});
