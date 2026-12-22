/**
 * 트레킹 테마 소개(/category/trekking)의 문구·사진(Claude Design ‘테마 소개 화이트 버전’ 트레킹 PC·모바일). 화면은 theme-shared/LandTheme이 그린다.
 * 투어의 이름·금액·경로는 판매 중인 상품에서 읽는다(theme-shared/themeProducts.ts).
 */
import { photoSource, type Experience, type LandThemeContent, type PhotoStory, type Place, type Reason, type ThemePhoto } from '../theme-shared/themeContent';
import type { ThemeTour } from '../theme-shared/themeProducts';
import { LETTERS, PLACE_CLIPS } from './trekkingShapes';

/** 상품마다 걷는 횟수와 시간(오너가 보낸 디자인 값). 여기 없는 상품은 숙소를 대신 보여 준다. */
const WALKS: Record<string, string> = {
    'prod-1797260074342': '트레킹 2회 · 6~9시간',
    'prod-1797260587579': '트레킹 4회 · 17시간',
    'prod-1797259371284': '트레킹 4회 · 17~22시간',
    'prod-1797260316881': '트레킹 3회 · 14시간',
};
const isGolf = (t: ThemeTour) => /골프/.test(t.shortName);
/** 이 분류에는 골프 상품도 함께 들어 있다 — 트레킹을 먼저 보여 준다. */
const arrange = (tours: ThemeTour[]) => [...tours].sort((a, b) => Number(isGolf(a)) - Number(isGolf(b)))
    .map((t) => ({ ...t, tag: isGolf(t) ? '골프' : '트레킹', stay: WALKS[t.id] || t.stay }));

const HERO = {
    title: '초원 위를 걷는 트레킹 여행',
    subtitle: '명산 정상부터 몽골 올레길까지',
    slides: [
        { photo: 'lake-walker', alt: '산맥을 바라보며 호숫가를 걷는 여행자', pos: '50% 100%', mpos: '52% 100%' },
        { photo: 'ridge-view', alt: '능선에 서서 산과 숲을 바라보는 여행자', pos: '46% center', mpos: '40% center' },
        { photo: 'khuvsgul/ridge-trek', alt: '호수가 내려다보이는 능선을 걷는 여행자들', pos: '22% 100%', mpos: '30% center' },
        { photo: 'terelj-peak', alt: '파란 하늘 아래 솟은 테를지의 바위산', pos: '30% 100%', mpos: '30% center' },
    ] as ThemePhoto[],
    lines: ['초원 위를 걷는', '트레킹 여행'],
    letters: LETTERS,
    herd: 'walkers',
} satisfies LandThemeContent['hero'];

const REASONS: Reason[] = [
    { short: '명산', lines: ['정상에 서면', '대초원이 한눈에'], note: '해발 2,256m 체체궁산까지 걸어 올라요', photo: 'ridge-view', alt: '체체궁산 능선에 선 여행자', pos: '40% 60%' },
    { short: '잠자리', lines: ['산에서 내려와', '씻고 쉬는 고급 게르'], note: '게르 안 샤워실은 상품에 따라 달라요', photo: 'ger-bath', alt: '나무 데크가 있는 고급 게르', pos: '62% 60%' },
    { short: '우리끼리', lines: ['우리 일행끼리', '우리 속도로'], note: '가이드가 처음부터 끝까지 함께 걸어요', photo: 'forest-climb', alt: '숲길을 함께 오르는 일행', pos: '38% 66%' },
    { short: '별밤', lines: ['불빛 없는 산에서', '만나는 은하수'], note: '10년차가 고른 자리에서 은하수 헌팅', photo: 'gobi/ger-stargazer', alt: '게르 앞에서 바라보는 은하수' },
];

const PLACES: Place[] = [
    { name: '체체궁산', lines: ['복드칸 국립공원의 최고봉, 해발 2,256m예요.'], detail: '약 17km를 7시간 안팎으로 걸어요. 숲길을 지나 정상에 서면 울란바토르와 대초원이 한눈에 들어와요.',
        photo: 'ridge-view', alt: '체체궁산 능선에서 산 아래를 바라보는 여행자', pos: '44% 60%', box: [6.33, 23.36, 21.6, 27.74], pin: [50, 96], dot: [17.07, 48.19] },
    { name: '야마트산', lines: ['야생화가 가득한 테를지의 명산이에요.'], detail: '‘산양이 많은 산’이라는 뜻이에요. 기암 사이로 이어지는 약 8.5km 길을 4시간 안팎으로 걸어요.',
        photo: 'terelj-peak', alt: '파란 하늘 아래 솟은 야마트산의 바위 봉우리', pos: '30% 60%', box: [43.74, 48.43, 20.29, 26.07], pin: [50, 96], dot: [53.9, 71.74] },
    { name: '열트산', lines: ['기암괴석 사이를 걷는 가벼운 코스예요.'], detail: '약 8km, 3시간 안팎이에요. 세 산 가운데 가장 짧아 처음 걷는 분께도 좋아요.',
        photo: 'yeltiin-rocks', alt: '초원 끝에 늘어선 열트산의 바위 능선', pos: '56% 70%', box: [21.58, 42.17, 17.53, 23.53], pin: [50, 96], dot: [30.24, 63.41] },
    { name: '몽골 올레 1코스', lines: ['어워와 숲, 초원을 이어 걸어요.'], detail: '복드칸산 자연보호구역을 지나는 약 14km 길이에요. 5~7시간쯤 걸려요.',
        photo: 'rock-rest', alt: '올레 1코스 바위 언덕에서 쉬어 가는 여행자들', pos: '50% 78%', box: [32.29, 25.74, 19.07, 25.01], pin: [50, 96], dot: [41.71, 48.19] },
    { name: '몽골 올레 2코스', lines: ['톨강과 초원을 따라 한 바퀴 돌아요.'], detail: '약 11km, 3~5시간 코스예요. 소원바위와 톨강 다리, 검은 깃발 어워를 지나요.',
        photo: 'forest-climb', alt: '올레 2코스 숲길을 오르는 여행자들', pos: '40% 62%', box: [37.64, 4.31, 20.45, 26.01], pin: [50, 96], dot: [47.8, 27.9] },
    { name: '몽골 올레 3코스', lines: ['테를지 숲과 계곡으로 들어가요.'], detail: '세 올레길 가운데 가장 길어요. 테를지강을 건너 거북을 닮은 바위와 우구무린 계곡까지 6~7시간 걸어요.',
        photo: 'backpack-forest', alt: '배낭을 메고 올레 3코스 숲을 걷는 여행자', pos: '50% 62%', box: [66.8, 33.07, 21.7, 27.64], pin: [50, 96], dot: [77.56, 57.97] },
];

