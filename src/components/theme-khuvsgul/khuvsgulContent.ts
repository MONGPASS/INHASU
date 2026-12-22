/**
 * 홉스굴 테마 소개 페이지의 문구·사진(Claude Design ‘홉스골 테마 소개’ PC·모바일).
 * 투어 상품은 여기에 적지 않는다 — 판매 중인 상품에서 읽는다(khuvsgulProducts.ts).
 */

/** 사진 파일: public/img/khuvsgul/<이름>-<폭>.webp. 첫 폭이 가장 작다. */
const PHOTO_WIDTHS: Record<string, number[]> = {
    'lake-hill': [480, 960, 1920], 'lake-speedboat': [480, 960, 1920], 'lake-overlook': [480, 960, 1920], 'lake-clear': [480, 960, 1920],
    // 원본이 작은 사진
    'ger-interior': [480, 563], 'ger-starry': [398], 'khatgal-pier': [390], 'egiin-river': [386], 'viewpoint-lake': [394],
};
export const photoWidths = (name: string) => PHOTO_WIDTHS[name] || [480, 960];
export const photoUrl = (name: string, width: number) => `/img/khuvsgul/${name}-${width}.webp`;

export interface ThemePhoto {
    photo: string;
    alt: string;
    /** object-position. PC와 휴대폰이 다르면 mpos에 따로 적는다. */
    pos?: string;
    mpos?: string;
}

export const HERO = {
    title: '어머니 바다 홉스골',
    subtitle: '타이가 숲과 초원이 만나는 몽골 북쪽 끝',
    slides: [
        { photo: 'lake-hill', alt: '초원 언덕에서 내려다본 홉스골 호수', pos: 'center 70%' },
        { photo: 'lake-speedboat', alt: '숲이 우거진 산 아래 호수를 달리는 보트', pos: '26% center' },
        { photo: 'lake-overlook', alt: '숲 너머로 내려다보이는 홉스골 호수', pos: '40% center', mpos: '30% center' },
        { photo: 'lake-clear', alt: '바닥까지 비치는 홉스골 호수', pos: '30% center' },
    ] as ThemePhoto[],
};

export interface Reason extends ThemePhoto {
    /** 접힌 카드에 보이는 짧은 이름 */
    short: string;
    lines: [string, string];
    note: string;
    stars?: boolean;
}

export const REASONS: Reason[] = [
    { short: '잠자리', lines: ['씻고 자는 걱정 없는', '호텔과 게르'], note: '상품에 따라 호텔과 게르 등급이 달라요', photo: 'ger-interior', alt: '천창으로 하늘이 보이는 게르 안' },
    { short: '우리끼리', lines: ['모르는 사람 없이', '우리끼리 달리는 차'], note: '인원에 맞춰 전용 차량을 준비해요', photo: 'private-van', alt: '우리 일행끼리 단독 전용 차량', pos: 'center 90%', mpos: 'center' },
    { short: '말타기', lines: ['말 등에 올라 만나는', '호수와 타이가 숲'], note: '처음이어도 안전 교육부터 차근차근', photo: 'taiga-lake', alt: '타이가 숲과 홉스골 호수', pos: '20% center' },
    { short: '별밤', lines: ['불빛 하나 없는 밤', '머리 위로 쏟아지는 별'], note: '10년차가 고른 자리에서 은하수 헌팅', photo: 'ger-starry', alt: '불빛 없는 초원의 은하수 헌팅', stars: true },
];

export interface Place extends ThemePhoto {
    name: string;
    lines: [string, string];
    detail: string;
    /** 지도에서 누르는 자리(지도 크기 대비 %) — left, top, width, height */
    box: [number, number, number, number];
    /** 이름표 자리(누르는 자리 대비 %) — left, top. PC / 휴대폰 */
    pin: [number, number];
    mpin: [number, number];
}

