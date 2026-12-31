import type { SVGProps } from 'react';

/**
 * 가는 선 아이콘(2026-12-31 오너 디자인 ‘한국 대시보드’). 사이드바·상단 바·대시보드가 쓴다.
 * 24×24, 선 굵기 1.7, 크기는 글자 크기(1em), 색은 옆 글자색을 따른다. 다른 화면의 아이콘은 AdminIcons(Seed)다.
 */
const PATHS = {
    find: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'm15.5 15.5 5 5'],
    board: ['M4 4h7v7H4z', 'M13 4h7v4h-7z', 'M13 11h7v9h-7z', 'M4 14h7v6H4z'],
    ticketStub: ['M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z', 'M14 7v10'],
    calendarGrid: ['M4 6h16v14H4z', 'M4 10h16M8 3v5M16 3v5'],
    quoteSheet: ['M5 3.5h11l3 3V12M5 3.5v17h6', 'M8.5 9h6M8.5 13h3M16 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18.5 18.5 21 21'],
    foldedMap: ['M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z', 'M9 4v13.5M15 6.5V20'],
    wonCoin: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M7.5 9.5l2 6 2.5-6 2.5 6 2-6M7 12.2h10'],
    clockFace: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
    mapPin: ['M12 21s7-6 7-11.5a7 7 0 0 0-14 0C5 15 12 21 12 21z', 'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
    suitcase: ['M5 8h14v12H5z', 'M9 8V4h6v4M9 12v4M15 12v4'],
    hashTag: ['M9 4 7 20M17 4l-2 16M4.5 9h16M3.5 15h16'],
    sheet: ['M5 3.5h14v17H5z', 'M8.5 8h7M8.5 12h7M8.5 16h4'],
    bedSide: ['M3 19v-9M3 16h18M21 19v-6a3 3 0 0 0-3-3h-7v6', 'M7 12.5h.01'],
    twoPeople: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M2.5 20a6.5 6.5 0 0 1 13 0', 'M16 4.5a3.5 3.5 0 0 1 0 6.2M18 14.2a6.5 6.5 0 0 1 3.5 5.8'],
    speech: ['M9.5 14.5a6 5.5 0 1 0-4.7-2.1L4 15.5l3-1a6.5 6.5 0 0 0 2.5 0z', 'M13.5 16.5a5.5 5.5 0 0 0 4 .5l2.7 1-.8-2.7a4.7 4.7 0 0 0-2.4-7.3'],
    starLine: ['m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z'],
    questionRing: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.8h.01'],
    magazineRoll: ['M4 5h12v15H6a2 2 0 0 1-2-2z', 'M16 9h4v9a2 2 0 0 1-4 0M7 9h6M7 13h6M7 16h4'],
    panels: ['M4 4h16v5H4z', 'M4 13h7v7H4zM15 13h5v7h-5z'],
    picture: ['M4 5h16v14H4z', 'M4 16l5-5 4 4 3-3 4 4', 'M15 9h.01'],
    loudhailer: ['M4 10v4h3l9 4.5V5.5L7 10zM8 14.5l1 5h2.5', 'M19 10.5v3'],
    personLine: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
    leave: ['M10 4H5v16h5M15 8l4 4-4 4M19 12H9'],
    bellLine: ['M6 16V10a6 6 0 0 1 12 0v6l2 2.5H4z', 'M10 21h4'],
    outward: ['M8 16 17 7M9 7h8v8'],
    reload: ['M20 11a8 8 0 0 0-14.5-4L4 9M4 4v5h5', 'M4 13a8 8 0 0 0 14.5 4l1.5-2M20 20v-5h-5'],
    pencilLine: ['M4 20h4L19.5 8.5l-4-4L4 16z'],
    tick: ['m5 12.5 4.5 4.5L19 7.5'],
    flame: ['M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4-3.5-5.5-4-11-3 1.5-5 4.5-4.5 8-1.5-.5-2-2-2-3-1.5 1.5-2.5 3.5-2.5 6A6.5 6.5 0 0 0 12 21z'],
    rising: ['M4 18l5-6 4 3 7-9', 'M15 6h5v5'],
    pie: ['M12 3v9h9', 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z'],
    columns: ['M5 20v-7M12 20V5M19 20v-10'],
    worldGlobe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
    copies: ['M9 9h11v11H9z', 'M15 9V4H4v11h5'],
    right: ['M9 5l7 7-7 7'],
    left: ['M15 5l-7 7 7 7'],
    down: ['M6 9l6 6 6-6'],
    cross: ['M6 6l12 12M18 6 6 18'],
} as const;
export type LineIconName = keyof typeof PATHS;

export function LineIcon({ name, ...rest }: { name: LineIconName } & SVGProps<SVGSVGElement>) {
    return <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
        {PATHS[name].map(d => <path key={d} d={d} />)}
    </svg>;
}
