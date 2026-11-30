// 맞춤 견적 소개(/custom-estimate/intro, 디자인 ‘맞춤 견적 소개’ 2026-11-30): 고른 지역 → 요청서 주소 → 요청서 여행지 미리 채우기.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const load = async (entry) => {
    const out = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
    return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
};
const c = await load('src/components/estimate-intro/quoteIntroContent.ts');
const f = await load('src/components/estimate-desktop/quoteForm.ts');

test('고른 지역은 요청서 주소의 ?dest= 로, 모든 지역이 요청서 여행지 선택지와 맞는다', () => {
    for (const r of c.INTRO_REGIONS) assert.ok(f.DEST_CATEGORIES.some((d) => d.name === r.dest), r.label);
    assert.equal(c.quoteFormLink([]), '/custom-estimate');
    const link = c.quoteFormLink(['gobi', 'central']);
    assert.equal(decodeURIComponent(link), '/custom-estimate?dest=중앙 몽골 투어,고비사막 투어', '지역 순서는 화면 순서');
    assert.deepEqual(c.pickedNames(['khuvsgul', 'central']), ['중앙몽골', '홉스굴']);
});

test('요청서: 첫 지역은 여행지, 나머지는 요청 사항 첫 줄, 모르는 값은 버린다', () => {
    assert.deepEqual(f.destFromParam(null), {});
    assert.deepEqual(f.destFromParam('없는 지역'), {});
    assert.deepEqual(f.destFromParam('고비사막 투어'), { destination: '고비사막 투어' });
    assert.deepEqual(f.destFromParam('중앙 몽골 투어,홉스굴 투어,홉스굴 투어', '가족 여행이에요'),
        { destination: '중앙 몽골 투어', request: '함께 가고 싶은 지역: 홉스굴 투어\n가족 여행이에요' });
    assert.deepEqual(f.destFromParam('중앙 몽골 투어,홉스굴 투어', '함께 가고 싶은 지역: 홉스굴 투어'), { destination: '중앙 몽골 투어' }, '새로고침해도 줄이 겹치지 않는다');
    assert.match(read('src/components/estimate-desktop/useQuoteForm.ts'), /\.\.\.destFromParam\(searchParams\.get\('dest'\), draft\.form\.request\),/);
});

test('소개는 로그인 없이 열리고, 사이트 주 메뉴의 ‘맞춤 견적’이 소개로 간다', () => {
    const app = read('src/App.tsx');
    assert.match(app, /<Route path="\/custom-estimate\/intro" element=\{<CustomEstimateIntro \/>\} \/>/);
    assert.match(read('src/components/layout-desktop/DesktopHeader.tsx'), /\{ id: 'quote', label: '맞춤 견적', path: '\/custom-estimate\/intro'/);
    assert.match(read('src/components/mobile/MobileShell.tsx'), /\{ label: '맞춤 견적', path: '\/custom-estimate\/intro'/);
    assert.match(read('src/components/mobile/mobileTheme.ts'), /\{ key: 'quote', label: '맞춤 견적', path: '\/custom-estimate\/intro'/);
});

function read(file) { return readFileSync(file, 'utf8'); }
