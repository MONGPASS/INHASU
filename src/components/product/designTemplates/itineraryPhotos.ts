import type { RepresentativeSpotSnapshot } from '../../../types/product';
import { isRoutine, type DayView, type Scene } from './itineraryDayModel';

/**
 * 상품 일정표의 사진(2026-12-24 오너 요청: 디자인처럼 가지런하게, 저해상도 사진은 같은 장소의 고해상도로).
 * 오너 디자인 ‘여행지별 일정표’의 사진과 문구를 여행지별로 적어 두고(public/img/itinerary, 폭 700과 1400),
 * 저장된 일정에 있는 여행지·활동의 사진만 고른다. 한 상품에서 같은 사진은 한 번만, 위쪽 상품 소개에 나온 사진은 다시 쓰지 않는다.
 * 관리자에 새로 올린 큰 사진(가로 1200 이상)은 이 목록보다 먼저 쓴다. 목록에 없는 장소는 저장된 사진을 그대로 보여 준다.
 */
interface Shot {
    /** public/img/itinerary의 이름. ‘/’가 들어 있으면 테마 페이지 사진 */
    n: string;
    /** 관리자에 이미 올린 사진이면 그 주소 */
    url?: string;
    /** 사진에서 보일 자리(object-position) */
    pos?: string;
    /** 카드 문구 — 두 줄이면 위·아래에 하나씩 */
    cap?: string[];
    /** 그날 일정에 이 말이 있을 때만. 이 사진을 쓰면 같은 말이 든 항목의 저장된 사진은 쓰지 않는다 */
    needs?: RegExp;
    /** 일정 어디든 이 말이 있으면 쓰지 않는다 — 같은 사진이 그 이름으로 나온다 */
    unless?: RegExp;
    /** 상품 소개(commonDesign)에서 쓰는 같은 사진의 이름 */
    same?: string;
}
interface SceneShot extends Shot { title: string; text: string }
interface PlaceShots {
    /** 맨 위 큰 사진 1 · 작은 사진 2에 쓰는 순서 */
    top: Shot[];
    main: SceneShot[];
    cards: Shot[];
    /** 여행지 이름이 없어도 이 여행지 사진으로 보여 주는 일정 항목 */
    covers?: RegExp;
}

const RIDE = /승마/;
const CAMEL = /낙타/;
const TURTLE = /거북\s*바위/;

const TERELJ_PARK = { title: '바위산과 초원이 어우러진 테를지', text: '아름다운 바위산과 넓은 초원, 맑은 강이 어우러진\n몽골을 대표하는 국립공원이에요.' };

