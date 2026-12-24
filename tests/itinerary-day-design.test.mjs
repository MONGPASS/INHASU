import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const load = async (file) => {
    const { outputFiles } = await build({ entryPoints: [file], bundle: true, write: false, format: 'esm', platform: 'node' });
    return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
};
const base = 'src/components/product/designTemplates';
const model = await load(`${base}/itineraryDayModel.ts`);
const { activityIcons } = await load(`${base}/itineraryIcons.ts`);
const { cloneItineraryBlocks } = await load('src/components/admin/itineraryImport.ts');

const item = (title, description = '', images = [], extra = {}) => ({ type: 'timeline', content: { id: title, title, description, images, ...extra } });
const spots = [
    { name: '홉스골 모터보트 체험', short: '모터보트에서 바라보는 풍경', img: '/boat' },
    { name: '홉스골', short: '몽골의 바다, 홉스골 호수', img: '/lake1', subImgs: ['/lake2', '/lake3'] },
];
const day = {
    dayInfo: { id: 'd2', dayLabel: '2일차', title: '에르덴트 · 홉스골', description: '호수를 만나요.\n\n이동 6시간 내외', heroImage: '/hero' },
    events: [
        item('조식'), item('순록 및 차탄민족 체험', '차탄족의 삶', ['/reindeer']), item('캠핑장 체크인', '짐을 풀어요', ['/camp']),
        item('환전', '시내에서 바꿔요', [], { badge: '환전' }), item('은하수 헌팅', '밤하늘', ['/night']),
    ],
};

test('여행지 표기가 달라도 같은 영문 지명을 찾고 모르는 곳은 비운다', () => {
    for (const name of ['훕스골 호수', '홉스굴', '홉스골']) assert.equal(model.findPlace(name).en, 'KHUVSGUL');
    assert.equal(model.findPlace('에르덴트').en, 'ERDENET');
    assert.equal(model.findPlace('무릉').en, 'MURUN');
    assert.equal(model.findPlace('이름 없는 곳'), null);
    assert.equal(model.dayPlaceName('테를지 · 공항'), '테를지');
    assert.equal(model.dayPlaceName('울란바토르 → 에르데넷'), '에르데넷');
});

test('저장된 일정만으로 일차의 모든 구역을 채운다', () => {
    const [view] = model.buildDayViews([day], { spots });
    assert.equal(view.placeEn, 'KHUVSGUL');
    assert.equal(view.subtitle, '몽골의 바다, 홉스골 호수');
    assert.equal(view.intro, '호수를 만나요.');
    assert.equal(view.move, '이동 6시간 내외');
    assert.deepEqual(view.photos, ['/hero', '/lake1', '/lake2']);
    assert.equal(view.main.title, '순록 및 차탄민족 체험');
    assert.deepEqual(view.cards.map(card => card.title), ['캠핑장 체크인']);
    assert.equal(view.night.title, '은하수 헌팅');
    assert.deepEqual(view.notices, [{ label: '환전', text: '시내에서 바꿔요' }]);
    assert.match(view.tip, /호숫가/);
});

test('겨울 상품에는 여름 TIP을 붙이지 않고, 자료가 없으면 구역을 비운다', () => {
    assert.equal(model.buildDayViews([day], { spots, winter: model.isWinterTour('겨울 은하수 대자연') })[0].tip, '');
    const [bare] = model.buildDayViews([{ dayInfo: { id: 'x', dayLabel: '1일차', title: '이름 없는 곳' }, events: [item('산책')] }]);
    assert.deepEqual([bare.placeEn, bare.subtitle, bare.tip, bare.main, bare.night], ['', '', '', null, null]);
    assert.deepEqual([bare.photos, bare.cards, bare.notices], [[], [], []]);
});

