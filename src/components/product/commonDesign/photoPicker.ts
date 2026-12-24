import type { TourProduct } from '../../../types/product';
import { LIBRARY, type LibraryPhoto } from './photoLibrary';
import { libraryPhoto } from './photos';

/**
 * 한 상품 화면에 같은 사진이 두 번 나오지 않게, 상품끼리도 되도록 다른 사진이 나오게 고른다.
 * 상품 위쪽 사진 줄에 이미 있는 사진과 거의 같은 장면(like)도 다시 쓰지 않고, 남은 사진이 없으면 겹쳐 쓰는 대신 비운다.
 */
const CITY = ['ULAANBAATAR', 'ERDENET'];
/** 여행지 안의 볼거리 — 그 볼거리가 일정에 적힌 상품에만 쓴다(tourModel.ts) */
const SIGHT = ['ARIYABAL', 'STATUE', 'ZAISAN'];
const LETTER: Record<string, string> = { gobi: 'g', central: 'c', khuvsgul: 'k', trekking: 't', golf: 'o' };

/** 같은 지역 상품끼리 사진 순서를 어긋나게 하는 번호. 여기 없는 새 상품은 상품 번호로 정한다. */
const ORDER = [
    ['1795610635326', '1795610605255', '1795610580064', '1795610560011'],
    ['1795610439967', '1795592831977', '1795592689328', '1797428019614'],
    ['1796987217772', '1796987175835', '1796984967877', '1795610682181'],
    ['1797260587579', '1797260316881', '1797260074342', '1797259371284'],
    ['1797582657354', '1797582646538'],
    ['1795590612710', '1795590088179', '1795511258568', '1795507788962', '1795419019385', '1794910559687'],
];
export const orderOf = (id: string): number => {
    const digits = id.replace(/\D/g, '');
    for (const group of ORDER) if (group.includes(digits)) return group.indexOf(digits);
    return Number(digits.slice(-8)) % 97;
};
/** 지금 판매 중인 상품의 표지 — 같은 표지가 두 상품에 나오지 않게 직접 정했다(tests/common-tour-design.test.mjs) */
export const COVERS: Record<string, string[]> = {
    '1795610635326': ['khongor-van', 'khongor-wide'], '1795610605255': ['bayanzag'], '1795610580064': ['khongor-horses'], '1795610560011': ['suvarga-valley'],
    '1795610439967': ['orkhon-falls'], '1795592831977': ['orkhon-dusk'], '1795592689328': ['tsenkher'], '1797428019614': ['dunes-sky'],
    '1796987217772': ['khuvsgul-overlook'], '1796987175835': ['khuvsgul-hill'], '1796984967877': ['khuvsgul-ridge'], '1795610682181': ['khuvsgul-sky'],
    '1797260587579': ['terelj-horses', 'terelj-wide'], '1797260316881': ['ridge-view'], '1797260074342': ['rock-range', 'terelj-wide'], '1797259371284': ['pine-gravel'],
    '1797582657354': ['golf-ball'], '1797582646538': ['golf-cart'],
    '1795590612710': ['snow-hotspring', 'snow-tub'], '1795590088179': ['snow-chairs', 'snow-line'], '1795511258568': ['snow-lake'], '1795507788962': ['snow-galaxy', 'snow-tree'], '1795419019385': ['snow-turtle'], '1794910559687': ['snow-hikers'],
};

export interface PhotoPicker {
    /** 이름을 적은 사진 중 아직 안 쓴 것(상품마다 다른 것부터). 정해 둔 사진(fixed)이 아니면 이 상품이 가는 곳의 사진만 */
    named: (names: string[], anywhere?: boolean) => string;
    /** 그 여행지의 사진 */
    place: (en: string, big?: boolean) => string;
    /** 남은 사진이 없는 여행지: 상품 위쪽 사진 줄에만 있는 사진을 한 번 */
    again: (en: string) => string;
    /** 이 상품의 어느 풍경이든 — 덜 나온 여행지부터 */
    scene: (big?: boolean, city?: boolean) => string;
    /** 상품에 등록한 사진 중 아직 안 쓴 것 */
    stored: (urls: (string | undefined)[]) => string;
    /** 다른 구역이 정해 놓고 쓰는 사진을 미리 뺀다 */
    reserve: (names: string[]) => void;
    /** 그 체험에 쓸 수 있는 사진이 하나뿐이면 다른 칸이 먼저 가져가지 않게 맡아 둔다 */
    hold: (names: string[]) => void;
    cover: () => string;
    isFree: (name: string) => boolean;
}