const PLACES: Record<string, PlaceShots> = {
    KHUVSGUL: {
        covers: /호수/,
        top: [
            { n: 'khuvsgul-boat', pos: '50% 58%', same: 'khuvsgul/lake-speedboat', needs: /보트/ }, { n: 'khuvsgul-grazing' },
            { n: 'khuvsgul-spring' }, { n: 'khuvsgul-riders', same: 'horse/lakeside-ride', needs: RIDE }, { n: 'khuvsgul-clear', same: 'khuvsgul/lake-clear' },
        ],
        main: [
            { n: 'khuvsgul-hill', pos: '50% 60%', title: '몽골의 푸른 진주, 홉스골', text: '바다처럼 넓고 맑은 몽골 최대의 담수호예요.\n호수를 둘러싼 침엽수 숲과 초원이 어우러져,\n몽골의 스위스라고도 불려요.' },
            { n: 'khuvsgul-flagboat', pos: '50% 55%', needs: /보트/, title: '호수 위에서 바라보는 홉스골', text: '보트를 타고 호수로 나가면 맑은 물과 숲,\n멀리 산자락이 한눈에 들어와요.' },
        ],
        cards: [
            { n: 'khuvsgul-herder', pos: '50% 40%', cap: ['순록과 함께 사는 유목민'], needs: /순록|차탄/ }, { n: 'khuvsgul-horses', pos: '50% 70%', cap: ['호숫가 초원을', '말 타고 달려요'], needs: RIDE },
            { n: 'khuvsgul-reindeer', cap: ['숲속의 순록과 유목민 천막'], needs: /순록|차탄/ }, { n: 'khuvsgul-clear', cap: ['바닥까지 비치는 맑은 호수'], same: 'khuvsgul/lake-clear' },
            { n: 'khuvsgul-riders', cap: ['호숫가를 따라 말을 타는 여행자들'], same: 'horse/lakeside-ride', needs: RIDE }, { n: 'khuvsgul-grazing', cap: ['호숫가에서 풀을 뜯는 말들'] },
        ],
    },
    ERDENET: {
        covers: /시내/,
        top: [{ n: 'erdenet-view', pos: '50% 82%' }, { n: 'erdenet-street', pos: '50% 70%' }, { n: 'erdenet-square', pos: '45% 50%' }],
        main: [{ n: 'erdenet-palace', pos: '50% 62%', title: '광산이 만든 도시, 에르데넷', text: '구리 광산과 함께 성장한\n몽골 북부의 도시예요.' }],
        cards: [],
    },
    TSENKHER: {
        top: [{ n: 'tsenkher-view', pos: '50% 60%', same: 'tsenkher' }, { n: 'tsenkher-camp', pos: '50% 60%' }, { n: 'tsenkher-gers', pos: '50% 70%' }],
        main: [{ n: 'tsenkher-pool', pos: '50% 60%', same: 'tsenkher-pool', title: '숲으로 둘러싸인 천연 온천, 쳉헤르 온천', text: '산과 숲에 둘러싸인 골짜기에서 솟아나는 천연 온천이에요.\n노천탕에 느긋하게 몸을 담그고\n장거리 이동의 피로를 풀어 보세요.' }],
        cards: [{ n: 'tsenkher-yaks', pos: '50% 60%', cap: ['어미 야크와 새끼 야크'] }, { n: 'tsenkher-yak-camp', pos: '50% 60%', cap: ['게르 캠프 앞을 거니는 야크'] }, { n: 'tsenkher-horses', pos: '50% 65%', cap: ['숲 가장자리 초원에서 쉬는 말들'], same: 'horse/forest-meadow' }],
    },
    'UGII LAKE': {
        covers: /호수/,
        top: [{ n: 'ugii-cattle', pos: '50% 70%', same: 'ugii-lake' }, { n: 'ugii-cabin', pos: '50% 40%' }, { n: 'ugii-waves', pos: '50% 55%' }],
        main: [],
        cards: [{ n: 'ugii-gulls', pos: '45% 50%', cap: ['호수 위를 떠다니는 갈매기'] }, { n: 'ugii-horses', pos: '50% 60%', cap: ['숲 가장자리에서 쉬는 말들'] }, { n: 'ugii-hill', pos: '50% 65%', cap: ['황금빛 초원 언덕을 걷는 여행자'] }],
    },
    'ORKHON FALLS': {
        covers: /폭포/,
        top: [{ n: 'orkhon-dusk', pos: '50% 55%', same: 'central/orkhon-dusk' }, { n: 'orkhon-river', pos: '50% 60%' }, { n: 'orkhon-gorge', pos: '50% 55%' }],
        main: [{ n: 'orkhon-falls', pos: '50% 45%', same: 'orkhon-falls', title: '초원 아래로 떨어지는 폭포, 오르홍 폭포', text: '화산이 만든 현무암 협곡으로 물줄기가 떨어져요.\n멀리서 보면 평평한 초원뿐이다가,\n가까이 가면 땅 아래로 쏟아지는 폭포가 나타나요.' }, { n: 'orkhon-yak', pos: '35% 50%', title: '야크 떼가 노니는 오르홍 계곡', text: '초원 곳곳에서 야크와 말, 양 떼가\n풀을 뜯고 있어요.' }],
        cards: [{ n: 'orkhon-close', pos: '50% 60%', cap: ['협곡 아래로 내려가', '폭포를 가까이에서'] }, { n: 'orkhon-riding', pos: '50% 55%', cap: ['오르홍 계곡 승마'], needs: RIDE }, { n: 'orkhon-yak', pos: '35% 50%', cap: ['오르홍 계곡의 아기 야크'] }, { n: 'orkhon-stream', pos: '50% 65%', cap: ['폭포 아래로 흐르는 오르홍 강'] }],
    },
    KHARKHORIN: {
        covers: /사원|에르덴조/,
        top: [{ n: 'kharkhorin-gate', pos: '50% 70%', same: 'kharkhorin' }, { n: 'kharkhorin-stupas', pos: '50% 75%', same: 'central/erdene-stupas' }, { n: 'kharkhorin-dusk', pos: '50% 55%' }],
        main: [{ n: 'kharkhorin-hall', pos: '50% 60%', title: '몽골에서 가장 오래된 불교 사원, 에르덴조', text: '108개의 하얀 불탑이 사원을 네모나게 둘러싸고 있어요.\n13세기 몽골 제국의 수도 카라코룸이 있던 자리에서\n천천히 걸어 봐요.' }],
        cards: [{ n: 'kharkhorin-wall', pos: '50% 72%', cap: ['붉은 담장 너머의 사원'] }, { n: 'kharkhorin-blue', cap: ['푸른 기와가 빛나는 법당'] }, { n: 'kharkhorin-roof', pos: '75% 75%', cap: ['섬세하게 장식된 사원 지붕'] }],
    },
    'ELSEN TASARKHAI': {
        covers: /미니\s*사막/,
        top: [{ n: 'elsen-dunes', pos: '50% 60%', same: 'dunes-sky' }, { n: 'elsen-van', pos: '50% 65%', same: 'khongor-van' }, { n: 'elsen-camels', pos: '50% 62%', same: 'mini-gobi' }],
        main: [{ n: 'elsen-view', title: '초원 위의 작은 고비, 엘승타사르하이', text: '초원과 사막이 함께 있는 모래언덕 지대예요.\n남쪽 고비까지 가지 않아도 사막을 만날 수 있어\n‘미니 고비’라고도 불려요.' }],
        cards: [
            { n: 'elsen-ride', cap: ['낙타 타기 체험', '초원과 사막을 천천히'], needs: CAMEL, same: 'camel-ride' }, { n: 'elsen-sled', pos: '65% 50%', cap: ['모래썰매 (샌드보드)'], needs: /썰매|샌드보드/, same: 'sledding-child' },
            { n: 'elsen-group', pos: '92% 50%', cap: ['다 함께 인생샷'], needs: CAMEL },
        ],
    },
    'KHONGORYN ELS': {
        covers: /고비/,
        top: [{ n: 'khongor-storm', pos: '50% 60%', same: 'khongor-wide' }, { n: 'khongor-camels', pos: '50% 55%', same: 'camels' }, { n: 'khongor-meadow', pos: '50% 55%' }, { n: 'khongor-wind', same: 'gobi/dune-wind' }],
        main: [{ n: 'khongor-clouds', pos: '50% 60%', same: 'khongor-storm', title: '노래하는 사막, 홍고린엘스', text: '끝없이 이어지는 거대한 모래언덕이에요.\n정상까지 오르면 모래 물결이 끝없이 펼쳐지고,\n내려올 때는 모래가 우는 듯한 소리를 들을 수 있어요.' }, { n: 'khongor-wind', same: 'gobi/dune-wind', title: '노래하는 사막, 홍고린엘스', text: '끝없이 이어지는 거대한 모래언덕이에요.\n정상까지 오르면 모래 물결이 끝없이 펼쳐져요.' }],
        cards: [
            { n: 'khongor-endless', cap: ['끝없이 이어지는 모래언덕'], same: 'khongor' }, { n: 'khongor-resting', pos: '94% 55%', cap: ['쉬고 있는 낙타'] }, { n: 'khongor-herd', pos: '50% 75%', cap: ['초원에서 쉬는 낙타들'] },
            { n: 'khongor-ger-camel', pos: '50% 75%', cap: ['게르 옆에서 쉬는 낙타'], same: 'dune-camp' }, { n: 'khongor-wind', cap: ['바람이 그린 모래언덕 능선'], same: 'gobi/dune-wind' },
        ],
    },
    'YOLYN AM': {
        covers: /계곡|협곡/,
        top: [{ n: 'yolyn-horses', pos: '50% 65%', same: 'yolyn-horses' }, { n: 'yolyn-green', pos: '50% 70%', same: 'green-valley-walk' }, { n: 'yolyn-ice', pos: '60% 55%', same: 'yolyn-ice' }, { n: 'yolyn-path', pos: '50% 55%' }, { n: 'yolyn-cliff' }, { n: 'yolyn-flowers', pos: '50% 60%' }],
        main: [{ n: 'yolyn-stream', pos: '50% 60%', title: '독수리의 계곡, 욜링암', text: '얼음 계곡이라고도 불리는 깊은 골짜기예요.\n안쪽으로 들어가면 양쪽으로 절벽이 좁아지고,\n시원한 그늘과 계곡물이 이어져요.' }],
        cards: [
            { n: 'yolyn-riding', pos: '35% 55%', cap: ['말 타고', '골짜기 탐험'], needs: RIDE, same: 'yolyn-riding' }, { n: 'yolyn-pika', pos: '50% 55%', cap: ['골짜기의 귀여운 친구, 피카'] }, { n: 'yolyn-walk', pos: '50% 60%', cap: ['협곡 입구까지 걷는 길'], same: 'yolyn-walk' },
            { n: 'yolyn-flowers', pos: '50% 60%', cap: ['들꽃 핀 골짜기'] }, { n: 'yolyn-cliff', cap: ['하늘로 솟은 절벽'] }, { n: 'yolyn-path', pos: '50% 55%', cap: ['절벽 사이로 이어지는 길'] }, { n: 'yolyn-road', pos: '70% 70%', cap: ['고개 넘어 가는 길'] },
        ],
    },
    BAYANZAG: {
        covers: /불타는|공룡/,
        top: [{ n: 'bayanzag-wide', pos: '50% 55%', same: 'bayanzag' }, { n: 'bayanzag-traveler', pos: '30% 65%', same: 'bayanzag-traveler' }, { n: 'bayanzag-dusk', same: 'dune-sunset' }, { n: 'bayanzag-clouds', pos: '50% 60%' }, { n: 'bayanzag-path', pos: '50% 45%' }, { n: 'bayanzag-sunset', pos: '50% 55%', same: 'sunset-two' }],
        main: [{ n: 'bayanzag-caravan', pos: '50% 45%', same: 'gobi/bayanzag-caravan', title: '불타는 절벽, 바양작', text: '깎아지른 듯한 붉은 절벽이 장관을 이뤄요.\n해 질 녘이면 절벽이 불타는 듯 붉게 물들고,\n공룡 알 화석이 처음 발견된 곳으로도 유명해요.' }],
        cards: [
            { n: 'bayanzag-pillar', pos: '50% 55%', cap: ['햇살에 물든 바위 기둥'] }, { n: 'bayanzag-sky', pos: '50% 60%', cap: ['파란 하늘 아래 붉은 절벽'], same: 'bayanzag-cliff' }, { n: 'bayanzag-tower', pos: '40% 45%', cap: ['하늘로 솟은 바위 기둥'] },
            { n: 'bayanzag-clouds', pos: '50% 60%', cap: ['구름 아래 늘어선 절벽'] }, { n: 'bayanzag-path', pos: '50% 45%', cap: ['절벽 위를 걷는 산책길'] },
        ],
    },
    'TSAGAAN SUVARGA': {
        covers: /침식|절벽/,
        top: [{ n: 'suvarga-sky', pos: '50% 60%', same: 'tsagaan-suvarga' }, { n: 'suvarga-strata', pos: '70% 60%' }, { n: 'suvarga-rest', pos: '50% 55%' }],
        main: [{ n: 'suvarga-canyon', pos: '50% 60%', title: '오래전 바다였던 곳, 차강소브라가', text: '‘하얀 불탑’이라는 뜻의 이름처럼\n하얗고 붉은 절벽이 끝없이 이어져요.\n몽골의 그랜드캐년이라고도 불려요.' }],
        cards: [{ n: 'suvarga-walk', pos: '55% 60%', cap: ['골짜기로 내려가', '절벽 사이를 걸어요'] }, { n: 'suvarga-edge', pos: '50% 38%', cap: ['절벽 끝에서 만끽하는 풍경'], same: 'cliff-arms' }, { n: 'suvarga-pink', pos: '50% 55%', cap: ['분홍빛과 붉은빛이 섞인 지층'] }],
    },
    'BAGA GAZRIIN CHULUU': {
        top: [{ n: 'baga-view', pos: '50% 55%' }, { n: 'baga-rocks', pos: '50% 60%', same: 'baga-gazriin' }, { n: 'baga-ridge', pos: '50% 60%' }],
        main: [{ n: 'baga-hill', pos: '50% 60%', title: '해발 약 1,500m, 바가가즈링촐로', text: '드넓은 초원 한가운데\n화강암 바위가 솟아 있는 넓은 지대예요.' }],
        cards: [{ n: 'baga-cairn', pos: '50% 55%', cap: ['바위 곳곳에 쌓인 돌탑'] }, { n: 'baga-arms', pos: '50% 40%', cap: ['바위 위에서 만끽하는 초원'] }],
    },
    'IKH GAZRIIN CHULUU': {
        top: [{ n: 'ikh-peaks', pos: '50% 55%', same: 'ikh-gazriin' }, { n: 'ikh-steppe', pos: '50% 60%' }, { n: 'ikh-field', pos: '50% 70%' }, { n: 'ikh-road', pos: '50% 70%', same: 'steppe-road' }],
        main: [{ n: 'ikh-wide', title: '웅장하고 기이한 숨은 명소, 이흐가즈링촐로', text: '바람과 시간이 깎아 만든 커다란 바위들이\n초원 위에 우뚝 서 있어요.' }],
        cards: [{ n: 'ikh-mountain', pos: '50% 55%', cap: ['초원 위에 우뚝 솟은 바위산'] }, { n: 'ikh-sunlit', pos: '50% 55%', cap: ['햇살에 물든 바위 봉우리'] }, { n: 'ikh-climb', pos: '70% 50%', cap: ['바위 사이를 오르는 탐험'] }, { n: 'ikh-granite', pos: '50% 55%', cap: ['하늘로 솟은 화강암 바위'] }],
    },
    TERELJ: {
        top: [
            { n: 'terelj-ger-horses', pos: '50% 70%', same: 'central/terelj-grazing' }, { n: 'terelj-turtle-camp', pos: '50% 45%', same: 'ger-turtle-rock' }, { n: 'terelj-flock', pos: '50% 70%', same: 'central/flock-river' },
            { n: 'terelj-rocks', pos: '50% 60%', unless: /열트/ }, { n: 'terelj-steppe', pos: '50% 80%', same: 'central/terelj-horses' }, { n: 'terelj-sheep', pos: '50% 65%' },
        ],
        main: [{ n: 'terelj-turtle', same: 'terelj-turtle', needs: TURTLE, title: '테를지의 명물, 거북바위', text: '오랜 세월 풍화로 만들어진 거대한 ‘거북바위’는\n공원을 지키는 수호신으로 전해지는 명소예요.' }, { n: 'terelj-steppe', pos: '50% 80%', same: 'central/terelj-horses', ...TERELJ_PARK }, { n: 'terelj-rocks', pos: '50% 60%', unless: /열트/, ...TERELJ_PARK }],
        cards: [{ n: 'terelj-rocks', pos: '50% 60%', unless: /열트/, cap: ['기암괴석 바위산'] }, { n: 'terelj-steppe', pos: '50% 80%', cap: ['테를지 대초원'], same: 'central/terelj-horses' }, { n: 'terelj-sheep', pos: '50% 65%', cap: ['노을 지는 초원과 양 떼'] }],
    },
    ULAANBAATAR: {
        covers: /시내/,
        top: [{ n: 'ub-government', pos: '50% 72%' }, { n: 'ub-street', pos: '50% 60%' }, { n: 'ub-temple-road', pos: '50% 55%' }],
        main: [{ n: 'ub-view', pos: '50% 55%', title: '몽골의 수도, 울란바토르', text: '몽골의 역사와 현대가\n함께 살아 있는 매력적인 도시예요.' }],
        cards: [{ n: 'ub-park', cap: ['도심 속 공원과 블루스카이 타워'] }],
    },
    'TSETSEE GUN': { top: [{ n: 'trekking/ridge-view', same: 'trekking/ridge-view' }], main: [], cards: [] },
    YAMAAT: { top: [{ n: 'trekking/terelj-peak', pos: '30% 60%', same: 'trekking/terelj-peak' }], main: [], cards: [] },
    YOLT: { top: [{ n: 'trekking/yeltiin-rocks', same: 'trekking/yeltiin-rocks' }], main: [], cards: [] },
};

