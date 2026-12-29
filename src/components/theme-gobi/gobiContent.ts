/**
 * 고비사막 테마 소개(/category/gobi)의 문구·사진(Claude Design ‘테마 소개 화이트 버전’ 고비사막 PC·모바일). 화면은 theme-shared/LandTheme이 그린다.
 * 투어 상품은 여기에 적지 않는다 — 판매 중인 상품에서 읽는다(theme-shared/themeProducts.ts).
 */
import { photoSource, type Experience, type LandThemeContent, type PhotoStory, type Place, type Reason, type ThemePhoto } from '../theme-shared/themeContent';
import { LETTERS, PLACE_CLIPS } from './gobiShapes';

const HERO = {
    title: '끝없는 모래바다 고비사막',
    subtitle: '붉은 절벽과 모래언덕, 별이 쏟아지는 몽골 남쪽',
    slides: [
        { photo: 'dune-wind', alt: '바람이 빚은 고비사막의 모래언덕', mpos: '38% center' },
        { photo: 'bayanzag-caravan', alt: '바양작의 붉은 절벽 너머를 지나는 낙타 행렬', pos: '60% center', mpos: '52% center' },
        { photo: 'sunset-pair', alt: '고비사막의 노을을 바라보는 두 여행자', pos: '40% center', mpos: '38% center' },
        { photo: 'dune-milkyway', alt: '모래언덕 위로 떠오른 은하수', pos: '58% center', mpos: '56% center' },
    ] as ThemePhoto[],
    lines: ['끝없는 모래바다', '고비사막'],
    letters: LETTERS,
    herd: 'camels',
} satisfies LandThemeContent['hero'];

const REASONS: Reason[] = [
    { short: '낙타', lines: ['두 봉우리 사이에 앉아', '건너는 고비'], note: '느린 걸음으로 모래언덕을 따라가요', photo: 'white-camel', alt: '고비사막을 걷는 쌍봉낙타', pos: '35% 88%' },
    { short: '잠자리', lines: ['사막 한가운데서도', '편히 쉬는 게르'], note: '게르 등급은 상품마다 달라요', photo: 'ger-interior', alt: '게르 내부' },
    { short: '우리끼리', lines: ['먼 사막길도', '우리 일행끼리'], note: '인원에 맞춰 전용 차량을 준비해요', photo: 'yolyn-van', alt: '욜린암 협곡을 지나는 차량', pos: '32% 75%' },
    { short: '별밤', lines: ['불빛 하나 없는 사막', '머리 위로 쏟아지는 별'], note: '10년차가 고른 자리에서 은하수 헌팅', photo: 'ger-stargazer', alt: '게르 앞에서 바라보는 은하수' },
];

const PLACES: Place[] = [
    { name: '홍고린엘스', lines: ['길이 약 100km, 높이 최대 300m의 모래언덕이에요.'], detail: '바람이 불면 모래가 노래하는 소리를 내기도 해요. 해 질 무렵 능선이 가장 아름다워요.',
        photo: 'khongor-dunes', alt: '끝없이 이어지는 홍고린엘스 모래언덕', pos: '40% center', box: [5.61, 22.58, 23.04, 29.29], pin: [43, 107], dot: [17.07, 48.91] },
    { name: '바양작', lines: ['해 질 무렵 붉게 타오르는 절벽이에요.'], detail: '‘불타는 절벽’이라 불려요. 세계 최초로 공룡알 화석이 발견된 곳으로도 유명해요.',
        photo: 'bayanzag-cliff', alt: '파란 하늘 아래 바양작의 붉은 절벽', pos: '60% center', box: [31.31, 26.39, 17.53, 23.53], pin: [124, 79], dot: [40, 47.46] },
    { name: '욜린암', lines: ['여름에도 얼음이 남아 있는 협곡이에요.'], detail: '높은 절벽 사이로 시원한 냇물이 흘러요. 사막 여행 중에 만나는 뜻밖의 풍경이에요.',
        photo: 'yolyn-ice', alt: '얼음이 남은 욜린암 협곡', pos: '50% 60%', box: [22.78, 42.67, 16.63, 22.89], pin: [25, 115], dot: [30.98, 63.41] },
    { name: '차강소브라가', lines: ['먼 옛날 바다였던 땅이 솟아 생긴 절벽이에요.'], detail: '붉은색, 주황색, 흰색 지층이 겹겹이 드러나요. 멀리서 보면 오래된 성벽 같아요.',
        photo: 'suvarga-strata', alt: '겹겹이 색이 다른 차강소브라가의 지층', pos: '80% center', box: [43.72, 49.79, 19.53, 25.33], pin: [53, 117], dot: [53.41, 72.46] },
    { name: '바그가즈린촐로', lines: ['초원 한가운데 솟은 화강암 바위예요.'], detail: '오랜 세월 바람이 깎은 바위 사이를 걸어요. 동굴과 약수터도 있어요.',
        photo: 'baga-rocks', alt: '바위 위에서 초원을 내려다보는 여행자들', pos: '55% center', box: [64.42, 25.92, 16.76, 22.80], pin: [33, -15], dot: [72.68, 46.38] },
    { name: '이흐가즈린촐로', lines: ['뾰족한 바위산이 줄지어 선 곳이에요.'], detail: '바위에 올라서면 고비로 이어지는 넓은 초원이 한눈에 들어와요.',
        photo: 'ikh-peaks', alt: '초원에 우뚝 솟은 이흐가즈린촐로의 바위산', pos: '40% center', box: [69.35, 44.92, 16.88, 23.40], pin: [63, 116], dot: [77.8, 65.94] },
];

