import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { applyPrices, calcChecks, calcRows, changeUnit, coursePrices, keepMix, mixRefs, settleMix, unitMixes, newPrices, priceSteps, limitPrice, isOnePersonOnly, multiplyByPax, setProduct, setRules, unitRows, validQuoteCalc, calcAsks, staffInUse, leaveFeedback, removeFeedback, setOpsUnit, opsFor, answerAsk, answerSheet, answerDriver, fuelCost, lineAmount, todayInKorea, setFuel, nameWithDays, marginOf, levelPrices, PAX } from '../src/components/admin/quoteCalc/quoteCalc.ts';
import { lowestPrice, rowDiffers, shopOptions, withShop } from '../src/components/admin/quoteCalc/shopPrices.ts';
import { QUOTE_CALC_KEY, readQuoteCalc, saveQuoteCalc } from '../functions/lib/quoteCalcStore.ts';

// 숫자는 모두 지어낸 값이다(실제 원가를 적지 말 것 — 공개 저장소).
const cell = (unit, amt) => ({ unit, base: unit, amt });
const make = () => ({
    version: 1,
    rules: { rate: 2, deposit: 50000, round: 'near', soloMax: 3, farDriver: true, margin: { cap: 0, rows: [{ from: 2, to: 6, rates: [0.1, 0.1, 0.1], capped: false }] }, bands: [], fuel: { routes: [], rows: [] }, special: [], rooms: [], floor: '', refs: [] },
    sheets: { s: { title: '시험', source: '시험', days: 1, lines: [
        { d: 1, place: '갑', region: '테를지', cat: '숙박', name: '방', economy: cell(100000, [100000, 200000, 200000, 300000, 300000]), full: cell(200000, [200000, 400000, 400000, 600000, 600000]) },
        { d: 1, place: '갑', region: '테를지', cat: '식사', name: '밥', economy: cell(10000, [30000, 40000, 60000, 70000, 80000]), full: null },
    ], ops: { solo: [{ name: '겸', unit: 500000, base: 500000, total: 500000 }], pair: [{ name: '따로', unit: 900000, base: 900000, total: 900000 }] } } },
    products: { 가까운: { sheet: 's' }, 먼: { sheet: 's', far: true }, 풀: { sheet: 's', fullOnly: true }, 빈: { sheet: null } },
});
const course = (balances) => ({ nights: '1박 2일', price: { deposit: 100000, balances, options: [{ label: '추가' }] } });

test('A+B+마진 → 환율 → 인원 → 만원 단위로 계산하고, 인원에 따라 운영비 구간이 바뀐다', () => {
    const data = make(), steps = priceSteps(data, '가까운', 'economy');
    assert.ok(validQuoteCalc(data));
    assert.equal(steps[0].travel, 130000);
    assert.equal(steps[0].ops, 500000);
    assert.equal(Math.round(steps[0].each), 173250);
    assert.equal(steps[0].price, 170000);
    assert.equal(steps[2].ops, 900000, '4인부터 따로');
    assert.equal(priceSteps(data, '먼', 'economy')[0].ops, 900000, '먼 곳은 2인부터 따로');
    assert.equal(priceSteps(setRules(data, { farDriver: false }), '먼', 'economy')[0].ops, 500000);
    assert.equal(priceSteps(setRules(data, { soloMax: 4 }), '가까운', 'economy')[2].ops, 500000);
    // 4인 겸임은 짧은 일정만: 6일이거나 트레킹이면 기사가 따로, 3인은 그대로 겸한다
    const four = setRules(data, { soloMax: 4 }), long = { ...four, sheets: { s: { ...four.sheets.s, days: 6 } } };
    assert.deepEqual(priceSteps(long, '가까운', 'economy').slice(1, 3).map((s) => s.ops), [500000, 900000]);
    assert.equal(opsFor(four, { ...four.products.가까운, trek: true }, four.sheets.s, 4).band, 'pair');
    // 상품에서 정한 인원이 공통 규칙보다 먼저다
    assert.deepEqual(priceSteps(setProduct(data, '가까운', { soloMax: 6 }), '가까운', 'economy').map((s) => s.ops), [500000, 500000, 500000, 500000, 500000]);
    assert.ok(!validQuoteCalc(setProduct(data, '가까운', { soloMax: '6' })));
    assert.equal(nameWithDays('산', { nights: '1박 2일' }), '산 (1박 2일)');
    assert.equal(nameWithDays('산 (1박2일)', { nights: '1박 2일' }), '산 (1박2일)');
    assert.equal(priceSteps(setRules(data, { round: 'up' }), '가까운', 'economy')[0].price, 180000);
    assert.equal(priceSteps(setProduct(data, '가까운', { marginRate: 0 }), '가까운', 'economy')[0].margin, 0);
});

