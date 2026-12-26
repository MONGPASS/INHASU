import SIZES from './photoSizes.json';
import { LIBRARY, type LibraryPhoto } from './photoLibrary';

/** 공통 상품 디자인의 사진. 이름은 사진 목록(photoLibrary.ts), 주소는 상품에 등록한 사진이다. */
const sizes = SIZES as unknown as Record<string, number[]>;
const byName = new Map(LIBRARY.map((p) => [p.n, p]));
export const libraryPhoto = (name: string): LibraryPhoto | undefined => byName.get(name);
export const isDesignPhoto = (name: string) => name in sizes;
/** 이름이면 그 사진의 주소, 주소면 그대로 */
export const photoUrl = (name: string) => byName.get(name)?.url ?? name;

export function photoSource(name: string): { src: string; srcSet?: string } {
    const [width, , ...small] = sizes[name];
    const file = (w: number) => `/img/tour-common/${name}-${w}.webp`;
    return small.length ? { src: file(width), srcSet: [...small.sort((a, b) => a - b), width].map((w) => `${file(w)} ${w}w`).join(', ') } : { src: file(width) };
}

/** 사진의 가로세로 비율(모르면 0) */
export function photoRatio(name: string): number {
    const own = sizes[name] ?? byName.get(name)?.size ?? photoUrl(name).match(/_v1_(\d+)x(\d+)_/)?.slice(1).map(Number);
    return own ? own[0] / own[1] : 0;
}
