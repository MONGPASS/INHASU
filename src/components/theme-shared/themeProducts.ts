import type { HomeProduct } from '../home-desktop/homeDesktopData';
import { toTourProduct, type RawProduct } from '../category/categoryContent';

/**
 * 지역 테마 소개 페이지의 투어 상품 줄에 필요한 값. 이름·금액·상품 구분·기간·경로를 모두 판매 중인 상품에서 읽는다
 * (이 화면을 위해 따로 적는 값은 없다).
 */
export interface ThemeTour extends HomeProduct {
    /** 이름 뒤 괄호의 출발일을 뗀 이름 */
    shortName: string;
    /** ‘테를지 - 에르데넷 - …’ 상품 지도의 경유지(공항 제외). 없으면 빈 글자 */
    route: string;
    /** ‘고급 게르 숙박’ 또는 출발일이 정해진 상품이면 출발일 */
    stay: string;
    /** 상품 구분 앞에 붙는 꼬리표(지역·겨울 등) */
    tag?: string;
}

type RawThemeProduct = RawProduct & { detailBlocks?: unknown; mapStops?: string };

const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {});

/** 상품 상세 디자인 블록의 ‘지도 경유지’(한 줄에 `지역명|표시 문구|사진|좌표`). */
function mapStops(detailBlocks: unknown): string {
    for (const block of Array.isArray(detailBlocks) ? detailBlocks : []) {
        const value = record(record(record(block).content).values).map_stops;
        if (typeof value === 'string' && value.trim()) return value;
    }
    return '';
}

/** 공항은 빼고, ‘테를지 국립공원’·‘홉스굴 호수’는 짧은 이름으로 줄여 이어 붙인다. */
export function routeLabel(stops: string): string {
    return stops.split('\n')
        .map((line) => {
            const [place = '', label = ''] = line.split('|').map((x) => x.trim());
            return (label || place).replace(/\s+국립공원$/, '').replace(/^(홉스[굴골])\s+호수$/, '$1');
        })
        .filter((name) => name && !/공항/.test(name))
        .filter((name, i, all) => name !== all[i - 1])
        .join(' - ');
}

const DEPARTURE = /\s*[(（]\s*(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s*출발\s*[)）]\s*/;

export function toThemeTour(raw: RawThemeProduct): ThemeTour {
    const tour = toTourProduct(raw);
    const day = tour.name.match(DEPARTURE);
    return {
        ...tour,
        shortName: day ? tour.name.replace(DEPARTURE, ' ').trim() : tour.name,
        route: routeLabel(raw.mapStops ?? mapStops(raw.detailBlocks)),
        stay: day ? `${day[1]}년 ${Number(day[2])}월 ${Number(day[3])}일 출발`
            : tour.packageType === 'full' ? '고급 게르 숙박' : tour.packageType === 'value' ? '일반 게르 숙박' : '',
    };
}

/** 이름 끝에 붙은 기간(‘남고비 사막앤초원 5박 6일’·‘열트산(3박4일)’)을 뗀다. 상품의 기간과 같을 때만 뗀다. */
export function dropDuration(name: string, duration: string): string {
    const nights = (text: string) => text.match(/(\d+)\s*박\s*(\d+)\s*일/);
    const tail = name.match(/^(.*?\S)\s*[(（]?\s*\d+\s*박\s*\d+\s*일\s*[)）]?\s*$/);
    const [a, b] = [nights(name), nights(duration)];
    return tail && a && b && a[1] === b[1] && a[2] === b[2] ? tail[1] : name.trim();
}

/** 이름이 ‘겨울’로 시작하는 상품은 ‘겨울’ 꼬리표를 붙인다. */
export const winterTag = (tour: ThemeTour) => (/^겨울/.test(tour.shortName) ? '겨울' : undefined);
