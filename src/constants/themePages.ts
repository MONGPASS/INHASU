/**
 * 테마 소개 페이지(/category/<주소>). 화면(CategoryPage)과 서버의 검색·공유 정보(functions/lib/publicSeo.ts)가 같은 값을 쓴다.
 * 이 목록에 없는 분류는 관리자 카테고리 ‘꾸미기’ 화면으로 보인다.
 */

/** 첫 화면 사진 — 링크를 공유할 때 보이는 대표 사진 */
export const THEME_SHARE_IMAGES: Record<string, string> = {
    khuvsgul: '/img/khuvsgul/lake-hill-1920.webp',
    gobi: '/img/gobi/dune-wind-1920.webp',
    central: '/img/central/orkhon-dusk-1920.webp',
    trekking: '/img/trekking/terelj-peak-1920.webp',
    corporate: '/img/corporate/group-ride-1200.webp',
    'horse-riding-tour': '/img/horse/forest-meadow-1920.webp',
};

/** 승마는 관리자 카테고리가 아니라 여러 분류에 걸친 테마다. 주소와 이름을 여기에 둔다. */
export const HORSE_THEME = { id: 'horse-riding-tour', name: '승마', description: '몽골 초원과 호숫가에서 말을 타는 승마 여행. 승마가 들어 있는 몽골 투어를 모았어요.' };

/** 승마가 들어 있는 투어와 말을 타는 곳. 적은 순서대로 보인다(판매 중인 상품만). */
export const HORSE_TOURS: Record<string, string> = {
    'prod-1795592831977': '테를지',
    'prod-1795610682181': '홉스골 호숫가',
    'prod-1797260074342': '테를지 강변',
    'prod-1797582646538': '테를지',
    'prod-1794910559687': '테를지',
    'prod-1795419019385': '테를지',
};

/** 승마 테마에 들어가는 상품만 위 순서대로 고른다. */
export const horseTours = <T extends { id?: unknown }>(products: T[]): T[] =>
    Object.keys(HORSE_TOURS).flatMap((id) => products.filter((p) => p.id === id));

/** 테마 소개 페이지로 가는 링크 6개 — 상단 ‘여행지별상품’·휴대폰 전체 메뉴·바닥 ‘여행 상품’이 함께 쓴다(견적 고객 페이지는 public/site-chrome.js). */
export const THEME_MENU_LABEL = '여행지별상품';
export const THEME_LINKS: { label: string; path: string }[] = [
    { label: '홉스골 투어', path: '/category/khuvsgul' },
    { label: '고비사막 투어', path: '/category/gobi' },
    { label: '중앙몽골 투어', path: '/category/central' },
    { label: '승마 여행', path: '/category/horse-riding-tour' },
    { label: '트레킹 여행', path: '/category/trekking' },
    { label: '기업·단체 여행', path: '/category/corporate' },
];
export const isThemePath = (p: string) => THEME_LINKS.some((t) => t.path === p);
