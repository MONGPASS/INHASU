import { prepareData } from './preparedData';

/**
 * 다음에 열 화면의 코드와 자료를 미리 받는다(2026-12-23 속도 개선).
 * - 첫 화면이 다 뜨고 한가해지면 손님이 많이 여는 화면의 코드만 받아 둔다(자료는 받지 않는다).
 * - 링크에 마우스를 올리거나 손가락을 대면 그 화면의 코드와 공개 자료를 받기 시작한다.
 * 관리자·견적 문서·로그인이 필요한 화면은 대상이 아니다. 데이터 절약 모드나 아주 느린 연결에서는 미리 받지 않는다.
 */
const land = () => import('../components/theme-shared/LandTheme');
const category = () => import('../pages/CategoryPage');
const pages: [RegExp, () => Promise<unknown>][] = [
    [/^\/products$/, () => import('../pages/TourProducts')],
    [/^\/products\/[^/]+$/, () => import('../pages/ProductDetail')],
    [/^\/category\/khuvsgul$/, () => Promise.all([category(), import('../components/theme-khuvsgul/KhuvsgulTheme')])],
    [/^\/category\/gobi$/, () => Promise.all([category(), land(), import('../components/theme-gobi/gobiContent')])],
    [/^\/category\/central$/, () => Promise.all([category(), land(), import('../components/theme-central/centralContent')])],
    [/^\/category\/trekking$/, () => Promise.all([category(), land(), import('../components/theme-trekking/trekkingContent')])],
    [/^\/category\/corporate$/, () => Promise.all([category(), land(), import('../components/theme-corporate/corporateContent')])],
    [/^\/category\/horse-riding-tour$/, () => Promise.all([category(), land(), import('../components/theme-horse/horseContent')])],
    [/^\/category\/[^/]+$/, category],
    [/^\/travel-guide$/, () => import('../pages/TravelGuide')],
    [/^\/travel-guide\/all$/, () => import('../pages/GuideAllPage')],
    [/^\/travel-guide\/blog$/, () => import('../pages/GuideBlogPage')],
    [/^\/travel-guide\/videos$/, () => import('../pages/GuideVideosPage')],
    [/^\/travel-guide\/lodging$/, () => import('../pages/GuideLodgingPage')],
    [/^\/travel-guide\/[^/]+$/, () => import('../pages/TravelGuideDetail')],
    [/^\/calendar-2027$/, () => import('../pages/Calendar2027')],
    [/^\/reviews$/, () => import('../pages/UserReviews')],
    [/^\/custom-estimate\/intro$/, () => import('../pages/CustomEstimateIntro')],
];
const IDLE = ['/products', '/products/x', '/category/gobi', '/travel-guide', '/custom-estimate/intro', '/reviews'];
const HOVER_DELAY = 80;

const trim = (pathname: string) => pathname.replace(/\/+$/, '') || '/';
const loader = (path: string) => pages.find(([pattern]) => pattern.test(path))?.[1];
// 미리 받기가 실패해도 화면을 열 때 원래 순서로 다시 받는다.
const warmCode = (path: string) => { void loader(path)?.().catch(() => {}); };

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
