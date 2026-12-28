import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';

const load = async (file) => {
    const { outputFiles } = await build({ entryPoints: [file], bundle: true, write: false, format: 'esm', platform: 'node' });
    return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
};
const base = 'src/components/product/commonDesign';
const model = await load(`${base}/tourModel.ts`);
const { layoutMap, project } = await load(`${base}/mapLayout.ts`);
const { photoSource } = await load(`${base}/photos.ts`);
const { COVERS } = await load(`${base}/photoPicker.ts`);
const { LIBRARY } = await load(`${base}/photoLibrary.ts`);
const { pickReviews, maskName } = await load(`${base}/reviewPicks.ts`);

const item = (title, images = []) => ({ type: 'timeline', content: { title, images } });
const day = (title, accommodation, events = [], extra = {}) => ({ dayInfo: { title, accommodation, ...extra }, events });
const included = ['공항 픽업 & 샌딩', '전일정 현지 맛집 식사', '모카포트', '캠핑 의자', '낙타 양말', '1일 1생수', '새벽 은하수 헌팅'];
const product = (extra) => ({ id: 'prod_1', name: '이름', category: '', packageType: 'full', included, mainImages: ['/m1.webp'], ...extra });

const gobi = product({
    id: 'prod_1790010605255', name: '남고비 사막앤초원 7박 8일', category: '고비사막', duration: '3박 4일',
    // 저장된 대표 명소에 일정에 없는 곳이 섞여 있어도 쓰지 않는다
    representativeSpots: [{ name: '쳉헤르 온천', img: '/hot.webp', short: '온천' }],
});
/** 한 상품 화면에 놓이는 사진 이름 모두 */
const photosOf = (t) => [
    ...model.COMPARE_PHOTOS, ...(t.night ? model.NIGHT_PHOTOS : []), ...(/luxury|standard/.test(t.stay.kind) ? model.GER_PHOTOS : []), 'window-road', t.cover.photo, t.course.photo, t.road.photo, t.brand.shot.photo, t.ending.shot.photo,
    ...t.reasons.map(s => s.photo), ...t.worries.map(w => w.shot.photo), t.meals.feature.shot.photo, ...[...t.meals.items, ...t.places.tiles, ...t.experiences.items, ...t.course.days, ...t.perks, ...t.moments.left, ...t.moments.right].map(v => v.photo),
    ...(t.stay.hotel?.photos ?? []), ...(t.stay.other?.photos ?? []),
];
const gobiDays = [
    day('욜링암', '고급게르', [item('가이드 미팅'), item('욜린암 승마 체험')]),
    day('홍고린엘스', '고급게르', [item('낙타 체험'), item('모래썰매')], { meals: { dinner: '허르헉' } }),
    day('바가가즈링촐로', '고급게르', [item('은하수 헌팅')]),
    day('울란바토르 → 공항', '숙소x', [item('공항 이동')], { meals: { breakfast: '호텔 조식' } }),
];

test('제목·여행지·체험은 그 상품의 일정에서만 만든다', () => {
    const tour = model.buildCommonTour(gobi, gobiDays);
    assert.equal(tour.region, 'gobi');
    assert.deepEqual(tour.cover.lines, ['남고비', '사막앤초원']);
    assert.equal(tour.cover.tag, '협곡에서 바위 지대까지');
    assert.equal(tour.cover.sub, '몽골리아 은하수의 3박 4일 고비 여행');
    assert.deepEqual(tour.places.tiles.map(t => t.name), ['욜링암', '홍고린엘스', '바가가즈링촐로']);
    assert.deepEqual(tour.experiences.items.map(t => t.title), ['욜링암 승마', '낙타 타기', '모래썰매', '은하수 헌팅']);
    assert.equal(tour.experiences.count, '네');
    assert.doesNotMatch(JSON.stringify(tour), /온천|hot\.webp|홉스골|폭포/);
});

