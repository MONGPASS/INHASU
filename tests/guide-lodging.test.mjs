import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// 여행 숙소 미리보기(/travel-guide/lodging) 자료 계산과 여행 가이드 세부 메뉴(2026-12-14).
const load = async (entry) => {
    const out = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
    return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
};
const m = await load('src/components/guide/lodgingPreview.ts');
const tabs = await load('src/components/guide/guideTabs.ts');

const LODGES = {
    'Terelj Lodge': { name: 'Terelj Lodge', region: '테를지', grade: '호텔', phone: '99112233', desc: '숲 속 호텔', representativePhotos: ['https://x.test/a.webp'] },
    'Gobi Camp': { name: 'Gobi Camp', region: '홍고린엘스', grade: '일반게르', tags: '사막, 낙타', imgs: [] },
    'Khuvsgul Ger': { region: '홉스골', grade: '고급게르' },
    'Mystery': { name: 'Mystery', region: '', grade: '' },
};
const CATS = ['홉스골', '테를지', '홍고린엘스'];

test('등록 숙소를 지역 목록 순서로 고객용 목록으로 바꾸고, 전화번호는 넣지 않는다', () => {
    const list = m.previewLodges(LODGES, CATS);
    assert.deepEqual(list.map((l) => l.name), ['Khuvsgul Ger', 'Terelj Lodge', 'Gobi Camp', 'Mystery']);
    for (const l of list) assert.equal('phone' in l, false);
    assert.equal(JSON.stringify(list).includes('99112233'), false);
    const gobi = list.find((l) => l.name === 'Gobi Camp');
    assert.deepEqual(gobi.tags, ['사막', '낙타']);
    assert.equal(m.gradeLabel(gobi), '일반 게르');
    assert.equal(m.gradeLabel(list.find((l) => l.name === 'Khuvsgul Ger')), '고급 게르');
    assert.deepEqual(m.previewLodges(null, CATS), []);
    assert.deepEqual(m.previewLodges([], CATS), []);
});

test('지역 묶음은 숙소가 있는 묶음만, 숫자는 묶음 안 숙소 수', () => {
    const groups = m.lodgeZoneGroups(m.previewLodges(LODGES, CATS));
    const total = groups.reduce((n, g) => n + g.count, 0);
    assert.equal(total, 4);
    for (const g of groups) {
        assert.ok(g.count > 0);
        assert.equal(g.regions.reduce((n, r) => n + r.count, 0), g.count);
    }
});

test('시설 칸은 쉼표·가운뎃점·줄바꿈으로 나눈다', () => {
    assert.deepEqual(m.facilityItems('전기, 난로 · 침대\n샤워실'), ['전기', '난로', '침대', '샤워실']);
    assert.deepEqual(m.facilityItems(''), []);
});

test('여행 가이드 세부 메뉴 3개와 현재 탭 판단', () => {
    assert.deepEqual(tabs.GUIDE_TABS.map((t) => t.path), ['/travel-guide', '/travel-guide/lodging', '/calendar-2027']);
    const active = (p) => tabs.GUIDE_TABS.filter((t) => t.match(p)).map((t) => t.path);
    assert.deepEqual(active('/travel-guide'), ['/travel-guide']);
    assert.deepEqual(active('/travel-guide/blog'), ['/travel-guide']);
    assert.deepEqual(active('/travel-guide/lodging'), ['/travel-guide/lodging']);
    assert.deepEqual(active('/calendar-2027'), ['/calendar-2027']);
    for (const p of ['/travel-guide', '/travel-guide/lodging', '/calendar-2027']) assert.ok(tabs.isGuidePath(p));
    assert.equal(tabs.isGuidePath('/products'), false);
});

test('숙소 미리보기 주소가 라우터·검색 메타에 있고 매거진 글로 잘못 읽히지 않는다', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    assert.ok(app.indexOf('path="/travel-guide/lodging"') > 0 && app.indexOf('path="/travel-guide/lodging"') < app.indexOf('path="/travel-guide/:id"'));
    const seo = readFileSync('functions/lib/publicSeo.ts', 'utf8');
    assert.match(seo, /'\/travel-guide\/lodging':/);
    assert.match(seo, /articleMatch && !PUBLIC_STATIC_META\[path\]/);
    const ui = readFileSync('src/components/guide/LodgingPreview.tsx', 'utf8');
    assert.equal(/\.phone\b/.test(ui), false, '고객 화면에 숙소 전화번호를 쓰지 않는다');
});

test('객실(게르) 비치품은 관리자 ‘객실 비품’ 칸이나 소개 글의 ‘객실 비치용품:’ 줄에서 읽는다', () => {
    assert.deepEqual(m.amenityList('(게르) 수건, 샴푸 · 드라이기'), { note: '게르', items: ['수건', '샴푸', '드라이기'] });
    assert.deepEqual(m.amenityList('수건\n슬리퍼'), { note: '', items: ['수건', '슬리퍼'] });
    assert.deepEqual(m.amenityList(''), { note: '', items: [] });
    const [fromDesc] = m.previewLodges({ A: { name: 'A', grade: '호텔', desc: '도심 호텔\n객실 비치용품: 수건, 칫솔' } }, []);
    assert.equal(fromDesc.roomAmenities, '수건, 칫솔');
    assert.equal(fromDesc.intro, '도심 호텔');
});

test('한 캠프에 고급·일반 게르가 함께 있으면 두 종류로 읽고, 종류 고르기에 둘 다 걸린다', () => {
    assert.deepEqual(m.lodgeTypesOf('고급게르, 일반게르'), ['고급게르', '일반게르']);
    assert.deepEqual(m.lodgeTypesOf('고급/일반 게르'), ['고급게르', '일반게르']);
    assert.deepEqual(m.lodgeTypesOf('고급·일반 게르'), ['고급게르', '일반게르']);
    assert.deepEqual(m.lodgeTypesOf('일반게르', ['고급게르', '사막']), ['고급게르', '일반게르']);
    assert.deepEqual(m.lodgeTypesOf('고급게르'), ['고급게르']);
    assert.deepEqual(m.lodgeTypesOf('5성급 호텔'), ['호텔']);
    assert.deepEqual(m.lodgeTypesOf('게스트하우스'), ['기타']);
    const [camp] = m.previewLodges({ C: { name: 'C', grade: '고급게르, 일반게르' } }, []);
    assert.deepEqual(camp.types, ['고급게르', '일반게르']);
    assert.equal(m.gradeLabel(camp), '고급 게르 · 일반 게르');
    const [guest] = m.previewLodges({ G: { name: 'G', grade: '게스트하우스' } }, []);
    assert.equal(m.gradeLabel(guest), '게스트하우스');
});
