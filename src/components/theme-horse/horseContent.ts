/**
 * 승마 테마 소개(/category/horse-riding-tour)의 문구·사진(Claude Design ‘테마 소개 화이트 버전’ 승마 PC·모바일). 화면은 theme-shared/LandTheme이 그린다.
 * 투어의 이름·금액·경로는 판매 중인 상품에서 읽는다(theme-shared/themeProducts.ts).
 */
import { photoSource, type Experience, type LandThemeContent, type PhotoStory, type Place, type Reason, type ThemePhoto } from '../theme-shared/themeContent';
import { winterTag } from '../theme-shared/themeProducts';
import { HORSE_TOURS } from '../../constants/themePages';
import { LETTERS, PLACE_CLIPS } from './horseShapes';

const HERO = {
    title: '초원을 달리는 승마 여행',
    subtitle: '말 등에 올라 만나는 진짜 몽골',
    slides: [
        { photo: 'forest-meadow', alt: '숲 앞 초원에서 풀을 뜯는 말들', pos: '36% center', mpos: '38% center' },
        { photo: 'lakeside-ride', alt: '홉스골 호숫가 길을 따라 말을 타는 여행자들', pos: '40% 100%', mpos: '30% center' },
        { photo: 'yolyn-horses', alt: '욜린암 협곡 아래에 모인 말들', pos: '60% 100%', mpos: '66% center' },
        { photo: 'central/terelj-grazing', alt: '게르 앞에서 풀을 뜯는 테를지의 말들', pos: '80% 100%', mpos: '88% center' },
    ] as ThemePhoto[],
    lines: ['초원을 달리는', '승마 여행'],
    letters: LETTERS,
    herd: 'horses',
} satisfies LandThemeContent['hero'];

const REASONS: Reason[] = [
    { short: '첫 승마', lines: ['처음 타는 말도', '차근차근 배워요'], note: '고삐 잡는 법부터 안전 교육을 먼저 해요', photo: 'waving-riders', alt: '말을 타고 손을 흔드는 여행자들', pos: '70% 62%' },
    { short: '마부', lines: ['길을 잘 아는', '마부와 함께'], note: '현지 마부의 안내에 맞춰 천천히 걸어요', photo: 'yolyn-horses', alt: '협곡 아래에서 기다리는 안장을 얹은 말들', pos: '62% 88%' },
    { short: '우리끼리', lines: ['앞에도 옆에도', '우리 일행뿐'], note: '다른 팀과 섞이지 않는 프라이빗 투어예요', photo: 'steppe-ride', alt: '우리 일행끼리 초원을 걷는 승마 여행', pos: '78% 58%' },
    { short: '호숫가', lines: ['숲과 호수를', '말 위에서 만나요'], note: '물가를 따라 천천히 걸어요', photo: 'lake-rider', alt: '산과 호수를 배경으로 말을 타는 여행자', pos: '64% 62%' },
];

const PLACES: Place[] = [
    { name: '테를지', lines: ['바위산 아래 초원과 강변을 걸어요.'], detail: '울란바토르에서 차로 약 1시간 30분이에요. 가까워서 짧은 일정에도 말을 탈 수 있어요.',
        photo: 'steppe-ride', alt: '초원 길을 따라 말을 타고 가는 여행자들', pos: '70% 62%', box: [66.8, 33.07, 21.7, 27.64], pin: [50, 96], dot: [77.56, 57.97] },
    { name: '홉스골 호숫가', lines: ['맑은 호수와 타이가 숲 사이를 지나요.'], detail: '호숫가 길을 따라 천천히 걸어요. 말 등에 앉으면 호수가 더 넓게 보여요.',
        photo: 'lakeside-ride', alt: '홉스골 호숫가 길을 따라 말을 타는 여행자들', pos: '22% 92%', box: [37.64, 4.31, 20.45, 26.01], pin: [50, 96], dot: [47.8, 27.9] },
    { name: '오르홍 계곡', lines: ['야크와 말이 노니는 계곡을 걸어요.'], detail: '오르홍 폭포를 둘러본 뒤 유목민의 말을 타고 계곡 초원을 지나요.',
        photo: 'orkhon-ride', alt: '오르홍 계곡 초원에서 말을 타는 사람들', pos: '50% 60%', box: [21.58, 42.17, 17.53, 23.53], pin: [50, 96], dot: [30.24, 63.41] },
    { name: '욜린암', lines: ['높은 절벽 사이 협곡을 따라가요.', '승마는 맞춤 견적으로 문의해 주세요.'], detail: '고비 여행 중에 만나는 시원한 협곡이에요. 이곳에서 말을 타고 싶으면 맞춤 견적으로 문의해 주세요.',
        photo: 'yolyn-horses', alt: '욜린암 협곡 아래에 모인 말들', pos: '66% 90%', box: [43.74, 48.43, 20.29, 26.07], pin: [50, 96], dot: [53.9, 71.74] },
    { name: '체체를렉 초원', lines: ['계곡과 고원 초원이 이어지는 길이에요.', '승마는 맞춤 견적으로 문의해 주세요.'], detail: '말과 오래 함께하고 싶은 분께 어울려요. 말을 타고 이동하고 야영하는 일정은 맞춤 견적으로 문의해 주세요.',
        photo: 'valley-camp', alt: '계곡에서 쉬는 승마 트레킹 일행과 말들', pos: '72% 40%', box: [6.33, 23.36, 21.6, 27.74], pin: [50, 96], dot: [17.07, 48.19] },
    { name: '호스타이', lines: ['야생말 타히를 만나는 국립공원이에요.', '승마는 맞춤 견적으로 문의해 주세요.'], detail: '타히는 타는 말이 아니라 멀리서 지켜보는 야생말이에요. 1992년부터 초원으로 돌아왔어요.',
        photo: 'takhi-foal', alt: '새끼와 함께 꽃밭에서 풀을 뜯는 타히', pos: '45% 60%', box: [32.29, 25.74, 19.07, 25.01], pin: [50, 96], dot: [41.71, 48.19] },
];