test('일차 문장과 숙소는 저장된 일정·지역별 숙소 규칙을 따른다', () => {
    const tour = model.buildCommonTour(gobi, gobiDays);
    assert.deepEqual(tour.course.days.map(d => d.stay), ['숙소 · 고급 게르', '숙소 · 고급 게르', '숙소 · 일반 게르', '']);
    assert.equal(tour.course.days[0].text, '공항에서 가이드를 만나 승마를 즐겨요.');
    assert.equal(tour.course.days[1].text, '낙타 타기와 모래썰매를 즐겨요. 저녁엔 허르헉을 먹어요.');
    assert.equal(tour.course.days[3].text, '아침을 먹고 공항으로 이동해 여행을 마무리해요.');
    assert.equal(tour.stay.kind, 'luxury');
    assert.match(tour.stay.note, /바가가즈링촐로에서는 일반 게르/);
    assert.equal(tour.stay.hotel, null);
    const value = model.buildCommonTour({ ...gobi, packageType: 'value' }, gobiDays.map(d => ({ ...d, dayInfo: { ...d.dayInfo, accommodation: d.dayInfo.accommodation.replace('고급', '일반') } })));
    assert.equal(value.stay.kind, 'standard');
    assert.doesNotMatch(JSON.stringify([value.worries, value.stay, value.ending]), /욕실이 딸린|게르 안에 온수|4성급/);
});

test('4성급은 울란바토르 호텔에만 적는다', () => {
    const tour = model.buildCommonTour(product({ name: '훕스골 대자연 투어', category: '홉스굴' }), [
        day('에르덴트', '4성급 호텔'), day('훕스골', '고급게르', [item('모터보트')]), day('공항', '', [item('공항 이동')]),
    ]);
    assert.equal(tour.stay.hotel.title, '에르데네트 3성급 호텔');
    assert.ok(!tour.stay.hotel.photos.includes('hotel-night'));
    assert.doesNotMatch(JSON.stringify(tour), /4성급/);
});

test('겨울 상품은 겨울 사진을 쓰고, 포함 사항에 없는 특전은 넣지 않는다', () => {
    const tour = model.buildCommonTour(product({ name: '겨울 은하수 테를지 투어', category: '중앙몽골', included: ['캠핑 의자', '1일 1생수'], mainImages: ['/snow.webp'] }), [
        day('테를지', '일반게르', [item('거북바위')], { heroImage: '/snow2.webp' }), day('공항', ''),
    ]);
    assert.equal(LIBRARY.find(p => p.n === tour.cover.photo)?.snow, true);
    assert.deepEqual(tour.perks.map(p => p.name), ['캠핑 의자 & 테이블', '매일 생수 제공']);
    assert.equal(tour.perkCount, '두');
});

test('일정이 없는 새 상품도 오류 없이 그린다', () => {
    const tour = model.buildCommonTour(product({ mainImages: [] }), []);
    assert.deepEqual([tour.course.days, tour.course.stops, tour.places.tiles, tour.experiences.items], [[], [], [], []]);
    assert.ok(tour.cover.photo);
});

test('판매 중인 상품의 표지는 모두 다르고 크게 써도 되는 사진이다', () => {
    const first = Object.values(COVERS).map(names => names[0]);
    assert.equal(new Set(first).size, first.length);
    const names = new Set(LIBRARY.map(p => p.n));
    for (const name of Object.values(COVERS).flat()) assert.ok(names.has(name), name);
});

test('한 상품 화면에 같은 사진이 두 번 나오지 않고, 상품끼리도 고른 사진이 다르다', () => {
    const likeOf = (name) => LIBRARY.find(p => p.n === name)?.like ?? name;
    const winterDays = [day('쳉헤르', '일반게르', [item('온천욕')]), day('미니사막', '고급게르', [item('낙타 체험')]), day('테를지', '고급게르', [item('거북바위'), item('승마')]), day('공항', '', [item('공항 이동')])];
    // 실제 남고비 상품처럼 여행지가 다섯 곳인 일정으로 두 상품을 견준다
    const longDays = [day('차강소브라가', '고급게르'), ...gobiDays.slice(0, 2), day('바양작', '고급게르'), ...gobiDays.slice(2)];
    const pair = ['1795610635326', '1795610605255'].map(id => model.buildCommonTour({ ...gobi, id: `prod-${id}` }, longDays));
    const sets = [
        ...pair.map(photosOf),
        photosOf(model.buildCommonTour(product({ id: 'prod-1795590612710', name: '겨울 온천', category: '중앙몽골' }), winterDays)),
        photosOf(model.buildCommonTour(product({ id: 'prod-9', name: '테를지 올레 트레킹', category: '트레킹' }), [day('테를지', '현대식게르', [item('올레 1코스')]), day('울란바토르', '호텔'), day('공항', '', [item('공항 이동')])])),
        photosOf(model.buildCommonTour(product({ id: 'prod-10', name: '훕스골 호수', category: '홉스굴' }), [day('에르덴트', '호텔'), day('훕스골', '고급게르', [item('모터보트'), item('승마')]), day('훕스골', '고급게르', [item('순록')]), day('공항', '', [item('공항 이동')])])),
    ];
    for (const all of sets) {
        const keys = all.map(likeOf);
        assert.ok(all.every(Boolean));
        assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
    }
    const [a, b] = sets.map(all => all.filter(n => !LIBRARY.find(p => p.n === n)?.fixed));
    // 같은 여행지를 가는 상품은 쓸 사진이 정해져 있어 일부는 겹친다
    assert.ok(a.filter(n => b.includes(n)).length < a.length * 0.8);
    // 고객이 견주어 보는 표지·여행지 칸에는 서로 다른 사진이 놓인다
    assert.notEqual(pair[0].cover.photo, pair[1].cover.photo);
    pair[0].places.tiles.forEach((tile, i) => assert.notEqual(tile.photo, pair[1].places.tiles[i].photo, tile.name));
    // 겨울 상품에는 눈 사진과 계절이 드러나지 않는 사진만 고른다(모든 상품이 똑같이 쓰는 게르 비교 사진은 빼고)
    for (const name of sets[2].filter(n => !model.GER_PHOTOS.includes(n))) { const p = LIBRARY.find(v => v.n === name); if (p && !p.fixed) assert.ok(p.snow || p.season, name); }
});

