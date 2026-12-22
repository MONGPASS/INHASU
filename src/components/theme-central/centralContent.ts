/**
 * 중앙몽골 테마 소개(/category/central)의 문구·사진(Claude Design ‘테마 소개 화이트 버전’ 중앙몽골 PC·모바일). 화면은 theme-shared/LandTheme이 그린다.
 * 투어의 이름·금액·경로는 판매 중인 상품에서 읽는다(theme-shared/themeProducts.ts).
 */
import { photoSource, type Experience, type LandThemeContent, type PhotoStory, type Place, type Reason, type ThemePhoto } from '../theme-shared/themeContent';
import { winterTag } from '../theme-shared/themeProducts';
import { LETTERS, PLACE_CLIPS } from './centralShapes';

const HERO = {
    title: '바람 부는 초원 중앙몽골',
    subtitle: '온천과 폭포, 옛 수도를 지나는 초원 여행',
    slides: [
        { photo: 'terelj-horses', alt: '하얀 게르와 말들이 있는 테를지 초원', pos: '50% 100%', mpos: '62% center' },
        { photo: 'flock-river', alt: '강을 건너는 양 떼와 유목민의 게르', pos: '60% center', mpos: '66% center' },
        { photo: 'orkhon-dusk', alt: '노을이 물든 오르홍 폭포', pos: '44% center', mpos: '46% center' },
        { photo: 'erdene-stupas', alt: '초원 위에 늘어선 에르덴조 사원의 하얀 불탑', pos: '40% 88%', mpos: '42% center' },
    ] as ThemePhoto[],
    lines: ['바람 부는 초원', '중앙몽골'],
    letters: LETTERS,
    herd: 'horses',
} satisfies LandThemeContent['hero'];

const REASONS: Reason[] = [
    { short: '온천', lines: ['숲속 노천탕에서', '쉬어 가는 하루'], note: '약 87℃ 원천이 솟는 쳉헤르 온천', photo: 'hotspring-forest', alt: '숲과 초원 사이에 있는 쳉헤르 노천온천', pos: '62% 55%' },
    { short: '잠자리', lines: ['씻고 자기 편한', '초원의 게르'], note: '풀패키지 고급 게르, 실속 패키지 일반 게르', photo: 'ger-deck', alt: '나무 데크가 있는 고급 게르', pos: '62% center' },
    { short: '우리끼리', lines: ['먼 초원길도', '우리 일행끼리'], note: '인원에 맞춰 전용 차량을 준비해요', photo: 'private-van', alt: '일행끼리 타는 전용 차량', pos: 'center 54%' },
    { short: '별밤', lines: ['게르 문을 열면', '머리 위로 쏟아지는 별'], note: '10년차가 고른 자리에서 은하수 헌팅', photo: 'star-trails', alt: '게르 위로 펼쳐진 별의 궤적', pos: 'center 60%' },
];

const PLACES: Place[] = [
    { name: '쳉헤르 온천', lines: ['숲으로 둘러싸인 골짜기에 솟는 천연 온천이에요.'], detail: '약 87℃의 원천이 솟아나요. 노천탕에 몸을 담그고 긴 이동의 피로를 풀어 보세요.',
        photo: 'hotspring-steam', alt: '김이 오르는 쳉헤르 노천온천', pos: '40% 60%', box: [6.33, 23.36, 21.6, 27.74], pin: [50, 96], dot: [17.07, 48.19] },
    { name: '하르허링', lines: ['13세기 몽골 제국의 수도였던 도시예요.'], detail: '1586년에 세운 에르덴조 사원이 있어요. 108개의 하얀 불탑이 사원을 둘러싸고 있어요.',
        photo: 'erdene-gate', alt: '에르덴조 사원 정문과 붉은 담장', pos: '50% 60%', box: [32.29, 25.74, 19.07, 25.01], pin: [50, 96], dot: [41.71, 48.19] },
    { name: '오르홍 폭포', lines: ['초원 한가운데서 약 20m 아래로 떨어지는 폭포예요.'], detail: '화산 활동이 만든 계곡이에요. 폭포 아래로 내려가 보고, 계곡에서 말도 타요.',
        photo: 'orkhon-rainbow', alt: '무지개가 걸린 오르홍 폭포', pos: '60% center', box: [21.58, 42.17, 17.53, 23.53], pin: [50, 96], dot: [30.24, 63.41] },
    { name: '엘승타사르하이', lines: ['초원과 사막이 맞닿은 미니사막이에요.'], detail: '약 80km 길이의 모래언덕이에요. 고비까지 가지 않아도 낙타와 모래썰매를 즐겨요.',
        photo: 'minigobi-camels', alt: '모래언덕 앞을 걷는 낙타 행렬', pos: '45% center', box: [43.74, 48.43, 20.29, 26.07], pin: [50, 96], dot: [53.9, 71.74] },
    { name: '어기호수', lines: ['초록 초원과 파란 호수가 맞닿은 곳이에요.', '상품에 따라 달라요.'], detail: '백조와 두루미 같은 철새가 찾아와요. 호숫가 산책과 카약은 상품에 따라 달라요.',
        photo: 'ugii-cattle', alt: '소들이 풀을 뜯는 어기호수 호숫가', pos: '78% 70%', box: [38.25, 4.85, 19.22, 24.93], pin: [50, 96], dot: [47.8, 27.17] },
    { name: '테를지', lines: ['바위산과 초원, 강이 어우러진 국립공원이에요.'], detail: '울란바토르에서 차로 약 1시간 30분이에요. 거북바위와 아리야발 사원을 함께 둘러봐요.',
        photo: 'turtle-rock', alt: '거북바위와 초원의 게르', pos: '0% 40%', box: [66.8, 33.07, 21.7, 27.64], pin: [50, 96], dot: [77.56, 57.97] },
];