test('저장한 사진과 설명은 어느 구역에든 남는다', () => {
    const gallery = ['/hero', '/g1', '/g2', '/g3', '/g4'];
    const long = '아주 긴 설명이라 사진 카드에는 얹지 않고 일정 목록의 그 항목 아래에 두어야 하는 문구입니다. 끝까지 보여야 합니다.';
    const [view] = model.buildDayViews([{ dayInfo: { ...day.dayInfo, galleryImages: gallery }, events: [...day.events, item('승마 체험', long, ['/horse']), item('자유 시간', '쉬어요')] }], { spots });
    const shown = [...view.photos, ...view.cards.map(card => card.image)];
    for (const src of [...gallery, '/camp', '/horse']) assert.ok(shown.includes(src), src);
    assert.equal(view.lines.find(line => line.text === '승마 체험').note, long);
    assert.equal(view.lines.find(line => line.text === '자유 시간').note, '쉬어요');
});

test('대표 명소가 없는 상품에 불러온 일정은 일정 항목의 둘째 사진으로 위 사진을 채운다', () => {
    const [view] = model.buildDayViews([{ dayInfo: day.dayInfo, events: [item('모터보트 체험', '', ['/b1', '/b2']), item('승마 체험', '', ['/h1', '/h2'])] }]);
    assert.deepEqual(view.photos, ['/hero', '/b2', '/h2']);
    assert.deepEqual([view.main.image, view.cards[0].image], ['/b1', '/h1']);
});

test('큰 사진이 떠나온 곳의 명소 사진이면 도착지 사진을 앞에 둔다', () => {
    const withCity = [...spots, { name: '에르덴트', short: '도시', img: '/city', subImgs: ['/hero'] }];
    assert.deepEqual(model.buildDayViews([day], { spots: withCity })[0].photos, ['/lake1', '/lake2', '/lake3']);
    // 떠나온 곳의 소개가 저장돼 있으면 도착지 소개로
    const spotsWithText = withCity.map(spot => ({ ...spot, desc: `${spot.name} 소개` }));
    const moved = { ...day, dayInfo: { ...day.dayInfo, description: '에르덴트 소개' } };
    assert.match(model.buildDayViews([moved], { spots: spotsWithText })[0].intro, /홉스골/);
    // 다른 명소 사진은 그대로 큰 사진으로 둔다
    const other = [...spots, { name: '테를지', short: '', img: '/hero' }];
    assert.equal(model.buildDayViews([day], { spots: other })[0].photos[0], '/hero');
});

test('다른 상품에서 불러온 일정도 같은 결과로 그린다', () => {
    const blocks = [{ id: 'a', type: 'dayInfo', content: day.dayInfo }, ...day.events.map((block, i) => ({ id: `t${i}`, ...block }))];
    const [info, ...events] = cloneItineraryBlocks(blocks, 1);
    assert.deepEqual(model.buildDayViews([{ dayInfo: info.content, events }], { spots }), model.buildDayViews([day], { spots }));
});

test('시설 표기와 활동 아이콘', () => {
    assert.deepEqual(model.stayTags({ accommodationAmenities: ['전기O', '샤워X', '4인 1실'] }), [{ label: '전기 가능', on: true }, { label: '샤워 없음', on: false }, { label: '4인 1실', on: true }]);
    const labels = (...titles) => activityIcons(titles).map(icon => icon.label);
    assert.deepEqual(labels('칭기스칸 기마동상·거북바위 관람'), ['칭기스칸 동상', '거북바위']);
    assert.deepEqual(labels('승마체험', '승마 투어', '은하수 헌팅'), ['승마', '별 보기']);
    assert.deepEqual(labels('조식', '점심식사'), []);
});