const EXPERIENCES: Experience[] = [
    { name: '말과 인사하기', lines: ['왼쪽 앞에서 다가가', '천천히 인사해요'], photo: 'khuvsgul/lakeside-horses', alt: '안장을 얹고 기다리는 말들', pos: '62% 70%' },
    { name: '고삐 배우기', lines: ['“추” 하면 출발', '고삐를 당기면 멈춰요'], photo: 'orkhon-ride', alt: '고삐를 쥐고 초원을 걷는 여행자', pos: '52% 62%' },
    { name: '초원 걷기', lines: ['한 줄로 서서', '느긋하게 걸어요'], photo: 'steppe-ride', alt: '초원 길을 걷는 승마 여행자들', pos: '78% 62%' },
    { name: '강변 지나기', lines: ['물소리를 들으며', '강가를 따라가요'], photo: 'river-ride', alt: '맑은 강가를 따라 말을 타는 사람들', pos: '30% 72%' },
    { name: '함께 쉬어 가기', lines: ['말이 풀을 뜯는 동안', '우리도 쉬어요'], photo: 'river-hill', alt: '강이 내려다보이는 언덕에서 풀을 뜯는 말들', pos: '36% 100%' },
    { name: '말 배웅하기', lines: ['마부와 돌아가는 말에게', '고맙다고 인사해요'], photo: 'horse-guide', alt: '고삐를 쥐고 말을 데려가는 마부', pos: '60% 62%' },
];

const DAY_STORY: PhotoStory = {
    eyebrow: '말이 사는 나라, 몽골',
    heading: ['초원 어디에서나', '말을 만나요'],
    text: ['호숫가에서 풀을 뜯는 말, 꽃밭의 망아지,', '언덕을 넘어가는 유목민까지 모두 만나요.'],
    wideFirst: true,
    columns: [
        [
            { photo: 'forest-meadow', alt: '숲 앞 초원에서 풀을 뜯는 말들', pos: '34% 80%', h: [330, 175] },
            { photo: 'takhi-foal', alt: '꽃밭에서 어미와 함께 있는 망아지', pos: '40% 60%', h: [300, 159] },
            { photo: 'hill-herder', alt: '언덕을 넘어가는 말 탄 유목민', pos: '35% center', h: [290, 154] },
        ],
        [
            { photo: 'central/terelj-grazing', alt: '게르 앞에서 풀을 뜯는 말', pos: '100% 82%', h: [286, 151] },
            { photo: 'central/takhi-herd', alt: '초원을 걷는 야생말 타히 무리', pos: '58% 45%', h: [197, 104] },
            { photo: 'lasso-rider', alt: '올가를 들고 말을 달리는 유목민', pos: '80% 45%', h: [207, 110] },
            { photo: 'khuvsgul/grazing-horses', alt: '반짝이는 호숫가에서 풀을 뜯는 말', pos: '52% center', h: [216, 115] },
        ],
    ],
};

const NIGHT_STORY: PhotoStory = {
    eyebrow: '초원에 사는 사람들',
    heading: ['초원에서는', '말이 가족이에요'],
    text: ['아이도 어른도 말을 타고 다니고,', '유목민은 말 위에서 가축을 돌봐요.'],
    wideFirst: false,
    columns: [
        [
            { photo: 'child-rider', alt: '게르 앞 초원에서 말을 타는 아이', pos: 'center 45%', h: [240, 127] },
            { photo: 'deel-herder', alt: '델을 입고 말을 타는 유목민', pos: '48% 70%', h: [360, 191] },
            { photo: 'boy-horse', alt: '안장을 얹은 말에 기대어 쉬는 소년', pos: '50% 70%', h: [230, 122] },
        ],
        [
            { photo: 'central/herder-dusk', alt: '말을 타고 양 떼를 모는 유목민', pos: '30% 60%', h: [427, 227] },
            { photo: 'family-ride', alt: '나란히 말을 타고 가는 가족', pos: '36% 60%', h: [417, 221] },
        ],
    ],
};

export const HORSE: LandThemeContent = {
    key: 'horse',
    photos: photoSource('horse'),
    hero: HERO,
    reasons: { title: '와 타는 몽골 말', subtitle: '몽골 승마 여행 핵심 포인트', items: REASONS },
    places: { en: 'Horse Riding', title: '말 타기 좋은 여행지', mapAlt: '몽골에서 말을 타고 만나는 여행지 6곳을 그린 입체 지도', items: PLACES, clips: PLACE_CLIPS },
    exps: { eyebrow: '처음 만나 헤어질 때까지', title: '말과 보내는 하루', label: '승마 여행의 하루', items: EXPERIENCES },
    tours: { title: '승마가 들어 있는 투어', arrange: (tours) => tours.map((t) => ({ ...t, tag: winterTag(t), stay: `승마 · ${HORSE_TOURS[t.id]}` })) },
    day: DAY_STORY,
    evening: NIGHT_STORY,
};
