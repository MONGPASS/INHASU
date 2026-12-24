import type { PackageType } from '../types/product';

/**
 * 투어 카드의 숙소 줄(「4성급 호텔 · 고급게르」)을 상품에 저장된 일정에서 만든다(2026-12-24 오너 요청).
 * 상품 구분만 보고 적으면 실제 일정과 어긋나므로(호텔이 없는 실속 상품, 일반게르에 묵는 풀패키지 상품) 묵는 밤마다 읽는다.
 * 호텔 등급은 상품 구분으로 정한다 — 풀패키지는 4성급, 실속은 3성급(2026-12-23 오너 확정).
 */
export interface StayNight { name?: string | null; type?: string | null }

const LUXURY = /고급|디럭스|럭셔리|프리미엄|deluxe|luxury|premium/i;
const STANDARD = /일반|스탠다드|스탠더드|standard/i;
/** 「숙소x」「호텔x」「숙박 없음」처럼 묵지 않는 날 */
const NONE = /^(?:숙소|숙박|호텔|게르)?\s*(?:[xX×✕]|없음)$/;

/** 숙소 글에서 알 수 있는 종류 — 두 등급을 함께 적은 「일반/고급게르」는 상품 구분으로, 알 수 없으면 빈칸 */
export function stayKind(text: string, packageType?: PackageType | null): string {
    if (/게르|yurt|\bger\b/i.test(text)) {
        const luxury = LUXURY.test(text), standard = STANDARD.test(text);
        if (luxury && standard) return packageType ? (packageType === 'full' ? '고급게르' : '일반게르') : '';
        return luxury ? '고급게르' : standard ? '일반게르' : '';
    }
    if (/호텔|hotel|[3-5]\s*성급/i.test(text)) return packageType ? (packageType === 'full' ? '4성급 호텔' : '3성급 호텔') : '';
    return '';
}

/** 등급을 알 수 없는 숙소는 저장된 말 그대로 짧게 적는다(「현대식게르 4인1실」 → 「현대식게르」) */
const OTHER_KINDS: [RegExp, string][] = [[/코티지|cottage/i, '코티지'], [/여행자\s*숙소/, '여행자 숙소'], [/게스트\s*하우스/, '게스트하우스'], [/텐트/, '텐트'], [/로지|롯지|lodge/i, '로지']];
function otherKind(text: string): string {
    const ger = text.match(/([가-힣]*)\s*게르/);
    if (ger) return `${ger[1]}게르`;
    const star = text.match(/([3-5])\s*성급/);
    if (star) return `${star[1]}성급 호텔`;
    if (/호텔|hotel/i.test(text)) return '호텔';
    return OTHER_KINDS.find(([word]) => word.test(text))?.[1] ?? '';
}

/** 묵는 밤의 숙소 종류를 한 줄로 — 고급·일반 게르가 섞이면 「고급게르 + 일반게르」(2026-12-24 오너 확정) */
export function stayLine(nights: StayNight[], packageType?: PackageType | null): string {
    const kinds = nights.map(({ name, type }) => {
        const [n, t] = [(name ?? '').trim(), (type ?? '').trim()];
        if (!n || NONE.test(n)) return '';
        return stayKind(t, packageType) || stayKind(n, packageType) || otherKind(n);
    }).filter(Boolean);
    const count = (kind: string) => kinds.filter(k => k === kind).length;
    const luxury = count('고급게르'), standard = count('일반게르');
    const ger = luxury && standard ? '고급게르 + 일반게르' : luxury ? '고급게르' : standard ? '일반게르' : '';
    const rest = [...new Set(kinds)].filter(k => k !== '고급게르' && k !== '일반게르');
    const hotels = rest.filter(k => k.endsWith('호텔'));
    return [...hotels, ger, ...rest.filter(k => !hotels.includes(k))].filter(Boolean).join(' · ');
}

/**
 * 「공항 픽업·샌딩」 줄을 보여 줄 상품인지 — 포함 사항에 픽업과 샌딩이 있고, 일정이 시내 미팅으로 시작하지 않을 때만.
 * titles는 일정 항목 제목이다.
 */
export function hasAirportRide(included: unknown, titles: unknown): boolean {
    const text = Array.isArray(included) ? included.filter(v => typeof v === 'string').join(' ') : '';
    const cityMeeting = Array.isArray(titles) && titles.some(v => typeof v === 'string' && /울란바[타토]르\s*(?:시내에서\s*)?가이드\s*미팅/.test(v));
    return /픽업/.test(text) && /샌딩/.test(text) && !cityMeeting;
}