const EXPERIENCES: Experience[] = [
    { name: '초원 승마', lines: ['말 등에 올라', '초원을 걸어요'], photo: 'steppe-riders', alt: '초원 길을 따라 말을 타는 여행자들', pos: '60% 70%' },
    { name: '노천온천', lines: ['숲 바람을 맞으며', '따뜻한 물에 쉬어요'], photo: 'hotspring-steam', alt: '김이 오르는 쳉헤르 노천온천', pos: '30% 65%' },
    { name: '폭포 산책', lines: ['물줄기 가까이', '계곡으로 내려가요'], photo: 'orkhon-rainbow', alt: '무지개가 걸린 오르홍 폭포', pos: '62% 60%' },
    { name: '전통의상 델', lines: ['델을 입고', '옛 수도를 걸어요'], photo: 'deel-walkers', alt: '전통의상 델을 입고 사원을 걷는 여행자들', pos: 'center 45%', varies: true },
    { name: '낙타 타기', lines: ['미니사막에서', '쌍봉낙타를 타요'], photo: 'minigobi-camels', alt: '모래언덕 앞을 걷는 낙타 행렬', pos: '50% 80%' },
    { name: '유목민 생활', lines: ['게르에 들러', '유목민의 하루를 만나요'], photo: 'nomad-goat', alt: '게르 앞에서 새끼 염소를 돌보는 유목민', pos: 'center 55%' },
];

const DAY_STORY: PhotoStory = {
    eyebrow: '말과 양이 먼저 반기는 땅',
    heading: ['달리는 길마다', '초원이 이어져요'],
    text: ['차창 밖으로 양 떼가 지나가고,', '언덕을 넘으면 강과 사원, 바위산이 나타나요.'],
    wideFirst: true,
    columns: [
        [
            { photo: 'terelj-grazing', alt: '게르 앞에서 풀을 뜯는 테를지의 말들', pos: '70% 80%', h: [400, 212] },
            { photo: 'takhi-herd', alt: '초원을 걷는 야생말 타히 무리', pos: '45% 45%', h: [270, 143] },
            { photo: 'erdene-hall', alt: '푸른 기와를 얹은 에르덴조 사원의 법당', h: [390, 207] },
        ],
        [
            { photo: 'orkhon-gorge', alt: '숲이 우거진 오르홍 협곡', pos: '40% center', h: [234, 124] },
            { photo: 'baby-yak', alt: '오르홍 계곡의 아기 야크', pos: '40% center', h: [254, 134] },
            { photo: 'minigobi-dunes', alt: '하얗게 빛나는 미니사막의 모래언덕', pos: 'center 70%', h: [305, 161] },
            { photo: 'forest-horses', alt: '숲 가장자리에서 쉬는 말들', pos: '52% center', h: [253, 135] },
        ],
    ],
};

const NIGHT_STORY: PhotoStory = {
    eyebrow: '해가 긴 초원의 저녁',
    heading: ['노을이 지고 나면', '별이 뜨는 초원'],
    text: ['하루 여행을 마치고 게르 앞에 앉으면', '붉은 하늘이 천천히 별밤으로 바뀌어요.'],
    wideFirst: false,
    columns: [
        [
            { photo: 'steppe-sunset', alt: '붉게 물든 초원의 노을', pos: '40% center', h: [250, 132] },
            { photo: 'camel-dusk', alt: '노을 진 모래언덕을 걷는 낙타', pos: '72% center', h: [260, 138] },
            { photo: 'gobi/ger-milkyway', alt: '은하수 아래 게르', h: [340, 180] },
        ],
        [
            { photo: 'herder-dusk', alt: '해 질 무렵 양 떼를 모는 유목민', pos: '40% 60%', h: [437, 232] },
            { photo: 'gobi/ger-stargazer', alt: '게르 앞에서 바라보는 은하수', h: [427, 226] },
        ],
    ],
};

export const CENTRAL: LandThemeContent = {
    key: 'central',
    photos: photoSource('central'),
    hero: HERO,
    reasons: { title: '와 가는 중앙몽골', subtitle: '중앙몽골 프라이빗 투어 핵심 포인트', items: REASONS },
    places: { en: 'Central Mongolia', title: '중앙몽골 대표 여행지', mapAlt: '중앙몽골의 대표 여행지 6곳을 그린 입체 지도', items: PLACES, clips: PLACE_CLIPS },
    exps: { eyebrow: '달리고, 쉬고, 입어 보고', title: '초원에서 만나는 체험', label: '중앙몽골 체험', items: EXPERIENCES },
    tours: { title: '중앙몽골 투어 상품', arrange: (tours) => tours.map((t) => ({ ...t, tag: winterTag(t) })) },
    day: DAY_STORY,
    evening: NIGHT_STORY,
};
