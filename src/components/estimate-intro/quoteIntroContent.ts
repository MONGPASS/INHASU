import { quoteExclusions, quoteIncludedLabels } from '../../../public/quote-inclusions.js';
import { DEST_CATEGORIES } from '../estimate-desktop/quoteForm';

/**
 * 맞춤 견적 소개(`/custom-estimate/intro`, 디자인 ‘맞춤 견적 소개 (PC)’·‘— 모바일’ 2026-11-30)의 고정 문구·사진.
 * PC(QuoteIntroDesktop)와 휴대폰(QuoteIntroMobile)이 함께 쓴다. ‘무료 견적 받기’는 견적 요청 화면(/custom-estimate)으로 가고,
 * 고른 지역은 `?dest=`로 넘겨 요청서의 여행지에 미리 채운다(quoteForm `destFromParam`).
 */
const IMG = '/img/quote-intro';

export const QUOTE_FORM_PATH = '/custom-estimate';
export const QUOTE_INTRO_PATH = '/custom-estimate/intro';

/** 맨 위 소개 사진 4장(2026-11-30 오너가 준 사진으로 바꿈) */
export const HERO_PHOTOS = {
    path: { src: `${IMG}/meadow-path.webp`, alt: '꽃이 핀 초원 사이로 난 길' },
    horses: { src: `${IMG}/saddled-horses.webp`, alt: '안장을 얹은 몽골 말' },
    ger: { src: `${IMG}/ger-camp.webp`, alt: '초원 숲가의 게르 캠프' },
    cart: { src: `${IMG}/horse-cart.webp`, alt: '짐수레를 끄는 말과 유목민' },
} as const;

export const INTRO_PHOTOS = {
    road: { src: `${IMG}/steppe-track.webp`, alt: '산 아래 초원으로 난 길' },
    riders: { src: `${IMG}/group-ride.webp`, alt: '초원에서 말을 타고 손을 흔드는 여행자들' },
    desert: { src: `${IMG}/dry-hills.webp`, alt: '고비로 가는 길의 메마른 언덕과 초원' },
    lake: { src: `${IMG}/river-ride.webp`, alt: '초원 냇가를 말을 타고 지나는 여행자들' },
    snow: { src: `${IMG}/trek-rest.webp`, alt: '짐말과 함께 산골짜기에서 쉬는 트레킹 일행' },
    ger: { src: `${IMG}/ger-inside.webp`, alt: '유목민 게르 안' },
    forestRide: { src: `${IMG}/turtle-rock.webp`, alt: '테를지 거북바위' },
} as const;

export interface IntroRegion {
    key: string;
    label: string;
    /** 비어 있으면 지도 그림 */
    img: string;
    /** 요청서 여행지(`destination`) 값 — DEST_CATEGORIES의 이름 */
    dest: string;
}

const destName = (word: string) => DEST_CATEGORIES.find((c) => c.name.includes(word))?.name ?? '';

export const INTRO_REGIONS: IntroRegion[] = [
    { key: 'central', label: '중앙몽골', img: INTRO_PHOTOS.forestRide.src, dest: destName('중앙') },
    { key: 'gobi', label: '고비사막', img: INTRO_PHOTOS.desert.src, dest: destName('고비') },
    { key: 'khuvsgul', label: '홉스굴', img: INTRO_PHOTOS.lake.src, dest: destName('홉스굴') },
    { key: 'trek', label: '승마및 트레킹', img: '', dest: destName('트레킹') },
];

export interface WhyTab {
    key: string;
    label: string;
    desc: string;
    cards: { img: string; alt: string; title: string }[];
}

export const WHY_TABS: WhyTab[] = [
    { key: 'car', label: '단독 차량', desc: '공항 픽업부터 샌딩까지 우리 일행끼리 이동해요', cards: [
        { img: INTRO_PHOTOS.road.src, alt: '초원 도로', title: '우리 일행만 타는 전용 차량' },
        { img: INTRO_PHOTOS.desert.src, alt: '고비사막', title: '먼 이동도 편하게' },
    ] },
    { key: 'plan', label: '맞춤 일정', desc: '가고 싶은 곳과 머물 시간을 우리 일행에 맞춰 짜요', cards: [
        { img: INTRO_PHOTOS.lake.src, alt: '호수', title: '원하는 곳은 더 오래' },
        { img: `${IMG}/red-cabin.webp`, alt: '초원 위 오두막과 산', title: '쉬어 가는 날도 넣어서' },
    ] },
    { key: 'guide', label: '현지 가이드', desc: '현지를 잘 아는 가이드가 처음부터 끝까지 함께해요', cards: [
        { img: INTRO_PHOTOS.riders.src, alt: '승마', title: '체험도 안전하게' },
        { img: `${IMG}/eagle.webp`, alt: '검독수리를 팔에 올린 여행자', title: '독수리 체험까지 곁에서' },
    ] },
];

export const INTRO_STEPS = [
    { title: '요청서 작성', sub: '3분이면 충분해요' },
    { title: '맞춤 견적서 도착', sub: '빠르게 안내' },
    { title: '예약 확정', sub: '견적 확인 후' },
];

/** 포함·불포함 상자 — 견적서(quote-inclusions.js)와 같은 목록 */
export const INTRO_INCLUDED: string[] = quoteIncludedLabels.slice(0, 8);
export const INTRO_EXCLUDED: string[] = [...quoteExclusions];

/** 고른 지역 → 견적 요청 주소(`?dest=중앙 몽골 투어,고비사막 투어`) */
export function quoteFormLink(picked: string[]): string {
    const dests = INTRO_REGIONS.filter((r) => picked.includes(r.key) && r.dest).map((r) => r.dest);
    return dests.length ? `${QUOTE_FORM_PATH}?dest=${encodeURIComponent(dests.join(','))}` : QUOTE_FORM_PATH;
}

export const pickedNames = (picked: string[]) => INTRO_REGIONS.filter((r) => picked.includes(r.key)).map((r) => r.label);

/** 아이콘 선(디자인 그대로) */
export const INTRO_ICONS = {
    compass: 'M15.5 8.5l-2 5-5 2 2-5z',
    coin: 'M7.5 9l1.8 6L12 10l2.7 5 1.8-6M7 12h10',
    clock: 'M12 7.5V12l3 2',
    map: 'M9 4.5L3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5zM9 4.5v13M15 6.5v13',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    check: 'M5 12.5l4.5 4.5L19 7.5',
} as const;
