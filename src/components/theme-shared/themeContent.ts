/** 지역 테마 소개 페이지의 문구·사진 자료 모양. */

import type { ThemeTour } from './themeProducts';

/** 폭이 480·960 두 가지가 아닌 사진(첫 화면의 큰 사진, 원본이 작은 사진). 첫 폭이 가장 작다. */
const PHOTO_WIDTHS: Record<string, number[]> = {
    'central/camel-dusk': [480, 900],
    'central/erdene-stupas': [480, 960, 1335],
    'central/flock-river': [480, 960, 1400],
    'central/minigobi-camels': [480, 900],
    'central/orkhon-dusk': [480, 960, 1920],
    'central/private-van': [480, 700],
    'central/steppe-riders': [400],
    'central/terelj-grazing': [480, 960, 1400],
    'central/terelj-horses': [480, 960, 1400],
    'corporate/bus-inside': [480, 900],
    'corporate/conference-hall': [480],
    'corporate/expo-booth': [480],
    'corporate/group-ride': [480, 960, 1200],
    'corporate/indoor-gathering': [480],
    'corporate/lecture-crowd': [480],
    'corporate/medical-desk': [480],
    'corporate/meeting-room': [480],
    'corporate/outdoor-event': [480],
    'corporate/seminar-setup': [480],
    'gobi/bayanzag-caravan': [480, 960, 1920],
    'gobi/camel-sunset': [400],
    'gobi/dune-milkyway': [480, 960, 1800],
    'gobi/dune-wind': [480, 960, 1920],
    'gobi/ger-interior': [480, 563],
    'gobi/sunset-pair': [480, 960, 1920],
    'gobi/white-camel': [480, 958],
    'horse/forest-meadow': [480, 960, 1920],
    'horse/lakeside-ride': [480, 960, 1920],
    'horse/waving-riders': [480, 900],
    'horse/yolyn-horses': [480, 960, 1920],
    'khuvsgul/egiin-river': [386],
    'khuvsgul/ger-interior': [480, 563],
    'khuvsgul/ger-starry': [398],
    'khuvsgul/khatgal-pier': [390],
    'khuvsgul/lake-clear': [480, 960, 1920],
    'khuvsgul/lake-hill': [480, 960, 1920],
    'khuvsgul/lake-overlook': [480, 960, 1920],
    'khuvsgul/lake-speedboat': [480, 960, 1920],
    'khuvsgul/ridge-trek': [480, 960, 1920],
    'khuvsgul/viewpoint-lake': [394],
    'trekking/backpack-forest': [480, 831],
    'trekking/forest-climb': [480, 891],
    'trekking/forest-milkyway': [480, 900],
    'trekking/lake-walker': [480, 954],
    'trekking/ridge-view': [480, 960, 1260],
    'trekking/rock-rest': [480, 891],
    'trekking/terelj-peak': [480, 960, 1920],
};

/** 사진 파일: public/img/<폴더>/<이름>-<폭>.webp. 다른 테마의 사진은 ‘gobi/ger-milkyway’처럼 폴더까지 적는다. */
export const photoSource = (dir: string) => {
    const path = (name: string) => (name.includes('/') ? name : `${dir}/${name}`);
    return {
        url: (name: string, width: number) => `/img/${path(name)}-${width}.webp`,
        widths: (name: string) => PHOTO_WIDTHS[path(name)] || [480, 960],
    };
};

export interface ThemePhoto {
    photo: string;
    alt: string;
    /** object-position. PC와 휴대폰이 다르면 mpos에 따로 적는다. */
    pos?: string;
    mpos?: string;
}

export interface Reason extends ThemePhoto {
    /** 접힌 카드에 보이는 짧은 이름 */
    short: string;
    lines: [string, string];
    note: string;
    stars?: boolean;
}

export interface Place extends ThemePhoto {
    name: string;
    /** 한 줄이면 하나만 적는다 */
    lines: [string, string?];
    /** PC에서 사진을 크게 볼 때 나오는 글 */
    detail: string;
    /** 지도에서 누르는 자리(지도 크기 대비 %) — left, top, width, height */
    box: [number, number, number, number];
    /** PC 이름표 자리(누르는 자리 대비 %) — left, top */
    pin: [number, number];
    /** 휴대폰 번호 단추의 가운데 자리(지도 크기 대비 %) — left, top */
    dot: [number, number];
}

export interface Experience extends ThemePhoto {
    name: string;
    lines: [string, string];
    embers?: boolean;
    /** 상품 일정에 늘 들어 있지 않은 체험 — ‘상품에 따라 달라요’를 함께 보여 준다 */
    varies?: boolean;
}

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

/** 언덕이 있는 테마 소개(고비사막·중앙몽골·승마·트레킹·기업/단체) 한 페이지의 자료. LandTheme이 그린다. */
export interface LandThemeContent {
    /** 투어 상품 구역의 주소 이름(#<key>-tours) */
    key: string;
    photos: ReturnType<typeof photoSource>;
    /** letters: 손글씨 두 줄 [viewBox 높이(폭 1000), 도형]. 없으면 title의 두 줄을 글자로 쓴다. */
    hero: { title: string; lines: [string, string]; subtitle: string; slides: ThemePhoto[]; letters?: [number, string][]; herd: 'horses' | 'camels' | 'walkers' };
    /** title은 ‘몽골리아 은하수’ 뒤에 붙는 글 */
    reasons: { title: string; subtitle: string; items: Reason[] };
    places: { en: string; title: string; mapAlt: string; /** 지도 그림이 다른 테마의 것이면 그 폴더 이름 */ mapDir?: string; items: Place[]; clips: string[] };
    exps: { eyebrow: string; title: string; /** 화면 낭독기가 읽는 줄 이름 */ label: string; items: Experience[] };
    tours: { title: string; /** 판매 중인 투어가 없을 때 대신 보여 주는 글 */ empty?: { eyebrow: string; title: string; text: string }; /** 이 테마에 맞게 투어 순서·꼬리표·셋째 줄을 바꾼다 */ arrange?: (tours: ThemeTour[]) => ThemeTour[] };
    day: PhotoStory;
    evening: PhotoStory;
}