export const PLACES: Place[] = [
    { name: '하트갈', lines: ['호수 남쪽 끝에 있는 마을이에요.', '홉스골 여행이 여기서 시작돼요.'], detail: '마을을 지나면 바로 호수가 펼쳐져요. 보트를 타고 호수로 나가 볼 수 있어요.',
        photo: 'khatgal-boats', alt: '몽골 국기를 단 보트가 오가는 홉스골 호수', pos: '60% center', box: [9.10, 56.65, 15.43, 15.50], pin: [51, 125], mpin: [51, 131] },
    { name: '장하이 전망대', lines: ['숲 언덕에 오르면', '옥빛 호수가 한눈에 내려다보여요.'], detail: '얕은 물가는 옥빛, 깊은 곳은 짙은 파랑이에요. 낙엽송 숲과 호수를 한 장에 담아 보세요.',
        photo: 'lake-overlook', alt: '숲 너머로 내려다보이는 홉스골 호수', pos: '30% center', box: [9.68, 43.12, 13.64, 14.91], pin: [13, -24], mpin: [43, -24] },
    { name: '호숫가 게르 캠프', lines: ['호수 바로 앞 게르에서 묵어요.', '아침에는 물가를 산책해요.'], detail: '낮에는 물빛을, 밤에는 게르 위로 뜨는 별을 볼 수 있어요.',
        photo: 'lakeshore-sky', alt: '파란 하늘 아래 홉스골 호숫가', pos: 'center 88%', box: [24.27, 43.48, 13.02, 13.86], pin: [109, 126], mpin: [113, 123] },
    { name: '차탄족 마을', lines: ['순록과 함께 사는 차탄족을 만나요.', '천막집과 순록을 가까이서 봐요.'], detail: '전통 옷을 입고 기념사진도 남길 수 있어요.',
        photo: 'tsaatan-saddle', alt: '순록에 안장을 얹는 차탄족 유목민', pos: '45% center', box: [23.43, 29.03, 15.06, 15.88], pin: [-16, -22], mpin: [-16, -19] },
    { name: '허리덜산맥', lines: ['호수 서쪽을 따라 솟은 산맥이에요.', '야생화 핀 초원과 능선을 걸어요.'], detail: '여행자가 많지 않아 우리 일행끼리 조용히 걸을 수 있어요.',
        photo: 'khoridol-flowers', alt: '야생화 너머로 펼쳐진 허리덜산맥', pos: 'center 70%', box: [34.65, 10.06, 22.27, 23.76], pin: [-7, -23], mpin: [-7, -21] },
    { name: '소원의 바위', lines: ['보트를 타고 가는 바위섬이에요.', '소원을 빌면 이루어진다고 해요.'], detail: '섬으로 가는 동안 투명한 호수와 바위 절벽을 함께 볼 수 있어요.',
        photo: 'wish-rock', alt: '흰 바위섬 앞을 지나는 배', pos: '20% center', box: [47.86, 49.81, 9.16, 10.48], pin: [100, 164], mpin: [165, 183] },
];

export interface Experience extends ThemePhoto {
    name: string;
    lines: [string, string];
    embers?: boolean;
    /** 상품 일정에 늘 들어 있지 않은 체험 — ‘상품에 따라 달라요’를 함께 보여 준다 */
    varies?: boolean;
}