/** 머무는 곳과 상관없이 그날 일정에 있으면 보여 주는 볼거리·활동 */
const SIGHTS: { test: RegExp; shots: Shot[] }[] = [
    { test: /체체궁/, shots: [{ n: 'trekking/ridge-view', cap: ['체체궁산 트레킹'], same: 'trekking/ridge-view' }] },
    { test: /야마트/, shots: [{ n: 'trekking/terelj-peak', pos: '30% 60%', cap: ['야마트산 트레킹'], same: 'trekking/terelj-peak' }] },
    { test: /열트/, shots: [{ n: 'trekking/yeltiin-rocks', cap: ['열트산 트레킹'], same: 'trekking/yeltiin-rocks' }] },
    { test: /올레\s*1코스/, shots: [{ n: 'trekking/rock-rest', pos: '50% 78%', cap: ['올레 1코스 바위 언덕'], same: 'trekking/rock-rest' }] },
    { test: /올레\s*2코스/, shots: [{ n: 'trekking/forest-climb', pos: '40% 62%', cap: ['올레 2코스 숲길'], same: 'trekking/forest-climb' }] },
    { test: /올레\s*3코스/, shots: [{ n: 'trekking/backpack-forest', pos: '50% 62%', cap: ['올레 3코스 숲길'], same: 'trekking/backpack-forest' }] },
    { test: /기마\s*(?:동상|동산|상)/, shots: [{ n: 'chinggis-statue', pos: '50% 55%', cap: ['높이 40m', '칭기스칸 기마동상'] }] },
    { test: TURTLE, shots: [{ n: 'terelj-turtle', cap: ['테를지의 명물, 거북바위'], same: 'terelj-turtle' }, { n: 'trekking/turtle-side', cap: ['테를지의 명물, 거북바위'], same: 'trekking/turtle-side' }] },
    { test: /아리[야아]?\s*발/, shots: [{ n: 'terelj-temple', pos: '50% 60%', cap: ['108개의 계단을 오르면', '아리야발 사원'] }] },
    { test: /유목민\s*(?:게르|체험|생활)/, shots: [{ n: 'nomad-life', pos: '50% 40%', cap: ['유목민 생활 체험'] }] },
    { test: /온천욕/, shots: [{ n: 'tsenkher-pool', pos: '50% 60%', cap: ['김이 오르는 노천온천'], same: 'tsenkher-pool' }] },
    { test: /시내투어/, shots: [{ n: 'ub-park', cap: ['도심 속 공원과 블루스카이 타워'] }] },
    { test: /광장/, shots: [{ n: 'ub-square', pos: '52% 50%', cap: ['도시의 중심, 수흐바타르 광장'] }] },
    { test: /자이[승슨]/, shots: [{ n: 'ub-zaisan', pos: '50% 75%', cap: ['도시가 한눈에 보이는 언덕', '자이승 전망대'] }] },
];
/** 겨울 상품에서 먼저 쓰는 눈 풍경 — 장소를 아는 사진만 적는다 */
const HOT_SPRING = '산과 숲에 둘러싸인 골짜기에서 솟아나는 천연 온천이에요.\n노천탕에 느긋하게 몸을 담그고\n장거리 이동의 피로를 풀어 보세요.';
const SNOW: Record<string, PlaceShots> = {
    TSENKHER: {
        top: [{ n: 'snow-tub', pos: '50% 70%', same: 'snow-tub' }, { n: 'snow-steam', pos: '50% 62%', same: 'snow-steam' }, { n: 'snow-bath', pos: '50% 50%', same: 'snow-bath' }],
        main: [
            { n: 'snow-hotspring', url: '/api/images/products/3ffe8e42-6251-406c-9af1-856cfae18520_v1_1920x1275_320-640-960-1280.webp', same: 'snow-hotspring', title: '숲으로 둘러싸인 천연 온천, 쳉헤르 온천', text: HOT_SPRING },
            { n: 'snow-pool', url: '/api/images/products/9126abd6-9c31-45d8-9ae1-4c89ad405abb_v1_1200x896_320-640-960.webp', same: 'snow-pool', title: '숲으로 둘러싸인 천연 온천, 쳉헤르 온천', text: HOT_SPRING },
        ],
        cards: [{ n: 'snow-bath', cap: ['눈꽃 숲 앞의 온천'], same: 'snow-bath' }, { n: 'snow-steam', pos: '50% 60%', cap: ['김이 오르는 노천온천'], same: 'snow-steam' }],
    },
    TERELJ: {
        top: [], cards: [],
        main: [{ n: 'snow-turtle', pos: '50% 65%', same: 'snow-turtle', needs: TURTLE, title: '테를지의 명물, 거북바위', text: '오랜 세월 풍화로 만들어진 거대한 ‘거북바위’는\n공원을 지키는 수호신으로 전해지는 명소예요.' }],
    },
};
const TERELJ_RIDE: Shot = { n: 'terelj-riding', cap: ['초원을 말 타고 달려요!'] };