test('운영 일정에 섞여 있는 표기도 정리해 보여 준다', () => {
    assert.deepEqual(model.splitDescription('사막입니다.\n\n7-8시간'), { intro: '사막입니다.', move: '이동 7-8시간' });
    assert.equal(model.splitDescription('이동 6시간 내외').move, '이동 6시간 내외');
    assert.equal(model.splitDescription('승마 2시간 체험').move, '');
    assert.ok(model.isNone('조식x') && model.isNone('숙소X') && !model.isNone('캠프식'));
    assert.deepEqual(model.stayTags({ accommodationAmenities: ['전기 O 샤워 X 인터넷 가능'] }).map(t => t.label), ['전기 가능', '샤워 없음', '인터넷 가능']);
    assert.equal(model.findPlace('바그가즈린촐로').en, 'BAGA GAZRIIN CHULUU');
    const photo = (title, src) => ({ type: 'timeline', content: { title, description: '', images: [src] } });
    const [view] = model.buildDayViews([{ dayInfo: { title: '차강소브라가' }, events: [photo('가이드 미팅 후 차강소브락 이동', '/meet'), photo('차강소브라가 도착 / 트래킹', '/walk')] }]);
    assert.equal(view.main.image, '/walk');
});

test('사진 없는 활동은 같은 활동의 대표 명소 사진으로 채우고 되풀이하지 않는다', () => {
    const item = title => ({ type: 'timeline', content: { title, description: '' } });
    const day = () => ({ dayInfo: { title: '테를지' }, events: [item('승마 체험 (1시간 내외)'), item('은하수헌팅')] });
    const activity = [{ name: '승마 투어', img: '/horse' }, { name: '몽골리아 은하수 헌팅', img: '/sky1', subImgs: ['/sky2'] }];
    const views = model.buildDayViews([day(), day(), day()], { spots: activity });
    assert.deepEqual(views.map(v => v.main?.image ?? null), ['/horse', null, null]);
    assert.deepEqual(views.map(v => v.night?.image ?? null), ['/sky1', '/sky2', null]);
});

test('일정에는 숙소 종류만 두고 사진·시설은 창에서만 보여 준다', async () => {
    const page = await readFile(`${base}/DesignItinerary.tsx`, 'utf8');
    const stay = page.slice(page.indexOf('function Stay('), page.indexOf('function DaySection('));
    assert.match(stay, /<StayPopup /);
    assert.doesNotMatch(stay, /tags\.map|<Photo|<details/);
    const popup = await readFile(`${base}/StayPopup.tsx`, 'utf8');
    for (const part of ['createPortal', 'showModal', 'lockBodyScroll', 'images', 'stay.description', 'stay.address', 'tags']) assert.ok(popup.includes(part), part);
});

test('숙소 줄은 이름 대신 종류를 보여 준다', () => {
    const label = (accommodation, packageType, more = {}) => model.stayView({ accommodation, ...more }, packageType).label;
    assert.equal(label('테를지 롯지 (Terelj Lodge)', 'full', { accommodationType: '고급게르' }), '고급게르');
    assert.equal(label('Bayankhad Star Lodge(일반게르)', 'full', { accommodationType: '일반게르' }), '일반게르');
    assert.equal(label('Grand Hill Mongolia', 'full', { accommodationType: '호텔' }), '4성급 호텔');
    for (const name of ['4성급', '3성급 호텔', '3성급/4성급 호텔', '4성급 호텔 2인1실']) {
        assert.equal(label(name, 'full'), '4성급 호텔');
        assert.equal(label(name, 'value'), '3성급 호텔');
    }
    assert.equal(label('일반/고급게르', 'full'), '고급게르');
    assert.equal(label('일반/고급게르', 'value'), '일반게르');
    // 저장된 게르 등급은 상품 구분으로 바꾸지 않는다
    assert.equal(label('일반 게르', 'full'), '일반게르');
    // 종류를 알 수 없으면 저장된 이름 그대로
    assert.equal(label('현대식게르 4인1실', 'full'), '현대식게르');
    assert.equal(label('고급 캠프', 'full'), '고급 캠프');
    assert.equal(label('3성급 호텔', null), '3성급 호텔');
    for (const name of ['숙소x', '호텔x', '게르x', '숙박 없음', '숙소 없음']) assert.ok(model.isNone(name), name);
});