test('상품 사진 줄에 있는 사진은 아래에서 다시 쓰지 않는다', () => {
    const tour = model.buildCommonTour(product({ id: 'prod-11', name: '테를지 트레킹', category: '트레킹', mainImages: ['/api/images/products/35674b19-5d75-49e4-85c2-0709c0a2f836_v1_1920x1280_320.webp'] }), [day('테를지', '현대식게르'), day('공항', '')]);
    assert.ok(!photosOf(tour).includes('terelj-peak'));
});

test('디자인 사진은 모두 있는 파일이다', () => {
    const sizes = JSON.parse(readFileSync(`${base}/photoSizes.json`, 'utf8'));
    const names = new Set(LIBRARY.map(p => p.n));
    assert.equal(names.size, LIBRARY.length);
    for (const file of ['tourModel.ts', 'places.ts', 'IntroSections.tsx', 'StaySections.tsx', 'ClosingSections.tsx', 'CompareSection.tsx']) {
        const text = readFileSync(`${base}/${file}`, 'utf8');
        for (const hit of text.matchAll(/(?:photo: |\bn=)["']([a-z0-9-]+)["']/g)) assert.ok(names.has(hit[1]), hit[1]);
        for (const list of text.matchAll(/(?:photos: |winter: |named\()\[([^\]]+)\]/g)) for (const hit of list[1].matchAll(/'([^']+)'/g)) assert.ok(names.has(hit[1]), hit[1]);
    }
    for (const p of LIBRARY) if (!p.url) assert.ok(sizes[p.n], p.n);
    for (const name of Object.keys(sizes)) {
        const { src, srcSet } = photoSource(name);
        for (const url of [src, ...(srcSet ?? '').split(',').map(v => v.trim().split(' ')[0]).filter(Boolean)]) assert.ok(existsSync(`public${url}`), url);
    }
});

test('지도는 모든 곳을 담고 이름이 서로 겹치지 않는다', () => {
    const [x, y] = project([106.917, 47.921]);
    assert.ok(Math.abs(x - 440.9) < 1 && Math.abs(y - 189.5) < 1);
    const tour = model.buildCommonTour(gobi, gobiDays);
    const map = layoutMap(tour.course.stops, tour.course.route, false);
    const [left, top, width, height] = map.viewBox.split(' ').map(Number);
    for (const mark of map.marks) assert.ok(mark.x > left && mark.x < left + width && mark.y > top && mark.y < top + height, mark.label);
    assert.equal(layoutMap(tour.course.stops.slice(0, 1), [], true), null);
});

test('후기는 실제 글에서만 고르고 이름을 가린다', () => {
    assert.equal(maskName('ahrkorea'), 'ahr***');
    assert.equal(maskName('김몽골'), '김**');
    const content = '일정이 조금 길어 아쉬웠지만 괜찮았습니다. 가이드님이 친절하셔서 정말 행복한 여행이었습니다. 별도 많이 봤어요 정말로.';
    const reviews = Array.from({ length: 5 }, (_, i) => ({ id: String(i), author: 'traveler', rating: 5, createdAt: 1, content }));
    const wall = pickReviews(reviews, reviews, '고비사막');
    assert.equal(wall.quotes[0].parts.map(p => p.text).join(''), '가이드님이 친절하셔서 정말 행복한 여행이었습니다.');
    assert.equal(wall.source, '홈페이지에 남겨 주신 고비사막 투어 고객 후기예요.');
    assert.equal(pickReviews([], reviews.slice(0, 2), '트레킹'), null);
});

test('겨울왕국만 예전 상세로 두고 새 상품은 공통 디자인을 쓴다', async () => {
    const { usesCommonDesign } = await load(`${base}/usesCommonDesign.ts`);
    assert.equal(usesCommonDesign({ id: 'prod-1796136431492' }), false);
    assert.equal(usesCommonDesign({ id: 'prod-1795610605255' }), true);
    assert.equal(usesCommonDesign({ id: 'prod-new' }), true);
});

test('되풀이 움직임은 모두 그 화면을 볼 때 시작하는 목록에 있다', () => {
    const css = readFileSync('src/components/product/commonDesign/commonDesign.css', 'utf8');
    const motion = readFileSync('src/components/product/commonDesign/motion.ts', 'utf8');
    const listed = motion.match(/const LOOPS = '([^']+)'/)[1].split(',');
    const paused = css.match(/:is\(([^)]+)\):not\(\[data-run\],\[data-run\] \*\)\{animation-play-state:paused\}/)[1].split(',');
    const looping = [...css.matchAll(/^\.ctd (\.[a-z]+)(?: path)?\{[^}]*animation:[^}]*infinite/gm)].map((m) => m[1]);
    assert.ok(looping.length >= 14);
    for (const name of looping) assert.ok(listed.includes(name) && paused.some((item) => item.split(' ')[0] === name), name);
    assert.equal(paused.length, listed.length);
});