const NIGHTS: (Shot & { at?: string })[] = [
    { n: 'night-khuvsgul', pos: '50% 60%', at: 'KHUVSGUL' }, { n: 'gobi/dune-milkyway', at: 'KHONGORYN ELS', same: 'milkyway-dune' },
    { n: 'night-ger', pos: '50% 70%' }, { n: 'night-camp', pos: '50% 60%', same: 'milkyway-gers' },
];

/** 폭 1400보다 좁은 사진 */
const WIDTHS: Record<string, number> = { 'kharkhorin-stupas': 1100, 'kharkhorin-wall': 1100, 'elsen-view': 1080, 'elsen-ride': 1361, 'elsen-sled': 1080, 'elsen-group': 1361, 'khongor-ger-camel': 1100, 'yolyn-flowers': 1100, 'suvarga-edge': 1100, 'snow-steam': 1080, 'snow-bath': 1080 };
const THEME_WIDTHS: Record<string, number[]> = {
    'trekking/ridge-view': [480, 960, 1260], 'trekking/terelj-peak': [480, 960, 1920], 'trekking/yeltiin-rocks': [480, 960], 'trekking/turtle-side': [480, 960],
    'trekking/rock-rest': [480, 891], 'trekking/forest-climb': [480, 891], 'trekking/backpack-forest': [480, 831], 'gobi/dune-milkyway': [480, 960, 1800],
};
const pathOf = (name: string) => {
    const widths = THEME_WIDTHS[name];
    return widths ? `/img/${name}-${widths[widths.length - 1]}.webp` : `/img/itinerary/${name}.webp`;
};