test('숙소 창에는 숙소를 알 수 있는 이름·주소를 넣지 않는다', () => {
    const stay = model.stayView({ accommodation: '테를지 롯지 (Terelj Lodge)', accommodationType: '고급게르', accommodationSubtitle: 'Тэрэлж', accommodationAddress: '테를지', accommodationDescription: 'Terelj Lodge는 조용합니다', accommodationAmenities: ['샤워'] }, 'full');
    assert.deepEqual(stay, { label: '고급게르', tags: [{ label: '샤워', on: true }], images: [], subtitle: '', description: '', address: '' });
    assert.deepEqual(model.stayView({ accommodation: '4성급 호텔 2인1실' }, 'full').tags, [{ label: '2인1실', on: true }]);
    assert.equal(model.stayView({ accommodation: '고급 게르', accommodationDescription: '샤워실이 있는 고급 게르' }, 'full').description, '샤워실이 있는 고급 게르');
});

test('숙소 등급은 묵는 지역 기준이고, 체크인 문구도 숙소 줄과 같다', () => {
    const label = (title, accommodation, packageType = 'full') => model.stayView({ title, accommodation }, packageType).label;
    assert.equal(label('열트산 → 울란바타르', '3성급 호텔 2인1실'), '4성급 호텔');
    assert.equal(label('공항 · 에르덴트', '4성급'), '3성급 호텔');
    assert.equal(label('므릉', '므릉 여행자 숙소 (겨울 운영 확인)'), '3성급 호텔');
    assert.equal(label('홉스굴', '고급 캠프 (겨울 운영 확인)'), '고급게르');
    assert.equal(label('욜린암', '일반 게르'), '고급게르');
    assert.equal(label('욜린암', '일반 게르', 'value'), '일반게르');
    assert.equal(label('바그가즈린촐로', '고급 게르'), '일반게르');
    const line = (title, accommodation, text, packageType = 'full') => model.buildDayViews([{ dayInfo: { id: 'd', title, accommodation }, events: [{ type: 'timeline', content: { title: text } }] }], { packageType })[0].lines[0].text;
    assert.equal(line('울란바타르', '3성급 호텔 2인1실', '호텔 체크인(2인 1실, 3성급)'), '호텔 체크인(2인 1실, 4성급)');
    assert.equal(line('에르덴트', '4성급 호텔', '4성급 호텔 체크인'), '3성급 호텔 체크인');
    assert.equal(line('볼간', '3성급 호텔', '호텔 체크인(3성급, 2인1실)'), '호텔 체크인(2인1실)');
    assert.equal(line('볼간', '3성급 호텔', '호텔 체크인(3성급)'), '호텔 체크인');
    assert.equal(line('울란바타르', '3성급', '호텔 체크인(3성급)', 'value'), '호텔 체크인(3성급)');
});

test('저장된 숙소와 실제 숙소의 종류가 다르면 그 숙소의 사진·시설은 창에 넣지 않는다', () => {
    const camp = { accommodation: 'Bayankhad Star Lodge(일반게르)', accommodationType: '일반게르', accommodationImages: ['/camp.webp'], accommodationAmenities: ['샤워 X'], accommodationDescription: '공용 샤워' };
    assert.deepEqual(model.stayView({ ...camp, title: '홉스골 호수' }, 'full'), { label: '고급게르', tags: [], images: [], subtitle: '', description: '', address: '' });
    assert.deepEqual(model.stayView({ ...camp, title: '홉스골 호수' }, 'value').images, ['/camp.webp']);
});

const line = (text, note = '') => ({ text, note });
test('짧은 준비 항목만 순서 그대로 한 줄로 모은다', () => {
    const join = (...lines) => model.joinShortLines(lines).map(row => row.text);
    assert.deepEqual(join(line('가이드 미팅'), line('유심'), line('환전'), line('장보기'), line('승마 체험')), ['가이드 미팅', '유심 · 환전 · 장보기', '승마 체험']);
    // 설명이 있는 항목은 합치지 않고, 어떤 항목도 빠지거나 순서가 바뀌지 않는다
    const source = [line('유심'), line('환전', '시내에서 바꿔요'), line('장보기'), line('칭기스칸 기마동상 관람'), line('캠핑장 체크인'), line('저녁 식사')];
    const copy = structuredClone(source);
    const rows = model.joinShortLines(source);
    assert.deepEqual(rows.flatMap(row => row.text.split(' · ')), source.map(row => row.text));
    assert.ok(rows.some(row => row.text === '환전' && row.note === '시내에서 바꿔요'));
    assert.deepEqual(source, copy, '저장된 일정은 그대로다');
});

