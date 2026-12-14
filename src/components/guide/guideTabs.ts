/**
 * 여행 가이드의 세부 메뉴 세 칸(2026-12-14 오너 요청). PC 상단 메뉴의 펼침·전체 메뉴·휴대폰 메뉴 줄·
 * 세 화면 위의 탭 줄이 모두 이 목록을 쓴다. 주소를 바꾸면 public/site-chrome.js도 함께 본다.
 */
export interface GuideTab { label: string; path: string; match: (pathname: string) => boolean }

export const GUIDE_TABS: GuideTab[] = [
    {
        label: '여행 매거진',
        path: '/travel-guide',
        match: (p) => p.startsWith('/travel-guide') && !p.startsWith('/travel-guide/lodging'),
    },
    { label: '여행 숙소 미리보기', path: '/travel-guide/lodging', match: (p) => p.startsWith('/travel-guide/lodging') },
    { label: '은하수 · 날씨 · 준비물', path: '/calendar-2027', match: (p) => p === '/calendar-2027' },
];

/** 상단 메뉴 ‘여행 가이드’가 켜지는 주소(세 칸 모두) */
export const isGuidePath = (p: string) => GUIDE_TABS.some((t) => t.match(p));
