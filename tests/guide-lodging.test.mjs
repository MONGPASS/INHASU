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
    assert.deepEqual(list.map((l) => l.name), ['Terelj Lodge', 'Gobi Camp', 'Khuvsgul Ger', 'Mystery']);
    for (const l of list) assert.equal('phone' in l, false);
    assert.equal(JSON.stringify(list).includes('99112233'), false);
    const gobi = list.find((l) => l.name === 'Gobi Camp');
    assert.deepEqual(gobi.tags, ['사막', '낙타']);
    assert.equal(m.gradeLabel(gobi), '일반 게르');
    assert.equal(m.gradeLabel(list.find((l) => l.name === 'Khuvsgul Ger')), '고급 게르 · 일반 게르');
    assert.deepEqual(m.previewLodges(null, CATS), []);
    assert.deepEqual(m.previewLodges([], CATS), []);
});

test('지역 탭은 구 홈페이지 숙소 탭 그대로 19개, 한 줄(묶음 없음)', () => {
    assert.deepEqual(m.LODGE_TABS.map((t) => t.title), ['울란바타르 숙소', '테를지 국립 공원 숙소', '미니사막 숙소', '하르허링 숙소', '쳉헤르 온천 숙소', '어르헝 폭포 숙소', '호스타이 국립 공원 숙소', '우기 호수 숙소', '차간소브락 숙소', '바양작 숙소', '욜린암 숙소', '홍고린 엘스 숙소', '바그가즈린촐로 숙소', '옹기 사원 숙소', '홉스골', '신에데르', '차강노르', '볼강', '에르덴트']);
    const groups = m.lodgeZoneGroups(m.previewLodges(LODGES, CATS));
    assert.equal(groups.reduce((n, g) => n + g.count, 0), 4);
    assert.deepEqual(groups.map((g) => g.title), ['테를지 국립 공원 숙소', '홍고린 엘스 숙소', '홉스골', '지역 확인 중']);
    const ui = readFileSync(new URL('../src/components/guide/LodgingPreview.tsx', import.meta.url), 'utf8');
    assert.ok(ui.includes("'전체 보기'"));
});

test('숙소는 관리자 지역 → 이름 → 태그 → 주소 → 소개 순서로 탭을 찾는다', () => {
    assert.equal(m.lodgeTabOf('바가가즈링촐로'), '바그가즈린촐로 숙소');
    assert.equal(m.lodgeTabOf('중앙몽골', 'Elsen Tasarkhai Camp'), '미니사막 숙소');
    assert.equal(m.lodgeTabOf('중앙몽골', '은하수 캠프', '', '우브르항가이 하르호린 솜'), '하르허링 숙소');
    assert.equal(m.lodgeTabOf('중앙몽골', '캠프', '', '', '쳉헤르 온천 옆 캠프'), '쳉헤르 온천 숙소');
    assert.equal(m.lodgeTabOf('남고비', '차강소브락 캠프'), '차간소브락 숙소');
    assert.equal(m.lodgeTabOf('남고비', 'Yolyn Am camp'), '욜린암 숙소');
    assert.equal(m.lodgeTabOf('훕스골'), '홉스골');
    assert.equal(m.lodgeTabOf('중앙몽골', '이름만 있는 캠프'), '지역 확인 중');
    const [l] = m.previewLodges({ A: { name: 'Baga gazariin chuluu', region: '바가가즈링촐로', grade: '일반게르' } });
    assert.equal(l.zone, '바그가즈린촐로 숙소');
    assert.equal(l.region, '바그가즈린촐로');
    assert.equal(l.adminRegion, '바가가즈링촐로');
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

test('게르 캠프는 지역별로 고급·일반 게르 꼬리표를 함께 달고, 남고비 일반 게르 계약 캠프·차강소브락만 일반 게르', () => {
    assert.deepEqual(m.lodgeTypesOf('고급게르, 일반게르'), ['고급게르', '일반게르']);
    assert.deepEqual(m.lodgeTypesOf('고급/일반 게르'), ['고급게르', '일반게르']);
    assert.deepEqual(m.lodgeTypesOf('5성급 호텔'), ['호텔']);
    assert.deepEqual(m.lodgeTypesOf('게스트하우스'), ['기타']);
    const list = m.previewLodges({
        T: { name: '테를지 캠프', region: '테를지', grade: '일반게르' },
        H: { name: '홉스골 캠프', region: '홉스골', grade: '고급게르' },
        S1: { name: '욜링암 캠프', region: '남고비', grade: '일반게르' },
        S2: { name: '고비 럭셔리', region: '남고비', grade: '고급게르' },
        C: { name: '차강소브락 캠프', region: '남고비', grade: '고급게르' },
        M: { name: '바가가즈 캠프', region: '중고비', grade: '일반게르' },
        U: { name: '시내 호텔', region: '울란바타르', grade: '4성급 호텔' },
        G: { name: 'G', grade: '게스트하우스' },
    }, []);
    const by = Object.fromEntries(list.map((l) => [l.name, l.types]));
    assert.deepEqual(by['테를지 캠프'], ['고급게르', '일반게르']);
    assert.deepEqual(by['홉스골 캠프'], ['고급게르', '일반게르']);
    assert.deepEqual(by['욜링암 캠프'], ['일반게르']);
    assert.deepEqual(by['고비 럭셔리'], ['고급게르', '일반게르']);
    assert.deepEqual(by['차강소브락 캠프'], ['일반게르']);
    assert.deepEqual(by['바가가즈 캠프'], ['고급게르', '일반게르']);
    assert.deepEqual(by['시내 호텔'], ['호텔']);
    assert.equal(m.gradeLabel(list.find((l) => l.name === 'G')), '게스트하우스');
    const ui = readFileSync(new URL('../src/components/guide/LodgingPreview.tsx', import.meta.url), 'utf8');
    assert.ok(!ui.includes('aria-label="숙소 종류"'), '등급으로 나누는 고르기는 없다');
});


