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
const { photoSource, isDesignPhoto } = await load(`${base}/photos.ts`);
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

test('겨울 상품은 상품 사진을 쓰고, 포함 사항에 없는 특전은 넣지 않는다', () => {
    const tour = model.buildCommonTour(product({ name: '겨울 은하수 테를지 투어', category: '중앙몽골', included: ['캠핑 의자', '1일 1생수'], mainImages: ['/snow.webp'] }), [
        day('테를지', '일반게르', [item('거북바위')], { heroImage: '/snow2.webp' }), day('공항', ''),
    ]);
    assert.equal(tour.cover.photo, '/snow.webp');
    assert.deepEqual(tour.perks.map(p => p.name), ['캠핑 의자 & 테이블', '매일 생수 제공']);
    assert.equal(tour.perkCount, '두');
});

test('일정이 없는 새 상품도 오류 없이 그린다', () => {
    const tour = model.buildCommonTour(product({ mainImages: [] }), []);
    assert.deepEqual([tour.course.days, tour.course.stops, tour.places.tiles, tour.experiences.items], [[], [], [], []]);
    assert.ok(tour.cover.photo);
});

test('판매 중인 같은 지역 상품끼리 표지 사진이 겹치지 않는다', () => {
    const pools = [[[10635326, 10605255, 10580064], 6], [[10439967, 92831977, 92689328], 5], [[87217772, 87175835, 84967877, 10682181], 5], [[60587579, 60316881, 60074342, 59371284], 4]];
    for (const [ids, size] of pools) assert.equal(new Set(ids.map(id => model.coverIndex(`prod_17900${id}`, size))).size, ids.length);
});

test('디자인 사진은 모두 있는 파일이다', () => {
    const names = new Set();
    for (const file of ['tourModel.ts', 'places.ts', 'IntroSections.tsx', 'StaySections.tsx', 'ClosingSections.tsx', 'CompareSection.tsx']) {
        const text = readFileSync(`${base}/${file}`, 'utf8');
        for (const hit of text.matchAll(/(?:photo: |\bn=)["']([a-z0-9/-]+)["']/g)) names.add(hit[1]);
    }
    for (const name of Object.keys(JSON.parse(readFileSync(`${base}/photoWidths.json`, 'utf8')))) names.add(name);
    assert.ok(names.size > 60);
    for (const name of [...names].filter(isDesignPhoto)) {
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