const srcOf = (shot: Shot) => shot.url ?? pathOf(shot.n);

/** 우리 사진이면 화면 크기에 맞는 파일 목록(srcset), 저장된 사진이면 없음 */
export function itineraryPhotoSet(src: string): string | undefined {
    const own = src.match(/^\/img\/itinerary\/([\w-]+)\.webp$/);
    if (own) return `/img/itinerary/${own[1]}-700.webp 700w, ${src} ${WIDTHS[own[1]] ?? 1400}w`;
    const theme = src.match(/^\/img\/(\w+\/[\w-]+)-\d+\.webp$/);
    return theme ? THEME_WIDTHS[theme[1]]?.map(w => `/img/${theme[1]}-${w}.webp ${w}w`).join(', ') : undefined;
}

/** 관리자에 올릴 때 실제 크기가 주소에 남은 사진 */
const uploadWidth = (src: string) => Number(src.match(/_v1_(\d+)x\d+_/)?.[1] ?? 0);
const isLarge = (src: string) => uploadWidth(src) >= 1200;
/** 사진 없이 이름만 남겨도 되는 항목 — 특식 사진은 상품 소개의 식사 구역에 있다 */
const PLAIN = /자유\s*시간|쇼핑|은하수|허르헉|샤[브부]샤[브부]|출발/;