const EXPERIENCES: Experience[] = [
    { name: '숲길 걷기', lines: ['자작나무 숲을 지나', '천천히 올라요'], photo: 'backpack-forest', alt: '배낭을 메고 숲을 걷는 여행자', pos: '50% 66%' },
    { name: '정상 도시락', lines: ['탁 트인 곳에 앉아', '도시락을 먹어요'], photo: 'rock-rest', alt: '바위에 앉아 쉬는 여행자들', pos: '50% 82%', varies: true },
    { name: '야생화 구경', lines: ['길가에 핀', '들꽃을 만나요'], photo: 'khuvsgul/khoridol-flowers', alt: '산 아래 가득 핀 분홍 야생화', pos: '30% 90%' },
    { name: '아리야발 사원', lines: ['산속 사원까지', '계단을 올라요'], photo: 'ariyabal-temple', alt: '산 아래 계단 끝에 있는 아리야발 사원', pos: '50% 62%' },
    { name: '강변 승마', lines: ['테를지 강을 따라', '한 시간쯤 말을 타요'], photo: 'horse/steppe-ride', alt: '초원 길을 걷는 승마 여행자들', pos: '78% 62%' },
    { name: '허르헉 저녁', lines: ['캠프로 돌아와', '따뜻하게 먹어요'], photo: 'khorkhog', alt: '돌과 함께 쪄 낸 허르헉', pos: '44% 60%' },
];

const DAY_STORY: PhotoStory = {
    eyebrow: '바위와 숲, 초원',
    heading: ['오르는 길마다', '풍경이 달라져요'],
    text: ['바위산을 지나면 숲이 나오고,', '능선에 서면 초원이 끝없이 이어져요.'],
    wideFirst: true,
    columns: [
        [
            { photo: 'rock-range', alt: '초원 너머 늘어선 테를지의 바위산', pos: '40% 60%', h: [330, 175] },
            { photo: 'khuvsgul/ridge-trek', alt: '능선 위를 나란히 걷는 여행자들', pos: '26% 90%', h: [300, 159] },
            { photo: 'log-cabins', alt: '산맥 아래 펼쳐진 초원과 통나무집', pos: '54% 80%', h: [290, 154] },
        ],
        [
            { photo: 'rock-walker', alt: '바위산 앞 초원을 걷는 여행자', pos: '50% 72%', h: [286, 151] },
            { photo: 'turtle-side', alt: '거북을 닮은 테를지의 거북바위', pos: '70% 55%', h: [197, 104] },
            { photo: 'pine-gravel', alt: '침엽수 숲을 지나는 자갈 골짜기', pos: '30% 60%', h: [207, 110] },
            { photo: 'central/terelj-horses', alt: '바위산 아래 게르가 있는 초원', pos: '50% 86%', h: [216, 115] },
        ],
    ],
};

const NIGHT_STORY: PhotoStory = {
    eyebrow: '산에서 내려온 뒤',
    heading: ['걸은 만큼', '밤이 달콤해요'],
    text: ['따뜻한 물로 씻고 저녁을 먹은 뒤,', '고개를 들면 은하수가 보여요.'],
    wideFirst: false,
    columns: [
        [
            { photo: 'ger-bath', alt: '나무 데크가 있는 고급 게르', pos: '62% 62%', h: [240, 127] },
            { photo: 'gobi/ger-milkyway', alt: '은하수 아래 게르', h: [360, 191] },
            { photo: 'khorkhog', alt: '돌과 함께 쪄 낸 허르헉', pos: '44% 60%', h: [230, 122] },
        ],
        [
            { photo: 'central/ger-deck', alt: '산책로를 따라 놓인 고급 게르', pos: '62% 60%', h: [427, 227] },
            { photo: 'forest-milkyway', alt: '숲 위로 떠오른 은하수', h: [417, 221] },
        ],
    ],
};

export const TREKKING: LandThemeContent = {
    key: 'trekking',
    photos: photoSource('trekking'),
    hero: HERO,
    reasons: { title: '와 걷는 몽골', subtitle: '몽골 트레킹 여행 핵심 포인트', items: REASONS },
    places: { en: 'Trekking', title: '몽골 대표 트레킹 코스', mapAlt: '몽골 트레킹 코스 6곳을 그린 입체 지도', items: PLACES, clips: PLACE_CLIPS },
    exps: { eyebrow: '아침 숲길에서 저녁 식탁까지', title: '트레킹으로 보내는 하루', label: '트레킹 여행의 하루', items: EXPERIENCES },
    tours: { title: '트레킹 투어 상품', arrange },
    day: DAY_STORY,
    evening: NIGHT_STORY,
};
