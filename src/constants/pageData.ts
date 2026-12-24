import { HORSE_THEME } from './themePages.ts';

/**
 * 화면이 처음 그려질 때 필요한 자료의 API 주소(2026-12-23 속도 개선).
 * 고객 PC에서 서버까지 한 번 다녀오는 데 0.15~0.3초가 걸려, 화면이 열린 뒤에 자료를 하나씩 받으면 그만큼 늦게 뜬다.
 * - seed: 서버(functions/lib/pageBoot.ts)가 첫 문서에 함께 담아 보낸다. 누구에게나 공개되는 짧은 응답만.
 * - early: 문서에 담기에는 크거나, 검색 로봇이 읽는 문서에 통째로 실을 필요가 없는 자료(후기 등). 문서가 도착하자마자 화면 코드와 나란히 받는다.
 * 화면 코드가 부르는 주소(src/lib/api.ts)와 글자까지 같아야 쓰인다 — tests/page-data.test.mjs.
 */
export interface PageData { seed: string[]; early: string[] }

const PRODUCTS = '/api/products?summary=1';
const TOURS = '/api/products?summary=tour';
const MAGAZINES = '/api/magazines?summary=1';
const HOME_SETTING = '/api/settings?key=home_v2';
const GUIDE_MEDIA = '/api/settings?key=guide_media_v1';
const HOME_DATA = [PRODUCTS, '/api/banners', '/api/categories', HOME_SETTING, MAGAZINES];
const NONE: PageData = { seed: [], early: [] };
const GUIDE_PAGES = new Set(['/travel-guide/all', '/travel-guide/blog', '/travel-guide/videos']);

export function pageData(pathname: string): PageData {
    const path = pathname.replace(/\/+$/, '') || '/';
    if (path === '/') return { seed: HOME_DATA, early: ['/api/reviews'] };
    if (path === '/products') return { seed: HOME_DATA, early: [] };
    if (path === '/reviews') return { seed: [], early: ['/api/reviews', TOURS] };
    if (path === '/travel-guide') return { seed: ['/api/categories?type=magazine', ...HOME_DATA, GUIDE_MEDIA], early: ['/api/reviews'] };
    if (GUIDE_PAGES.has(path)) return { seed: ['/api/categories?type=magazine', MAGAZINES, GUIDE_MEDIA], early: [] };
    if (path === '/travel-guide/lodging') return { seed: [GUIDE_MEDIA], early: ['/api/data/lodges', '/api/data/lodge_cats'] };

    const match = path.match(/^\/(products|category|travel-guide)\/([^/]+)$/);
    if (!match) return NONE;
    // 화면 코드는 라우터가 풀어 준 id를 그대로 주소에 넣는다. 풀었을 때 달라지는 id는 맞출 수 없어 예전처럼 받는다.
    const [, kind, id] = match;
    if (!/^[\w-]+$/.test(id)) return NONE;
    if (kind === 'products') return {
        seed: [`/api/products/${id}`, '/api/tour-faqs', '/api/settings'],
        early: [`/api/reviews?product_id=${id}&approved=1`, TOURS, '/api/reviews'],
    };
    // 승마는 관리자 카테고리가 아니라 코드에 있는 테마라 분류 자료가 없다
    if (kind === 'category') return { seed: [...(id === HORSE_THEME.id ? [] : [`/api/categories/${id}`]), TOURS], early: [] };
    return { seed: [`/api/magazines/${id}`, MAGAZINES], early: [] };
}