test('풀패키지 전용은 실속을 계산하지 않고, 원가가 없으면 비운다', () => {
    const data = make();
    assert.notEqual(newPrices(data, '풀', 'full')[1], null);
    assert.deepEqual(newPrices(data, '풀', 'economy'), [null, null, null, null, null]);
    assert.deepEqual(newPrices(data, '빈', 'full'), [null, null, null, null, null]);
});

test('단가를 한 번에 바꾸면 시트의 인원 배수대로 금액이 바뀌고 원본은 그대로다', () => {
    const data = make(), row = unitRows(data).find((r) => r.name === '방');
    assert.equal(row.prices.find((p) => p.tier === 'economy').products.length, 3);
    const next = changeUnit(data, row, 'economy', 100000, 150000);
    assert.equal(priceSteps(next, '가까운', 'economy')[1].parts[0].amount, 300000);
    assert.equal(data.sheets.s.lines[0].economy.unit, 100000);
});

test('코스에는 예약금을 지키고 잔금만 넣으며, 비운 칸과 다른 인원 줄은 그대로 둔다', () => {
    const before = course([{ pax: 2, economy: 100000, full: 200000, memo: 'x' }, { pax: 8, economy: 1, full: 2 }]);
    const after = applyPrices(before, [300000, null, null, null, null], [null, null, 500000, null, null]);
    assert.deepEqual(after.price.balances, [{ pax: 2, economy: 200000, full: 200000, memo: 'x' }, { pax: 4, economy: 0, full: 400000 }, { pax: 8, economy: 1, full: 2 }]);
    assert.equal(after.base, 300000);
    assert.equal(after.price.options.length, 1);
    assert.equal(before.price.balances[0].economy, 100000);
    assert.deepEqual(coursePrices(after, 'full'), [300000, null, 500000, null, null]);
});

test('상태와 확인할 것: 차이가 큰 지금 금액, 원가 없는 상품을 알려 준다', () => {
    const data = make(), rows = calcRows(data, { 풀: course([{ pax: 2, economy: 0, full: 500000 }]), 빈: course([]), 모름: course([]) });
    assert.deepEqual(rows.map((r) => r.state), ['changed', 'nocost', 'missing']);
    const checks = calcChecks(data, rows), ids = checks.map((c) => c.id);
    for (const c of checks) assert.ok(c.description && c.ask && c.guide.length >= 2 && c.guide.every(([when, then]) => when && then), `${c.id} 설명`);
    assert.ok(ids.includes('typo') && ids.includes('nocost'));
});

test('형식이 잘못된 자료는 거절한다', () => {
    for (const break_ of [(d) => { d.rules.rate = 0; }, (d) => { d.products.가까운.sheet = '없음'; }, (d) => { d.sheets.s.lines[0].economy.amt = ['1']; }, (d) => { d.version = 2; }]) {
        const data = make(); break_(data); assert.equal(validQuoteCalc(data), false);
    }
});