const fileOf = (url: string) => url.replace(/^.*\//, '');
/** 관리자에 올린 사진이 목록의 사진과 같은 것이면 그 이름 */
export function knownAs(url: string): LibraryPhoto | undefined {
    const file = fileOf(url);
    return LIBRARY.find((p) => (p.url && fileOf(p.url) === file) || p.same?.split(' ').some((part) => file.startsWith(part)));
}

export function makePicker(product: Pick<TourProduct, 'id' | 'mainImages'>, region: string, goes: Set<string>, winter: boolean): PhotoPicker {
    const turn = orderOf(product.id ?? '');
    const used = new Set<string>();
    const gallery = new Set<string>();
    const seen = new Map<string, number>();
    const placeOf = (p?: LibraryPhoto) => p?.at?.find((en) => goes.has(en)) ?? p?.at?.[0] ?? '';
    const keyOf = (name: string) => { const p = libraryPhoto(name) ?? knownAs(name); return p?.like ?? p?.n ?? fileOf(name); };
    const free = (name: string) => !used.has(keyOf(name));
    const held = new Set<string>();
    const use = (name: string) => {
        used.add(keyOf(name));
        const place = placeOf(libraryPhoto(name));
        seen.set(place, (seen.get(place) ?? 0) + 1);
        return name;
    };
    const fits = (p: LibraryPhoto) => !p.fixed && (!p.at || p.at.some((en) => goes.has(en))) && (!p.in || p.in.includes(LETTER[region])) && (winter ? !!(p.snow || p.season) : !p.snow);
    const rotate = <T,>(list: T[], step: number) => list.length ? [...list.slice(turn * step % list.length), ...list.slice(0, turn * step % list.length)] : list;
    const own = LIBRARY.filter(fits);
    // 겨울 상품은 눈 사진 먼저, 그다음 오너가 보내 준 사진 먼저
    const snow = own.filter((p) => p.snow), sent = own.filter((p) => !p.snow && p.sent), rest = own.filter((p) => !p.snow && !p.sent);
    const list = [...rotate(snow, 3), ...rotate(sent, 3), ...rotate(rest, 11)];
    // 그 상품만의 여행지를 자주, 여행지를 적지 않은 풍경은 가끔, 도시는 드물게 — 사진이 많은 여행지일수록 더 나온다
    const share = new Map<string, number>();
    const weight = (at: string) => !at ? 0.4 : at === 'TERELJ' ? (region === 'trekking' || region === 'golf' ? 1.2 : 0.5) : SIGHT.includes(at) ? 0.3 : 1.5;
    for (const p of own) { const at = placeOf(p); share.set(at, CITY.includes(at) ? 1.2 : (share.get(at) ?? 0) + weight(at)); }
    const first = (pool: LibraryPhoto[], big: boolean) => pool.find((p) => free(p.n) && (!big || p.big)) ?? (big ? pool.find((p) => free(p.n)) : undefined);

    for (const url of product.mainImages ?? []) if (url) { used.add(keyOf(url)); gallery.add(keyOf(url)); }
    const scene = (big = false, city = true) => {
        // 도시 사진은 울란바토르가 어울리는 자리에만(city) 쓴다
        const left = list.filter((p) => free(p.n) && !held.has(p.n)), away = left.filter((p) => ![...CITY, 'ZAISAN'].includes(placeOf(p)));
        const open = city || !away.length ? left : away;
        const pool = big && open.some((p) => p.big) ? open.filter((p) => p.big) : open;
        const count = (p: LibraryPhoto) => { const at = placeOf(p); return ((seen.get(at) ?? 0) + (CITY.includes(at) ? 1 : 0)) / (share.get(at) ?? 1); };
        const least = Math.min(...pool.filter((p) => !winter || p.snow || !pool.some((o) => o.snow)).map(count));
        const pick = pool.find((p) => (!winter || p.snow || !pool.some((o) => o.snow)) && count(p) === least);
        return pick ? use(pick.n) : '';
    };
    return {
        scene,
        isFree: free,
        named: (names, anywhere = false) => {
            const name = rotate(names, 1).find((n) => { const p = libraryPhoto(n); return !!p && free(n) && (anywhere || p.fixed || fits(p)); });
            return name ? use(name) : '';
        },
        place: (en, big = false) => {
            const pool = list.filter((p) => p.at?.includes(en) && !held.has(p.n));
            // 같은 지역 상품끼리 같은 여행지 칸에 같은 사진이 나오지 않게 여행지 안에서도 돌린다
            const pick = first(rotate(pool, 1), big);
            return pick ? use(pick.n) : '';
        },
        again: (en) => {
            const pick = list.find((p) => p.at?.includes(en) && gallery.has(keyOf(p.n)));
            if (pick) gallery.delete(keyOf(pick.n));
            return pick?.n ?? '';
        },
        stored: (urls) => {
            const url = urls.find((v) => !!v && free(v));
            return url ? use(url) : '';
        },
        reserve: (names) => names.forEach((n) => used.add(keyOf(n))),
        hold: (names) => {
            const left = names.filter((n) => { const p = libraryPhoto(n); return !!p && free(n) && fits(p); });
            if (left.length === 1) held.add(left[0]);
        },
        cover: () => {
            const chosen = (COVERS[(product.id ?? '').replace(/\D/g, '')] ?? []).find((n) => free(n) && fits(libraryPhoto(n)!));
            return chosen ? use(chosen) : scene(true);
        },
    };
}
