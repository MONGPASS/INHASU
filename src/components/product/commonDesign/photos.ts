import WIDTHS from './photoWidths.json';

/**
 * 공통 상품 디자인의 사진. 이름만 적은 것은 오너 디자인의 사진(public/img/tour-common, 폭 480과 원본),
 * `trekking/ridge-view`처럼 폴더까지 적은 것은 테마 소개 페이지의 사진(폭 480·960), 주소는 상품에 등록한 사진이다.
 */
const widths = WIDTHS as Record<string, number>;
export const isDesignPhoto = (name: string) => !/^(?:https?:|\/|data:)/.test(name);

/** 폭 1920까지 있는 테마 사진(표지처럼 크게 쓰는 곳) */
const LARGE = ['central/orkhon-dusk', 'gobi/bayanzag-caravan', 'khuvsgul/lake-clear', 'khuvsgul/lake-hill', 'khuvsgul/lake-overlook', 'khuvsgul/lake-speedboat', 'khuvsgul/ridge-trek', 'trekking/terelj-peak'];

export function photoSource(name: string): { src: string; srcSet?: string } {
    if (name.includes('/')) return { src: `/img/${name}-960.webp`, srcSet: `/img/${name}-480.webp 480w, /img/${name}-960.webp 960w${LARGE.includes(name) ? `, /img/${name}-1920.webp 1920w` : ''}` };
    const width = widths[name];
    const src = `/img/tour-common/${name}.webp`;
    return width > 520 ? { src, srcSet: `/img/tour-common/${name}-480.webp 480w, ${src} ${width}w` } : { src };
}