export interface PhotoCard { image: string; pos?: string; caption: string[]; note?: string; images: string[] }
export interface PhotoScene extends Scene { pos?: string }
export interface DayPhotos { top: { image: string; pos?: string }[]; main: PhotoScene | null; cards: PhotoCard[]; night: PhotoScene | null }

const MAX_CARDS = 7;

/**
 * 모든 일차의 사진을 함께 고른다. shown은 같은 화면의 상품 소개에 이미 나온 사진(이름 또는 주소).
 * 같은 여행지에 여러 날 머물면 그 여행지 사진을 날마다 나눠 쓴다.
 */
export function arrangeDayPhotos(views: DayView[], shown: ReadonlySet<string> = new Set(), spots: RepresentativeSpotSnapshot[] = [], winter = false): DayPhotos[] {
    const used = new Set<string>();
    const every = views.flatMap(view => view.lines.map(line => line.text)).join(' / ');
    const free = (shot: Shot, titles: string) => !used.has(shot.n) && !(shot.same && shown.has(shot.same)) && !(shot.url && (used.has(shot.url) || shown.has(shot.url))) && (!shot.needs || shot.needs.test(titles)) && !shot.unless?.test(every);
    const take = <T extends Shot>(shot: T): T => { used.add(shot.n); if (shot.url) used.add(shot.url); return shot; };
    const freeSaved = (src?: string): src is string => !!src && !used.has(src) && !shown.has(src);
    const takeSaved = (src: string) => { used.add(src); return src; };

    const titles = views.map(view => view.lines.map(line => line.text).join(' / '));
    const scenesOf = (view: DayView) => [view.main, ...view.cards].filter((s): s is Scene => !!s && !!s.title && !isRoutine(s.title) && !/허르헉/.test(s.title));
    // 돌아가는 날(볼거리 없이 떠나온 곳만 적힌 날)은 남은 사진만 쓴다
    const leaving = views.map((view, i) => i > 0 && !view.lines.some(line => !isRoutine(line.text) && !PLAIN.test(line.text)) && views.slice(0, i).some(v => v.placeEn === view.placeEn));
    const same = (i: number) => (v: DayView) => v.placeEn === views[i].placeEn;
    const visits = (i: number) => views.filter((v, j) => j >= i && !leaving[j] && same(i)(v)).length;

    const result: DayPhotos[] = views.map(() => ({ top: [], main: null, cards: [], night: null }));
    const order = [...views.keys()].sort((a, b) => Number(leaving[a]) - Number(leaving[b]) || a - b);
    for (const i of order) {
        const view = views[i], text = titles[i], out = result[i];
        const base = PLACES[view.placeEn], snow = winter ? SNOW[view.placeEn] : undefined;
        // 눈 풍경이 있는 곳에는 여름 풍경을 섞지 않는다(그날 볼거리 사진은 남긴다)
        const lib = base && snow ? { ...base, top: snow.top.length ? snow.top : base.top, main: [...snow.main, ...base.main], cards: [...snow.cards, ...base.cards.filter(shot => shot.needs)] } : base;
        const share = <T,>(list: T[], max: number) => list.slice(0, Math.max(0, Math.min(max, Math.ceil(list.length / Math.max(1, visits(i))))));
        const covered: RegExp[] = [];
        const cover = (shot: Shot) => { if (shot.needs) covered.push(shot.needs); };
        // 돌아가는 날에 쓸 한 장은 남긴다
        const keepOne = !leaving[i] && leaving.some((v, j) => v && same(i)(views[j]));
        const kept = keepOne ? [...(lib?.top ?? []), ...(lib?.cards ?? [])].filter(shot => !shot.needs && free(shot, text)).pop() : undefined;
        const left = (list: Shot[] = []) => list.filter(shot => free(shot, text) && shot.n !== kept?.n);
        const scenery = () => left(lib?.cards.filter(shot => !shot.needs));
        const addTop = (shot: Shot) => { take(shot); cover(shot); out.top.push({ image: srcOf(shot), pos: shot.pos }); };

        // 큰 장면
        const main = leaving[i] ? undefined : lib?.main.find(shot => free(shot, text));
        if (main) { take(main); cover(main); out.main = { title: main.title, description: main.text, image: srcOf(main), images: [srcOf(main)], pos: main.pos }; }

        // 맨 위 사진
        view.photos.filter(src => isLarge(src) && freeSaved(src)).slice(0, 3).forEach(src => out.top.push({ image: takeSaved(src) }));
        if (lib) share(left(lib.top), 3 - out.top.length).forEach(addTop);
        // 석 장이 안 되면 풍경 사진에서 채운다(카드 두 장은 남기고)
        if (out.top.length < 3) scenery().slice(leaving[i] ? 0 : 2).slice(0, 3 - out.top.length).forEach(addTop);
        if (out.top.length === 0 && kept) addTop(kept);

        // 사진 카드: 그날의 볼거리·활동 → 저장된 활동 사진 → 여행지 풍경
        const card = (shot: Shot) => { take(shot); cover(shot); out.cards.push({ image: srcOf(shot), pos: shot.pos, caption: shot.cap ?? [view.place], images: [srcOf(shot)] }); };
        for (const sight of SIGHTS) {
            if (!sight.test.test(text)) continue;
            // 겨울에는 눈 덮인 온천 사진이 큰 장면에 있어 여름 온천 사진을 더하지 않는다
            if (snow && main?.n.startsWith('snow') && sight.shots[0].n === 'tsenkher-pool') { covered.push(sight.test); continue; }
            const inMain = !!main?.needs && main.needs.source === sight.test.source;
            const shot = inMain ? undefined : sight.shots.find(s => free(s, text));
            if (shot) card(shot);
            if (shot || inMain || sight.shots.some(s => used.has(s.n))) covered.push(sight.test);
        }
        if (RIDE.test(text) && (view.placeEn === 'TERELJ' || /테를지\s*강/.test(text))) {
            if (free(TERELJ_RIDE, text)) card(TERELJ_RIDE);
            covered.push(RIDE);
        }
        if (lib) share(lib.cards.filter(shot => shot.needs && free(shot, text)), 3).forEach(card);
        for (const scene of scenesOf(view)) {
            const known = out.top.length + Number(!!out.main) > 0 && lib && (scene.title.includes(view.place) || lib.covers?.test(scene.title));
            const large = scene.images.find(src => isLarge(src) && freeSaved(src));
            if (!large && (known || SIGHTS.some(sight => sight.test.test(scene.title) && sight.shots.some(s => used.has(s.n))) || covered.some(test => test.test(scene.title)))) continue;
            const src = large ?? [scene.image, ...scene.images].find(freeSaved);
            if (src) out.cards.push({ image: takeSaved(src), caption: [scene.title], note: scene.description, images: scene.images });
        }
        for (const extra of view.cards) if (!extra.title && isLarge(extra.image) && freeSaved(extra.image)) out.cards.push({ image: takeSaved(extra.image), caption: [view.place], images: extra.images });
        if (!leaving[i]) share(scenery(), 4 - out.cards.length).forEach(card);
        out.cards = out.cards.slice(0, MAX_CARDS);

        // 우리 사진이 없는 여행지는 저장된 사진으로
        if (out.top.length === 0) {
            // 돌아가는 날에는 흐린 사진을 되풀이하지 않는다
            const saved = [...view.photos, ...spots.filter(s => s.name && view.place.includes(s.name)).map(s => s.img)].filter((src): src is string => freeSaved(src) && (!leaving[i] || uploadWidth(src) >= 1000));
            saved.slice(0, lib || /AIRPORT/.test(view.placeEn) ? 1 : 3).forEach(src => out.top.push({ image: takeSaved(src) }));
        }

        // 밤하늘
        if (view.night) {
            const saved = view.night.images.find(src => isLarge(src) && freeSaved(src));
            const shot = saved ? undefined : NIGHTS.find(s => (!s.at || s.at === view.placeEn) && free(s, text));
            if (saved) out.night = { ...view.night, image: takeSaved(saved) };
            else if (shot) { take(shot); out.night = { ...view.night, image: srcOf(shot), images: [srcOf(shot)], pos: shot.pos }; }
        }
    }
    return result;
}

/** 카드 줄 나누기 — 빈칸 없이 1(넓게) · 2 · 2+1 · 2+2 · 2+3 · 2+3+1 · 2+3+2 */
export function cardRows(count: number): number[] {
    const rows: number[] = [];
    for (let left = count; left > 0;) {
        const size = rows.length === 1 && left >= 3 ? 3 : Math.min(2, left);
        rows.push(size);
        left -= size;
    }
    return rows;
}
