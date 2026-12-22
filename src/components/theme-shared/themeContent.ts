/** 지역 테마 소개 페이지(홉스굴·고비사막)의 문구·사진 자료 모양. */

/** 사진 파일: public/img/<폴더>/<이름>-<폭>.webp. widths에 없는 사진은 480·960 두 가지다(첫 폭이 가장 작다). */
export const photoSource = (dir: string, widths: Record<string, number[]> = {}) => ({
    url: (name: string, width: number) => `/img/${dir}/${name}-${width}.webp`,
    widths: (name: string) => widths[name] || [480, 960],
});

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
    detail: string;
    /** 지도에서 누르는 자리(지도 크기 대비 %) — left, top, width, height */
    box: [number, number, number, number];
    /** 이름표 자리(누르는 자리 대비 %) — left, top. 휴대폰이 다르면 mpin에 따로 적는다. */
    pin: [number, number];
    mpin?: [number, number];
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