test('저장은 읽은 뒤 바뀌지 않았을 때만 되고, 원가 자료는 관리자 주소에만 있다', async (t) => {
    const raw = new DatabaseSync(':memory:'); t.after(() => raw.close());
    const DB = { prepare: (sql) => { const s = (args) => ({ bind: (...v) => s(v), first: async () => raw.prepare(sql).get(...args) ?? null, run: async () => ({ meta: raw.prepare(sql).run(...args) }) }); return s([]); } };
    assert.deepEqual(await readQuoteCalc(DB), { data: null, version: '' });
    const v1 = await saveQuoteCalc(DB, make(), '', new Date(1000));
    assert.ok(v1);
    assert.equal(await saveQuoteCalc(DB, make(), '', new Date(2000)), null, '먼저 저장된 것을 덮지 않는다');
    assert.ok(await saveQuoteCalc(DB, make(), v1, new Date(3000)));
    assert.equal(await saveQuoteCalc(DB, make(), v1, new Date(4000)), null);
    const open = readFileSync('functions/api/data/[key].js', 'utf8').match(/const ALLOWED = \[[^\]]*\]/)[0];
    assert.ok(!open.includes(QUOTE_CALC_KEY));
    assert.match(readFileSync('functions/api/admin-quote-calc.ts', 'utf8'), /app\.use\('\*', requireAdmin/);
    assert.match(readFileSync('functions/api/[[route]].ts', 'utf8'), /app\.route\('\/admin\/quote-calc'/);
    const app = readFileSync('src/App.tsx', 'utf8');
    assert.ok(app.includes('path="/admin/quote-desk/calc" element={<AdminGuard>') && app.indexOf('quote-desk/calc') < app.indexOf('quote-desk/:tool'));
});

test('한 사람 몫만 적힌 숙박을 찾아 인원수를 곱한다', () => {
    const { sheets: { s } } = make();
    assert.equal(isOnePersonOnly(s.lines[0], 'economy'), false);
    s.lines[0].economy.amt = [100000, 100000, 100000, 100000, 100000];
    assert.equal(isOnePersonOnly(s.lines[0], 'economy'), true);
    assert.deepEqual(multiplyByPax(s, 0, 'economy').lines[0].economy.amt, [200000, 300000, 400000, 500000, 600000]);
});

test('같은 곳·같은 항목의 단가가 여러 개면 하나로 맞추거나 그대로 둘 수 있다', () => {
    const data = make();
    data.sheets.t = structuredClone(data.sheets.s); data.sheets.t.lines[0].economy = cell(150000, [150000, 300000, 300000, 450000, 450000]);
    data.products.다른 = { sheet: 't' };
    data.rules.refs = [['테를지', '숙박', '갑 방 (실속)', '1'], ['테를지', '숙박', '갑 방 (풀)', '2'], ['테를지', '식사', '갑 밥', '3']];
    const [mix, ...rest] = unitMixes(data, 'economy');
    assert.equal(rest.length, 0); assert.deepEqual(mix.prices.map((p) => p.unit), [100000, 150000]);
    assert.deepEqual(mixRefs(data, mix, 'economy').map((r) => r[3]), ['1']);
    const settled = settleMix(data, mix, 120000);
    assert.equal(unitMixes(settled, 'economy').length, 0);
    assert.ok(['s', 't'].every((key) => settled.sheets[key].lines[0].economy.unit === 120000 && settled.sheets[key].lines[0].full.unit === 200000), '풀패키지는 그대로');
    const kept = keepMix(data, mix);
    assert.ok(validQuoteCalc(kept)); assert.equal(unitMixes(kept, 'economy').length, 0);
    assert.equal(unitMixes(changeUnit(kept, mix.row, 'economy', 150000, 160000), 'economy').length, 1, '단가가 달라지면 다시 나온다');
});

test('확인할 것에 답하면 빠지고, 본 값이 달라지면 다시 묻는다', () => {
    const data = make(), library = { 풀: course([{ pax: 2, economy: 0, full: 500000 }]), 빈: course([]) };
    const asks = (d) => calcAsks(d, calcRows(d, library)), has = (d, key) => asks(d).some((ask) => ask.key === key);
    const price = asks(data).find((ask) => ask.key === 'price:풀');
    assert.ok(price && has(data, 'nocost:빈'));
    const done = answerAsk(data, price);
    assert.ok(validQuoteCalc(done) && !has(done, 'price:풀'));
    const again = setProduct(done, '풀', { marginRate: 0.5 });
    assert.ok(has(again, 'price:풀'), '새 금액이 달라지면 다시 묻는다');
    const kept = setProduct(again, '풀', { keepNow: true });
    assert.ok(!has(kept, 'price:풀')); assert.equal(calcRows(kept, library)[0].state, 'kept');
    // 원가를 고칠 때까지 두기로 하면 목록에는 남고 금액은 묻지 않는다
    const held = answerSheet(setProduct(data, '풀', { note: '원가 확인' }), '풀', false);
    assert.ok(!has(held, 'sheet:풀') && !has(held, 'price:풀'));
    assert.ok(calcChecks(held, calcRows(held, library)).some((c) => c.id === 'sheet'));
    assert.equal(answerDriver(data, 4).rules.soloMax, 4);
    assert.equal(validQuoteCalc({ ...data, decided: { a: 1 } }), false);
    // 의견만 남기면 지울 때까지 다시 묻지 않는다
    const noted = leaveFeedback(data, 'price:풀', '풀', ' 다시 봐 주세요 ', true);
    assert.ok(validQuoteCalc(noted) && noted.feedback['price:풀'].text === '다시 봐 주세요' && !has(noted, 'price:풀'));
    assert.ok(has(removeFeedback(noted, 'price:풀'), 'price:풀')); assert.equal(leaveFeedback(data, 'a', 'b', ' ', true), data);
});

test('인건비 규칙은 모든 상품에 쓰고, 상품에서 따로 정한 단가가 먼저다', () => {
    const data = make(), item = (name, unit, total = unit) => ({ name, unit, base: unit, total });
    data.sheets.s.ops = { solo: [item('가이드 겸 기사', 100000, 200000), item('생수', 30000, 10000)], pair: [item('가이드', 70000, 140000), item('기사', 60000, 120000), item('가이드·기사 숙박', 20000, 80000)] };
    data.products.산 = { sheet: 's', trek: true };
    const total = (d, name, i) => priceSteps(d, name, 'economy')[i].ops;
    assert.equal(total(data, '가까운', 0), 210000); assert.equal(total(data, '먼', 0), 340000);
    const staffed = setRules(data, { staff: { gDrive: 150000, dSmall: 50000, dMid: 90000, gMountain: 200000, sWater: 1000 } });
    assert.ok(validQuoteCalc(staffed));
    assert.equal(total(staffed, '가까운', 0), 303000, '가이딩드라이브 × 일수 + 생수 (2명 + 직원 1명) × 1일');
    const water = (pax) => opsFor(staffed, staffed.products.먼, { ...staffed.sheets.s, days: 3, ops: { solo: [], pair: [item('가이드', 1), item('보조가이드', 1), item('기사', 1), item('생수', 7)] } }, pax).items[3].total;
    assert.equal(water(2), 15000); assert.equal(water(6), 27000, '(6명 + 직원 3명) × 3일');
    assert.equal(total(staffed, '먼', 0), 320000, '2인은 소형기사'); assert.equal(total(staffed, '먼', 2), 400000, '4인은 중형기사');
    assert.equal(total(staffed, '산', 0), 403000, '트레킹은 산악가이드');
    const { band, items } = opsFor(staffed, staffed.products.가까운, staffed.sheets.s, 2);
    const own = { ...staffed, sheets: { s: setOpsUnit(staffed.sheets.s, band, 0, items[0], 110000) } };
    assert.equal(total(own, '가까운', 0), 223000);
    assert.deepEqual(staffInUse(staffed).dMid.values, [90000]); assert.ok(staffInUse(own).gDrive.own.includes('가까운'));
    assert.equal(validQuoteCalc(setRules(data, { staff: { gPro: 'x' } })), false);
});

test('숙박은 게르면 1인 단가 × 인원, 호텔이면 2인 1실(3인은 2실)로 센다', () => {
    const odd = cell(1000, [1, 2, 3, 4, null]), line = (name) => ({ d: 1, place: '갑', region: '테를지', cat: '숙박', name, economy: odd, full: null });
    const all = (name) => [0, 1, 2, 3, 4].map((i) => lineAmount(line(name), 'economy', i));
    assert.deepEqual(all('게르 캠프'), [2000, 3000, 4000, 5000, 6000]);
    assert.deepEqual(all('호텔 (2인 1실)'), [1000, 2000, 2000, 3000, 3000]);
    assert.deepEqual(all('롯지'), [1, 2, 3, 4, 0], '다른 숙소는 원가 시트대로');
});

test('유류비는 상품 거리·연비·기름값이 모두 있을 때만 인원에 맞는 차로 계산하고, 기름값을 바꾸면 모두 바뀐다', () => {
    const data = make();
    data.sheets.s.ops.solo.push({ name: '유류비', unit: null, base: null, total: 7000 });
    data.fuel = { oils: [{ id: 'd', label: '경유', price: 1000 }, { id: 'g', label: '휘발유', price: 1500 }], cars: [{ id: 'van', label: '밴', from: 2, to: 8, liters: 10, oil: 'd' }, { id: 'bus', label: '버스', from: 9, to: 40, liters: 30, oil: 'g' }] };
    const fuelOf = (d) => opsFor(d, d.products.가까운, d.sheets.s, 2).items.find((item) => item.name === '유류비').total;
    assert.ok(validQuoteCalc(data));
    assert.equal(fuelOf(data), 7000, '거리를 모르면 적힌 유류비');
    const known = setProduct(data, '가까운', { km: 300 });
    assert.equal(fuelOf(known), 30000, '300km × 10L/100km × 1000');
    assert.equal(fuelOf(setFuel(known, { oils: [{ id: 'd', label: '경유', price: 2000 }] })), 60000);
    assert.equal(fuelOf(setProduct(known, '가까운', { car: 'bus' })), 135000, '차종마다 자기 기름값');
    assert.equal(fuelCost(known.fuel, known.products.가까운, 12), 135000, '9인부터 버스');
    assert.equal(fuelCost(known.fuel, known.products.먼, 2), null);
    known.sheets.s.ops.solo.find((item) => item.name === '유류비').own = true;
    assert.equal(fuelOf(known), 7000, '상품에서 직접 정한 값이 먼저');
    assert.equal(validQuoteCalc(setFuel(data, { oils: [{ id: 'd', price: '비쌈' }] })), false);
    assert.equal(validQuoteCalc(setProduct(data, '가까운', { km: '300' })), false);
});

test('환율과 기름값에 입력한 날짜는 날짜 모양일 때만 저장한다', () => {
    assert.equal(validQuoteCalc(setRules(make(), { rateDate: '2030-01-02' })), true);
    assert.equal(validQuoteCalc(setRules(make(), { rateDate: '' })), true);
    assert.equal(validQuoteCalc(setRules(make(), { rateDate: '어제' })), false);
    assert.equal(todayInKorea(new Date('2030-01-01T16:00:00Z')), '2030-01-02');
});

test('마진율은 인원과 숙박 수로 정하고, 상한을 켠 인원은 한 팀 마진이 상한에서 멈춘다', () => {
    const data = make();
    data.rules.margin = { cap: 100000, rows: [{ from: 2, to: 2, rates: [0.1, 0.2, 0.3], capped: false }, { from: 3, to: 5, rates: [0.2, 0.3, 0.4], capped: true }] };
    assert.ok(validQuoteCalc(data));
    const at = (days, d = data) => priceSteps({ ...d, sheets: { s: { ...d.sheets.s, days } } }, '가까운', 'economy');
    assert.deepEqual([2, 3, 4, 5, 6, 9].map((days) => at(days)[0].rate), [0.1, 0.1, 0.2, 0.2, 0.3, 0.3], '1~2박, 3~4박, 5박 이상');
    const [two, three, , , six] = at(2);
    assert.equal(Math.round(two.margin), 63000); assert.ok(!two.capped);
    assert.equal(three.margin, 100000); assert.ok(three.capped); assert.equal(six.margin, 0, '표에 없는 인원');
    const own = at(2, setProduct(data, '가까운', { marginRate: 0.5 }))[1];
    assert.ok(own.rate === 0.5 && !own.capped && own.margin > 100000, '상품에서 정한 마진율은 상한을 쓰지 않는다');
    assert.equal(validQuoteCalc(setRules(data, { margin: { cap: 1, rows: [{ from: 2, to: 2, rates: [0.1, 0.2], capped: true }] } })), false);
    assert.equal(validQuoteCalc(setRules(data, { margin: undefined })), false);
});

test('연결한 상품에는 예약금을 지키고 2~6인 금액만 넣으며, 코스가 같아도 상품이 다르면 바뀜으로 본다', () => {
    const tierRow = (people, total, deposit = 30000) => ({ people, pricePerPerson: total, depositPerPerson: deposit, localPaymentPerPerson: total - deposit });
    const { options, changes } = shopOptions([tierRow(2, 100000), tierRow(3, 90000), tierRow(8, 50000)], [200000, 90000, 70000, null, null], 10000);
    assert.equal(changes, 2);
    assert.deepEqual(options, [tierRow(2, 200000), tierRow(3, 90000), tierRow(4, 70000), tierRow(8, 50000)]);
    assert.equal(lowestPrice(options, 0), 50000); assert.equal(lowestPrice([], 7), 7);
    assert.deepEqual(shopOptions([], [80000, null, null, null, null], 10000).options, [tierRow(2, 80000, 10000)]);
    const data = { ...make(), links: { p: '가까운', q: '가까운' } };
    assert.ok(validQuoteCalc(data)); assert.equal(validQuoteCalc({ ...data, links: { p: 1 } }), false);
    const next = newPrices(data, '가까운', 'economy'), done = applyPrices(course([]), next, newPrices(data, '가까운', 'full'));
    const rows = calcRows(data, { 가까운: done }), product = (id, packageType, pricingOptions) => ({ id, name: id, packageType, price: 1, pricingOptions });
    assert.equal(rows[0].state, 'same');
    const [row] = withShop(data, rows, [product('p', 'value', []), product('q', null, []), product('r', 'full', [])]);
    assert.equal(row.state, 'changed'); assert.ok(rowDiffers(row)); assert.deepEqual(row.shop.map((entry) => [entry.product.id, entry.tier, entry.price]), [['p', 'economy', Math.min(...next)]]);
    const [same] = withShop(data, rows, [product('p', 'value', row.shop[0].options)]);
    assert.equal(same.state, 'same'); assert.ok(!rowDiffers(same));
});
test('타사 가격에 맞춘 조정은 정한 끝 안에서만 움직이고, 2인은 표보다 올리지 않으며, 예비비에는 마진을 붙이지 않는다', () => {
    const base = make(), name = Object.keys(base.products).find((key) => priceSteps(base, key, 'economy'));
    const fit = { floor: 0.1, ceil: 0.25, near: 0.1, smooth: false };
    const data = { ...base, rules: { ...base.rules, reserve: 100000, fit, margin: { cap: 0, rows: [{ from: 2, to: 6, rates: [0.2, 0.2, 0.2], capped: false }] } } };
    assert.ok(validQuoteCalc(data));
    const rates = (shift) => PAX.map((pax) => marginOf(setProduct(data, name, { shift }), { ...data.products[name], shift }, pax, 5).rate);
    assert.deepEqual(rates(0.2), [0.2, 0.25, 0.25, 0.25, 0.25]);
    assert.deepEqual(rates(-0.3), [0.1, 0.1, 0.1, 0.1, 0.1]);
    const step = priceSteps(data, name, 'economy')[0];
    assert.equal(step.margin, (step.travel + step.ops) * 0.2);
    assert.equal(step.total, step.travel + step.ops + step.margin + 100000);
    // 타사 금액까지 올린 인원만 한 팀 마진 상한에서 풀린다(2인은 올리지 않으므로 그대로)
    const limited = { ...data, rules: { ...data.rules, margin: { cap: 1000, rows: [{ from: 2, to: 6, rates: [0.2, 0.2, 0.2], capped: true }] } } };
    const caps = (shift) => PAX.map((pax) => marginOf(limited, { ...data.products[name], shift }, pax, 5).cap);
    assert.deepEqual(caps(0.05), [1000, null, null, null, null]);
    assert.deepEqual(caps(-0.05), [1000, 1000, 1000, 1000, 1000]);
    assert.ok(!validQuoteCalc({ ...data, rules: { ...data.rules, fit: { ...fit, floor: 0.5 } } }));
});
test('이웃 인원과 나눈 뒤에도 가장 높은 마진율은 넘지 않는다', () => {
    const out = levelPrices([150, 100, 120, 90, 80], [0, 0, 0, 0, 0], [150, 105, 130, 100, 90]);
    assert.deepEqual(out.slice(0, 3), [150, 105, 105]);
    // 최소 금액과 부딪히면 최대 금액이 먼저다
    assert.deepEqual(levelPrices([150, 100, 120, 90, 80], [0, 0, 112, 0, 0], [150, 105, 130, 100, 90]).slice(0, 3), [150, 105, 112]);
});
test('인원이 늘 때 오르는 1인 금액은 이웃과 나눠 받는 돈의 합을 지킨다', () => {
    const each = [150, 100, 120, 90, 80], out = levelPrices(each, [0, 0, 0, 0, 0]);
    assert.ok(out.every((value, i) => !i || value <= out[i - 1] + 1e-9));
    assert.ok(Math.abs(out[1] * 3 + out[2] * 4 - (100 * 3 + 120 * 4)) < 1e-6);
    assert.deepEqual([out[0], out[3], out[4]], [150, 90, 80]);
    assert.equal(levelPrices(each, [0, 0, 118, 0, 0])[2], 118, '최소 금액보다 낮아지지 않는다');
    assert.ok(levelPrices([100, 90, 130, 140, 60], [0, 0, 0, 0, 0]).every((value, i, all) => !i || value <= all[i - 1] + 1e-9));
});
test('빼기로 한 상품은 목록에서 숨긴다', () => {
    const data = make(), name = Object.keys(data.products)[0], courses = { [name]: { price: { deposit: 0, balances: [] } }, 다른코스: { price: { deposit: 0, balances: [] } } };
    assert.equal(calcRows(setProduct(data, name, { gone: true }), courses).some((row) => row.name === name), false);
});

test('인상 상한: 내려가는 금액은 바꾸기 전 그대로 두고, 올라가는 금액은 상한까지만 올린다', () => {
    assert.deepEqual(limitPrice(90000, 100000, 0.2), { price: 100000, limited: 'held' });
    assert.deepEqual(limitPrice(150000, 105000, 0.2), { price: 120000, limited: 'cap' }, '만원 아래는 버려 상한을 넘지 않는다');
    assert.deepEqual(limitPrice(110000, 100000, 0.2), { price: 110000 });
    assert.deepEqual(limitPrice(110000, null, 0.2), { price: 110000 }, '바꾸기 전 금액이 없으면 계산한 금액');
    assert.deepEqual(limitPrice(90000, 100000, undefined), { price: 90000 });
    const plain = make(), raw = newPrices(plain, '가까운', 'economy');
    const before = { economy: [raw[0] + 50000, 100000, null, raw[3], raw[4]], full: [null, null, null, null, null] };
    const data = setRules(setProduct(plain, '가까운', { before }), { raise: 0.2 });
    assert.ok(validQuoteCalc(data));
    assert.deepEqual(newPrices(data, '가까운', 'economy'), [raw[0] + 50000, 120000 < raw[1] ? 120000 : raw[1], raw[2], raw[3], raw[4]]);
    const [step] = priceSteps(data, '가까운', 'economy');
    assert.equal(Math.round(step.travel + step.ops + step.reserve + step.margin), step.price * data.rules.rate * step.pax, '마진은 실제로 받는 금액에 맞춘다');
    assert.ok(!validQuoteCalc(setRules(data, { raise: 2 })));
    const lifted = setProduct(data, '가까운', { lift: 0.1 });
    assert.deepEqual(newPrices(lifted, '가까운', 'economy'), newPrices(data, '가까운', 'economy').map((price) => Math.ceil(price * 1.1 / 10000 - 1e-6) * 10000), '타사에 맞춰 더 올리는 비율은 상한 뒤에 쓴다');
    assert.equal(priceSteps(lifted, '가까운', 'economy')[0].limited, 'lift');
    assert.ok(!validQuoteCalc(setProduct(data, '가까운', { lift: -0.1 })));
    assert.ok(!validQuoteCalc(setProduct(data, '가까운', { before: { economy: [1] } })));
    // 코스와 금액이 달랐던 상품은 그 상품의 바꾸기 전 금액을 따른다
    const linked = { ...data, links: { p: '가까운' }, shopBefore: { p: [raw[0] + 90000, null, null, null, null] } };
    const [row] = withShop(linked, calcRows(linked, { 가까운: course([]) }), [{ id: 'p', name: '상품', packageType: 'value', price: 0, pricingOptions: [] }]);
    assert.equal(row.shop[0].next[0], raw[0] + 90000);
    assert.equal(row.next.economy[0], raw[0] + 50000);
});