const EXPERIENCES: Experience[] = [
    { name: '샌드보드·모래썰매', lines: ['언덕 끝까지 올라가', '단숨에 미끄러져요'], photo: 'sand-sled', alt: '썰매를 들고 모래언덕을 오르는 여행자', pos: '50% 62%', varies: true },
    { name: '낙타 트레킹', lines: ['쌍봉낙타를 타고', '모래언덕을 따라가요'], photo: 'camel-sunset', alt: '노을 속을 걷는 낙타와 여행자들', pos: '50% 85%', varies: true },
    { name: '모래언덕 오르기', lines: ['능선에 올라서면', '사막이 한눈에 보여요'], photo: 'dune-climb', alt: '모래언덕 능선을 오르는 사람들', pos: '85% center', varies: true },
    { name: '불타는 절벽 산책', lines: ['붉은 바양작을', '천천히 걸어요'], photo: 'sunset-walkers', alt: '노을 속을 걷는 여행자들', pos: '60% center', varies: true },
    { name: '욜린암 계곡 산책', lines: ['사막 속에 숨은', '초록 계곡을 걸어요'], photo: 'yolyn-walk', alt: '욜린암 계곡을 걷는 여행자들', pos: '15% 90%', varies: true },
    { name: '사막의 은하수', lines: ['게르 앞에 앉아', '별을 올려다봐요'], photo: 'ger-milkyway', alt: '은하수 아래 게르' },
];

const DAY_STORY: PhotoStory = {
    eyebrow: '모래와 바위가 만든 풍경',
    heading: ['몽골리아 은하수와 함께', '골드빛 고비사막', '모험을 즐겨보세요'],
    text: ['아침에는 황금빛 모래, 저녁에는 붉은 절벽.', '하루에도 몇 번씩 색이 바뀌는 땅이에요.'],
    wideFirst: true,
    columns: [
        [
            { photo: 'khongor-dunes', alt: '황금빛으로 물든 홍고린엘스', pos: '30% center', h: [430, 228] },
            { photo: 'bayanzag-wide', alt: '끝없이 이어지는 바양작의 붉은 절벽', h: [300, 159] },
            { photo: 'suvarga-pink', alt: '분홍빛과 붉은빛이 섞인 지층', pos: '30% center', h: [340, 180] },
            { photo: 'dune-ger', alt: '모래언덕 아래 게르와 낙타', pos: '35% 78%', h: [300, 159] },
        ],
        [
            { photo: 'suvarga-sky', alt: '파란 하늘 아래 차강소브라가', pos: '60% center', h: [228, 121] },
            { photo: 'suvarga-edge', alt: '절벽 끝에서 두 팔을 든 여행자', pos: 'center 30%', h: [445, 236] },
            { photo: 'dune-purgon', alt: '하얗게 빛나는 모래언덕', pos: 'center 80%', h: [228, 121] },
            { photo: 'dune-poncho', alt: '모래언덕에서 노는 여행자들', pos: '55% 60%', h: [247, 131] },
            { photo: 'ikh-ridge', alt: '이흐가즈린촐로의 바위산', pos: '70% center', h: [208, 109] },
        ],
    ],
};

const NIGHT_STORY: PhotoStory = {
    eyebrow: '해가 지면 시작되는 이야기',
    heading: ['사막의 밤은', '별빛으로 환해요'],
    text: ['붉은 노을이 내려앉고 나면', '모래언덕 위로 은하수가 떠올라요.'],
    wideFirst: false,
    columns: [
        [
            { photo: 'sunset-pair', alt: '노을 앞에 선 두 여행자', pos: '40% center', h: [260, 138] },
            { photo: 'ger-milkyway', alt: '은하수 아래 게르', h: [400, 212] },
            { photo: 'camel-sunset', alt: '노을 속 낙타 트레킹', pos: '50% 80%', h: [300, 159] },
        ],
        [
            { photo: 'dune-milkyway', alt: '모래언덕 위 은하수', pos: '56% center', h: [568, 302] },
            { photo: 'ger-stargazer', alt: '게르 앞에서 바라보는 은하수', h: [406, 215] },
        ],
    ],
};

export const GOBI: LandThemeContent = {
    key: 'gobi',
    photos: photoSource('gobi'),
    hero: HERO,
    reasons: { title: '와 가는 고비', subtitle: '고비사막 프라이빗 투어 핵심 포인트', items: REASONS },
    places: { en: 'Gobi Desert', title: '고비사막 대표 여행지', mapAlt: '고비사막의 대표 여행지 6곳을 그린 입체 지도', items: PLACES, clips: PLACE_CLIPS },
    exps: { eyebrow: '모래 위에서, 별 아래에서', title: '고비에서 만나는 체험', label: '고비사막 체험', items: EXPERIENCES },
    tours: { title: '고비사막 투어 상품', arrange: (tours) => tours.map((t) => ({ ...t, tag: t.category })) },
    day: DAY_STORY,
    evening: NIGHT_STORY,
};