export const EXPERIENCES: Experience[] = [
    { name: '소원의 바위 보트', lines: ['보트를 타고 섬으로 가서', '소원을 빌어요'], photo: 'lake-speedboat', alt: '소원의 바위 보트', pos: 'center 75%', mpos: '34% center' },
    { name: '호수 카약', lines: ['바닥이 비치는 물 위를', '천천히 노 저어요'], photo: 'lake-kayak', alt: '호수 카약', varies: true },
    { name: '호숫가 승마', lines: ['물가와 숲길을 따라', '말을 타고 걸어요'], photo: 'lakeside-horses', alt: '호숫가에서 기다리는 승마용 말들', pos: '68% 80%', mpos: '62% 90%' },
    { name: '차탄족과 순록', lines: ['순록과 함께 사는', '유목민을 만나요'], photo: 'tsaatan-reindeer', alt: '차탄족과 순록', pos: '70% center', mpos: '82% center' },
    { name: '능선 트레킹', lines: ['호수가 내려다보이는', '산길을 걸어요'], photo: 'ridge-trek', alt: '능선 트레킹', pos: 'center 70%', varies: true },
    { name: '캠프파이어와 은하수', lines: ['모닥불 곁에서', '쏟아지는 별을 봐요'], photo: 'campfire-stars', alt: '캠프파이어와 은하수', embers: true, varies: true },
];

/** 사진 묶음 한 칸: [PC 높이, 휴대폰 높이] */
export interface Tile extends ThemePhoto {
    h: [number, number];
}

export interface PhotoStory {
    eyebrow: string;
    heading: [string, string];
    text: [string, string];
    /** 넓은 줄이 왼쪽인지 */
    wideFirst: boolean;
    columns: [Tile[], Tile[]];
}

export const STORIES: PhotoStory[] = [
    {
        eyebrow: '맑은 물 & 타이가 초원',
        heading: ['몽골리아 은하수와 함께', 'Blue가 다른 홉스골'],
        text: ['바닥까지 비치는 호수와 말이 노니는 호숫가 초원.', '얕은 곳은 옥빛, 깊은 곳은 짙은 파랑이에요.'],
        wideFirst: true,
        columns: [
            [
                { photo: 'lake-clear', alt: '바닥까지 비치는 홉스골 호수', h: [480, 254] },
                { photo: 'khatgal-boats', alt: '몽골 국기를 단 보트와 홉스골 호수', pos: '62% center', h: [280, 148] },
                { photo: 'spring-ice', alt: '봄 얼음이 남은 홉스골 호숫가', h: [340, 180] },
                { photo: 'lake-overlook', alt: '숲 너머로 펼쳐진 홉스골 호수', h: [300, 160] },
            ],
            [
                { photo: 'khatgal-pier', alt: '하트갈 선착장', h: [230, 122] },
                { photo: 'lakeshore-sky', alt: '파란 하늘 아래 홉스골 호숫가', pos: 'center 80%', h: [440, 233] },
                { photo: 'grazing-horses', alt: '호숫가 초원에서 풀을 뜯는 말들', pos: '60% 100%', h: [210, 111] },
                { photo: 'viewpoint-lake', alt: '장하이 전망대', h: [256, 136] },
                { photo: 'egiin-river', alt: '에긴강 발원지', h: [250, 118] },
            ],
        ],
    },
    {
        eyebrow: '타이가 숲의 유목민',
        heading: ['순록과 함께 사는', '차탄족을 만나요'],
        text: ['숲에서 순록을 돌보며 천막에서 지내는 사람들이에요.', '흰 순록과 야크가 있는 초원을 가까이에서 볼 수 있어요.'],
        wideFirst: false,
        columns: [
            [
                { photo: 'white-reindeer', alt: '호숫가를 걷는 흰 순록', pos: '70% center', h: [250, 118] },
                { photo: 'tsaatan-tent', alt: '차탄족의 천막과 말', pos: '47% 90%', h: [400, 212] },
                { photo: 'reindeer-herd', alt: '초원에서 순록 떼를 돌보는 사람들', pos: '32% center', h: [366, 194] },
            ],
            [
                { photo: 'tsaatan-saddle', alt: '순록에 안장을 얹는 차탄족 유목민', h: [480, 254] },
                { photo: 'reindeer-walk', alt: '순록을 이끌고 걷는 차탄족', h: [290, 154] },
                { photo: 'yak-pen', alt: '나무 우리 곁의 야크와 유목민', pos: '45% center', h: [246, 130] },
            ],
        ],
    },
];
