import { THEMES } from '../components/theme-shared/themeViews';
import { lazyPage } from './lazyPage';
import { prepareData } from './preparedData';

/**
 * 다음에 열 화면의 코드와 자료를 미리 받는다(2026-12-23 속도 개선).
 * - 첫 화면이 다 뜨고 한가해지면 손님이 많이 여는 화면의 코드만 받아 둔다(자료는 받지 않는다).
 * - 링크에 마우스를 올리거나 손가락을 대면 그 화면의 코드와 공개 자료를 받기 시작한다.
 * 관리자·견적 문서·로그인이 필요한 화면은 대상이 아니다. 데이터 절약 모드나 아주 느린 연결에서는 미리 받지 않는다.
 */
export const publicPages = {
    tours: lazyPage<object>(() => import('../pages/TourProducts').then((m) => ({ default: m.TourProducts }))),
    tour: lazyPage<{ preview?: boolean }>(() => import('../pages/ProductDetail').then((m) => ({ default: m.ProductDetail }))),
    category: lazyPage<object>(() => import('../pages/CategoryPage').then((m) => ({ default: m.CategoryPage }))),
    guide: lazyPage<object>(() => import('../pages/TravelGuide').then((m) => ({ default: m.TravelGuide }))),
    guideAll: lazyPage<object>(() => import('../pages/GuideAllPage')),
    guideBlog: lazyPage<object>(() => import('../pages/GuideBlogPage')),
    guideVideos: lazyPage<object>(() => import('../pages/GuideVideosPage')),
    guideLodging: lazyPage<object>(() => import('../pages/GuideLodgingPage')),
    article: lazyPage<object>(() => import('../pages/TravelGuideDetail').then((m) => ({ default: m.TravelGuideDetail }))),
    calendar: lazyPage<object>(() => import('../pages/Calendar2027').then((m) => ({ default: m.Calendar2027 }))),
    reviews: lazyPage<object>(() => import('../pages/UserReviews').then((m) => ({ default: m.UserReviews }))),
    review: lazyPage<object>(() => import('../pages/ReviewDetail').then((m) => ({ default: m.ReviewDetail }))),
    estimateIntro: lazyPage<object>(() => import('../pages/CustomEstimateIntro').then((m) => ({ default: m.CustomEstimateIntro }))),
    faq: lazyPage<object>(() => import('../pages/FAQ').then((m) => ({ default: m.FAQPage }))),
    about: lazyPage<object>(() => import('../pages/About').then((m) => ({ default: m.About }))),
    promotions: lazyPage<object>(() => import('../pages/Promotions').then((m) => ({ default: m.Promotions }))),
};
const EXACT: Record<string, { preload: () => Promise<void> }> = {
    '/products': publicPages.tours, '/travel-guide': publicPages.guide, '/travel-guide/all': publicPages.guideAll,
    '/travel-guide/blog': publicPages.guideBlog, '/travel-guide/videos': publicPages.guideVideos, '/travel-guide/lodging': publicPages.guideLodging,
    '/calendar-2027': publicPages.calendar, '/reviews': publicPages.reviews, '/custom-estimate/intro': publicPages.estimateIntro,
    '/faq': publicPages.faq, '/about': publicPages.about, '/promotions': publicPages.promotions,
};
const DETAIL: Record<string, { preload: () => Promise<void> }> = { products: publicPages.tour, 'travel-guide': publicPages.article, reviews: publicPages.review };

/** 이 주소의 화면 코드를 받는 함수. 미리 받을 대상이 아니면 undefined. */
function loader(path: string): (() => Promise<unknown>) | undefined {
    if (Object.hasOwn(EXACT, path)) return EXACT[path].preload;
    const [, kind, id, more] = path.match(/^\/([\w-]+)\/([^/]+)(\/.*)?$/) || [];
    if (!id || more || path === '/reviews/write') return undefined;
    if (kind === 'category') return () => Promise.all([publicPages.category.preload(), Object.hasOwn(THEMES, id) ? THEMES[id].preload() : undefined]);
    return Object.hasOwn(DETAIL, kind) ? DETAIL[kind].preload : undefined;
}
const IDLE = ['/products', '/products/x', '/category/gobi', '/travel-guide', '/custom-estimate/intro', '/reviews'];
const HOVER_DELAY = 80;

const trim = (pathname: string) => pathname.replace(/\/+$/, '') || '/';
// 미리 받기가 실패해도 화면을 열 때 원래 순서로 다시 받는다.
const warmCode = (path: string) => { void loader(path)?.().catch(() => {}); };

/** 처음 여는 화면의 코드를 받은 뒤에 그리기 시작한다. 늦거나 실패하면 기다리지 않고 예전처럼 기다리는 화면부터 그린다. */
export const firstPage = (pathname: string): Promise<unknown> | undefined => {
    const load = loader(trim(pathname));
    return load && Promise.race([load().catch(() => {}), new Promise((resolve) => window.setTimeout(resolve, 2500))]);
};

/** 사이트 안의 공개 화면으로 가는 링크만. 새 창·파일·관리자·지금 화면은 뺀다. */
export function preloadTarget(anchor: { href: string; target?: string; hasAttribute(name: string): boolean }, here: { origin: string; pathname: string }): string | null {
    if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return null;
    let url: URL;
    try { url = new URL(anchor.href); } catch { return null; }
    const path = trim(url.pathname);
    return url.origin === here.origin && path !== trim(here.pathname) && (path === '/' || loader(path)) ? path : null;
}

export function initPagePreload(): void {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /2g/.test(connection?.effectiveType || '')) return;
    const admin = () => location.pathname.startsWith('/admin');

    const target = (event: Event) => {
        if (admin()) return null;
        const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
        return anchor ? preloadTarget(anchor, location) : null;
    };
    const warm = (path: string) => { warmCode(path); prepareData(path); };
    let timer = 0;
    document.addEventListener('pointerover', (event) => {
        window.clearTimeout(timer);
        if (event.pointerType === 'touch') return;
        const path = target(event);
        if (path) timer = window.setTimeout(() => warm(path), HOVER_DELAY);
    }, { passive: true });
    document.addEventListener('pointerdown', (event) => {
        const path = target(event);
        if (path) warm(path);
    }, { passive: true });

    const idle = () => {
        if (admin()) return;
        const run = () => IDLE.forEach(warmCode);
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 4000 });
        else window.setTimeout(run, 500);
    };
    const later = () => window.setTimeout(idle, 1500);
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
}
