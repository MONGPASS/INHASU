import type { HomeProduct } from '../home-desktop/homeDesktopData';
import { toTourProduct, type RawProduct } from '../category/categoryContent';

/**
 * 홉스굴 투어 상품 줄에 필요한 값. 이름·금액·상품 구분·기간·경로를 모두 판매 중인 상품에서 읽는다
 * (이 화면을 위해 따로 적는 값은 없다).
 */
export interface ThemeTour extends HomeProduct {
    /** 이름 뒤 괄호의 출발일을 뗀 이름 */
    shortName: string;
    /** ‘테를지 - 에르데넷 - …’ 상품 지도의 경유지(공항 제외). 없으면 빈 글자 */
    route: string;
    /** ‘고급 게르 숙박’ 또는 출발일이 정해진 상품이면 출발일 */
    stay: string;
}

type RawThemeProduct = RawProduct & { detailBlocks?: unknown };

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
        route: routeLabel(mapStops(raw.detailBlocks)),
        stay: day ? `${day[1]}년 ${Number(day[2])}월 ${Number(day[3])}일 출발`
            : tour.packageType === 'full' ? '고급 게르 숙박' : tour.packageType === 'value' ? '일반 게르 숙박' : '',
    };
}