test('일정표 사진은 같은 장소의 큰 사진으로, 한 상품에서 한 번만', async () => {
    const photos = await load(`${base}/itineraryPhotos.ts`);
    const block = (id, title, ...events) => ({ dayInfo: { id, dayLabel: id, title, heroImage: '/low' }, events: events.map(e => item(e, '', [`/low-${e}`])) });
    const views = model.buildDayViews([
        block('1', '공항 · 테를지국립공원', '유심', '장보기', '칭기스칸 기마동상 관람', '거북바위 관람', '승마 체험', '은하수 헌팅'),
        block('2', '테를지 · 홉스골', '모터보트 체험', '열트산 트레킹'),
        block('3', '이름 없는 곳', '산책'),
        block('4', '테를지 · 공항', '조식 후 출발'),
    ], {});
    const list = photos.arrangeDayPhotos(views);
    const all = list.flatMap(d => [...d.top, ...d.cards, d.main, d.night].filter(Boolean).map(p => p.image));
    assert.equal(new Set(all).size, all.length);
    assert.ok(!all.includes('/low-유심') && !all.includes('/low-장보기'));
    assert.ok(list[0].top.every(p => p.image.startsWith('/img/')));
    assert.equal(list[2].top[0].image, '/low', '우리 사진이 없는 곳은 저장된 사진 그대로');
    assert.ok(!all.some(src => src.includes('terelj-rocks')), '열트산과 같은 사진은 겹치지 않는다');
    // 상품 소개에 나온 사진은 다시 쓰지 않는다
    const again = photos.arrangeDayPhotos(views, new Set(['terelj-turtle']));
    assert.ok(!JSON.stringify(again).includes('itinerary/terelj-turtle.webp'));
    // 겨울 상품은 같은 장소의 눈 풍경을 먼저, 상품 소개에 나온 것은 빼고
    const spa = model.buildDayViews([block('1', '쳉헤르 온천', '온천욕'), block('2', '테를지', '거북바위 관람')], {});
    const snow = photos.arrangeDayPhotos(spa, new Set(['snow-tub']), [], true);
    assert.ok(snow[0].top[0].image.includes('snow-steam') && snow[1].main.image.includes('snow-turtle'));
    assert.ok(!JSON.stringify(photos.arrangeDayPhotos(spa)).includes('snow-') && !JSON.stringify(snow).includes('snow-tub'));
    assert.ok(!JSON.stringify(snow[0]).includes('tsenkher-'), '눈 풍경과 여름 풍경을 섞지 않는다');
    for (let n = 1; n <= 7; n++) assert.equal(photos.cardRows(n).reduce((a, b) => a + b, 0), n);
});

test('일정표 사진 파일이 모두 있다', async () => {
    const { existsSync, readdirSync } = await import('node:fs');
    const source = await readFile(`${base}/itineraryPhotos.ts`, 'utf8');
    const names = new Set([...source.matchAll(/\bn: '([\w/-]+)'/g)].map(m => m[1]));
    for (const name of names) {
        if (new RegExp(`n: '${name}', url: `).test(source)) continue;
        if (name.includes('/')) {
            const widths = source.match(new RegExp(`'${name}': \\[([\\d, ]+)\\]`))[1].split(', ');
            for (const w of widths) assert.ok(existsSync(`public/img/${name}-${w}.webp`), `${name}-${w}`);
        } else for (const end of ['', '-700']) assert.ok(existsSync(`public/img/itinerary/${name}${end}.webp`), name + end);
    }
    const unused = readdirSync('public/img/itinerary').filter(f => !names.has(f.replace(/(-700)?\.webp$/, '')));
    assert.deepEqual(unused, []);
});