test('고비·홉스골은 2~4명이어도 가이드와 기사가 따로 간다', () => {
    assert.deepEqual(['gobi', 'khuvsgul', 'central', 'trekking', 'golf'].map(model.hasSeparateDriver), [true, true, false, false, false]);
    const cars = readFileSync(`${base}/StaySections.tsx`, 'utf8');
    assert.match(cars, /\{!separateDriver && \([\s\S]*?한국어 가이드 겸 기사/);
    assert.match(cars, /separateDriver \? '2~6명' : '5~6명'/);
});

test('비교표에는 홈페이지 후기 건수를 적지 않는다(2026-12-28 오너 요청)', () => {
    const source = readFileSync(new URL('../src/components/product/commonDesign/CompareSection.tsx', import.meta.url), 'utf8');
    assert.doesNotMatch(source, /고객 후기|후기 수는|reviewCount/);
});

test('추가 요금 걱정의 답은 ‘모두 포함했습니다’다(2026-12-28 오너 요청)', () => {
    const model = readFileSync(new URL('../src/components/product/commonDesign/tourModel.ts', import.meta.url), 'utf8');
    assert.match(model, /'숙소, 식사, 공항 픽업을' : '숙소, 식사, 입장료를', '모두 포함했습니다'/);
    assert.match(model, /'숙소가 불편할까 걱정', \['최고의 숙소만', '엄선해서 제공해요'\]/);
});

test('말이 안 통할 걱정 카드에는 오너가 보낸 모래썰매 사진을 쓴다(2026-12-28 오너 요청)', () => {
    const { shot } = model.buildCommonTour(gobi, gobiDays).worries[2];
    assert.equal(shot.photo, 'sled-wave');
});

test('1박 2일 테를지 게르 숙소에는 오너가 보낸 게르 캠프 사진을 쓴다(2026-12-28 오너 요청)', () => {
    const days = [day('테를지', '테를지 게르', [item('캠핑장 체크인', ['/road.webp'])]), day('울란바토르 → 공항', '', [item('공항 이동')])];
    const make = (duration) => model.buildCommonTour(product({ name: '테를지 투어', category: '트레킹/골프', duration }), days).stay;
    assert.equal(make('1박 2일').title[1], '테를지 게르에서 쉬어요');
    assert.deepEqual(make('1박 2일').other.photos, ['ger-riverside']);
    assert.deepEqual(make('2박 3일').other.photos, ['/road.webp']);
});

test('식사 안내 두 줄은 오너가 보낸 문구다(2026-12-28 오너 요청)', () => {
    assert.equal(model.buildCommonTour(product({ included: ['전 일정 식사'] }), []).meals.lead, '식사는 투어 일정에 모두 포함되었어요.');
    const stay = readFileSync(new URL('../src/components/product/commonDesign/StaySections.tsx', import.meta.url), 'utf8');
    assert.match(stay, /양고기 못 드시는 분과 유아식,<[\s\S]{0,80}>비건까지 모두 조율 가능합니다!/);
    assert.doesNotMatch(stay, /간이 담백하고/);
});
