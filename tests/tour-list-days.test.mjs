// 투어 상품 목록의 일자별 묶기(src/components/tours-desktop/tourSections.ts)를 실제 코드로 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildSync } from 'esbuild';
import { fileURLToPath } from 'node:url';

const code = buildSync({ entryPoints: [fileURLToPath(new URL('../src/components/tours-desktop/tourSections.ts', import.meta.url))], bundle: true, format: 'cjs', platform: 'node', write: false }).outputFiles[0].text;
const module = { exports: {} };
new Function('module', 'exports', code)(module, module.exports);
const { tripLengths, tripLengthKey, groupByLength, firstGroups } = module.exports;

const tours = (counts) => Object.entries(counts).flatMap(([duration, n]) => Array.from({ length: n }, (_, i) => ({ id: `${duration}-${i}`, duration })));
const shape = (groups) => groups.map((g) => [g.label, g.items.length]);

test('일정 단추는 상품이 없어도 1박 2일부터 시작하고 짧은 것부터 늘어놓는다', () => {
    assert.deepEqual(tripLengths([]).map((l) => l.label), ['1박 2일']);
    assert.deepEqual(tripLengths(tours({ '7박 8일': 1, '3박4일': 1, '2박 3일': 1, '3泊4日': 1, '10박 11일': 1 })).map((l) => l.label), ['1박 2일', '2박 3일', '3박 4일', '7박 8일', '10박 11일']);
    assert.equal(tripLengthKey('3박4일'), '3-4');
    assert.equal(tripLengthKey('협의'), '');
});

test('투어를 지역과 상관없이 일정 길이로 묶고, 읽을 수 없는 기간도 빠뜨리지 않는다', () => {
    const groups = groupByLength([{ id: 'a', duration: '3박 4일' }, { id: 'b', duration: '협의' }, { id: 'c', duration: '2박 3일' }, { id: 'd', duration: '3박4일' }, { id: 'e' }]);
    assert.deepEqual(groups.map((g) => [g.label, g.items.map((p) => p.id)]), [['2박 3일', ['c']], ['3박 4일', ['a', 'd']], ['그 밖의 일정', ['b', 'e']]]);
});

test('전체는 짧은 일정부터 12~15개만 먼저 보여 준다', () => {
    const first = (counts) => { const r = firstGroups(groupByLength(tours(counts))); return [shape(r.groups), r.hidden]; };
    // 2026-12-23 운영 상품 수
    assert.deepEqual(first({ '2박 3일': 2, '3박 4일': 6, '4박 5일': 5, '5박 6일': 7, '6박 7일': 4, '7박 8일': 1 }), [[['2박 3일', 2], ['3박 4일', 6], ['4박 5일', 5]], 12]);
    assert.deepEqual(first({ '2박 3일': 8, '3박 4일': 7, '4박 5일': 1 }), [[['2박 3일', 8], ['3박 4일', 7]], 1]);
    assert.deepEqual(first({ '2박 3일': 8, '3박 4일': 9 }), [[['2박 3일', 8], ['3박 4일', 4]], 5]);
    assert.deepEqual(first({ '2박 3일': 20 }), [[['2박 3일', 12]], 8]);
    assert.deepEqual(first({ '2박 3일': 3, '3박 4일': 4 }), [[['2박 3일', 3], ['3박 4일', 4]], 0]);
    assert.deepEqual(first({}), [[], 0]);
});

test('PC·휴대폰 목록이 같은 묶기를 쓰고, 예전 지역 주소는 여행지 페이지로 넘긴다', () => {
    const read = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
    for (const file of ['components/tours-desktop/TourListDesktop.tsx', 'components/tours-mobile/TourListMobile.tsx']) {
        const source = read(file);
        for (const word of ['firstGroups', 'groupByLength', '일자별 은하수 투어', "params.get('days')"]) assert.ok(source.includes(word), `${file}: ${word}`);
        assert.ok(!source.includes('지역별 은하수 투어'), file);
    }
    assert.match(read('pages/TourProducts.tsx'), /<Navigate to=\{`\/category\/\$\{region\}`\} replace \/>/);
});
