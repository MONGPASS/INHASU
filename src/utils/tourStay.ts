import type { PackageType } from '../types/product';

/**
 * 투어 카드의 숙소 줄(「4성급 호텔 · 고급게르」)을 상품에 저장된 일정에서 만든다(2026-12-24 오너 요청).
 * 상품 구분만 보고 적으면 실제 일정과 어긋나므로(호텔이 없는 실속 상품, 일반게르에 묵는 풀패키지 상품) 묵는 밤마다 읽는다.
 * 울란바타르 호텔은 풀패키지 4성급, 실속 3성급이고 지방 호텔은 모두 3성급이다(2026-12-24 오너 확정).
 */
/** title은 그날 일차 제목(「에르덴트 · 홉스골」) — 마지막 지명이 묵는 곳이다 */
export interface StayNight { name?: string | null; type?: string | null; title?: string | null }

const LUXURY = /고급|디럭스|럭셔리|프리미엄|deluxe|luxury|premium/i;
const STANDARD = /일반|스탠다드|스탠더드|standard/i;
/** 「숙소x」「호텔x」「숙박 없음」처럼 묵지 않는 날 */
export const NO_STAY = /^(?:숙소|숙박|호텔|게르)?\s*(?:[xX×✕]|없음)$/;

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
const OTHER_KINDS: [RegExp, string][] = [[/목조/, '목조형 숙소'], [/코티지|cottage/i, '코티지'], [/여행자\s*숙소/, '여행자 숙소'], [/게스트\s*하우스/, '게스트하우스'], [/텐트/, '텐트'], [/로지|롯지|lodge/i, '로지']];
function otherKind(text: string): string {
    const ger = text.match(/([가-힣]*)\s*게르/);
    if (ger) return `${ger[1]}게르`;
    const star = text.match(/([3-5])\s*성급/);
    if (star) return `${star[1]}성급 호텔`;
    if (/호텔|hotel/i.test(text)) return '호텔';
    return OTHER_KINDS.find(([word]) => word.test(text))?.[1] ?? '';
}

/**
 * 지역마다 실제로 묵는 숙소(2026-12-24 오너가 알려 준 값). 저장된 숙소 글보다 먼저 본다.
 * ger: 게르 등급 — 'full'은 풀패키지만 고급게르이고 실속은 저장된 값 그대로다. inn: 그 지역 호텔에 묵으며 상품 구분과 관계없이 3성급이다(에르데네트는 2.5~3성급).
 * 여기 없는 지역(테를지·쳉헤르·어기호수·미니사막 등)은 저장된 값을 쓴다.
 */
interface StayPlace { names: string[]; ger?: '일반게르' | 'full'; inn?: boolean }
const STAY_PLACES: StayPlace[] = [
    { names: ['신이데르', '신에데르', '샤인이데르', 'shine-ider'], ger: '일반게르' },
    { names: ['테르힝차강', '테르힌차강', '테르힝차간', '테르힌차간', '테르킨차강', '차강호수', '차강노르', '차간노르'], ger: '일반게르' },
    { names: ['오랑터거', '우란터거', '오랑토고'], ger: '일반게르' },
    // 볼간은 게르면 일반게르, 호텔에 묵는 날도 있다
    { names: ['볼간', '볼강', '불간'], ger: '일반게르' },
    { names: ['에르데네트', '에르데넷', '에르덴트', '에르덴넷'], inn: true },
    { names: ['무릉', '므릉'], inn: true },
    // 홉스굴에는 목조형 숙소도 있다 — 저장된 글이 목조 숙소면 그대로 적는다
    { names: ['홉스굴', '홉스골', '훕스골', '훕스굴', '흡스골', '흡수골'], ger: 'full' },
    // 고비사막은 바그가즈린촐로·이흐가즈린촐로만 일반게르
    { names: ['바그가즈', '바가가즈', '박가즈', '바가가자르', '이흐가즈', '이흐가자르'], ger: '일반게르' },
    { names: ['차강소브라가', '차간소브라가', '차강소브락', '차간소브락', '차강수와라가', '욜린암', '욜링암', '홍고린', '홍고링', '헝고린', '바양작', '바얀작', '바양자그', '옹기', '달란자드가드', '남고비', '고비사막'], ger: 'full' },
];

const AIRPORT = /공항|인천|출국|귀국/;
const CAPITAL = /울란바[타토]르/;
/** 일차 제목의 지명들(공항은 건너뛴다) */
const placeNames = (title?: string | null) => (title ?? '').split(/\s*(?:,|，|、|→|➝|▶|>|~|·|\/)\s*|\s+-\s+/).map(v => v.trim()).filter(v => v && !AIRPORT.test(v));
/** 그날 묵는 곳의 글 — 일차 제목의 마지막 지명 */
const lastPlace = (title?: string | null) => (placeNames(title).pop() ?? '').replace(/\s/g, '').toLowerCase();

/** 하룻밤의 숙소 종류. 묵지 않는 날과 알 수 없는 숙소는 빈칸 — 일정표와 카드가 같은 값을 쓰게 여기서만 정한다 */
export function nightStay({ name, type, title }: StayNight, packageType?: PackageType | null): string {
    const [n, t] = [(name ?? '').trim(), (type ?? '').trim()];
    if (!n || NO_STAY.test(n)) return '';
    const saved = stayKind(t, packageType) || stayKind(n, packageType) || otherKind(n);
    const where = lastPlace(title);
    const place = STAY_PLACES.find(({ names }) => names.some(word => where.includes(word)));
    if (/목조/.test(n + t)) return saved;
    if (place?.inn) return '3성급 호텔';
    // 4성급은 울란바타르 호텔뿐이다(2026-12-24 오너 확정). 등급을 듣지 못한 지역(볼간 등)의 호텔은 「호텔」로만 적는다
    if (saved.endsWith('호텔')) return where && !CAPITAL.test(where) ? '호텔' : saved;
    if (!place) return saved;
    if (place.ger === '일반게르') return '일반게르';
    return packageType === 'full' ? '고급게르' : saved;
}

/** 글에 적힌 호텔 등급을 그 밤의 등급으로 맞춘다 — 「호텔 체크인(3성급, 2인1실)」. 등급 없는 「호텔」이면 등급만 뺀다 */
export function stayText(text: string, kind: string): string {
    if (!kind.endsWith('호텔') || !/성급/.test(text)) return text;
    const star = kind.match(/^\d성급/)?.[0] ?? '';
    const next = text.replace(/\d(?:[.~-]\d)*\s*성급/g, star);
    return star ? next : next.replace(/\(\s*,\s*/g, '(').replace(/\s*,\s*\)/g, ')').replace(/\s*\(\s*\)/g, '').replace(/ {2,}/g, ' ').trim();
}
/** 숙소를 적은 일정 줄(체크인 등)만 등급을 맞춘다 */
export const stayItemText = (text: string, kind: string) => (/호텔|숙소|체크\s*인/.test(text) ? stayText(text, kind) : text);
/**
 * 일정 항목의 글을 그 밤의 숙소에 맞춘다. 체크인 항목의 설명이 다른 도시에 묵는 밤에도 「울란바타르 시내 호텔에서 …」로 저장돼 있으면
 * 묵는 곳의 이름으로 바꿔 보여 준다(2026-12-24). 저장된 글은 그대로 둔다.
 */
export function stayItem<T extends { title?: string; description?: string }>(item: T, kind: string, nightTitle?: string | null): T {
    const next = { ...item };
    if (item.title) next.title = stayItemText(item.title, kind);
    if (!item.description) return next;
    next.description = stayItemText(item.description, kind);
    const place = placeNames(nightTitle).pop();
    if (place && !CAPITAL.test(place) && /체크\s*인/.test(item.title ?? '')) next.description = next.description.replace(/울란바[타토]르(?=\s*(?:시내\s*)?(?:호텔|숙소))/g, place);
    return next;
}

/** 실제로 배정한 숙소의 종류 — 배정할 때 고른 등급 그대로다. 지역 기준은 등급을 적지 않은 배정에만 쓴다 */
export function assignedStay({ name, type, title }: StayNight, packageType?: PackageType | null): string {
    const grade = (type ?? '').trim();
    const star = grade.match(/([3-5])\s*성급/);
    if (star) return `${star[1]}성급 호텔`;
    if (/게르/.test(grade)) return LUXURY.test(grade) ? '고급게르' : STANDARD.test(grade) ? '일반게르' : otherKind(grade);
    return grade ? otherKind(grade) : nightStay({ name, type, title }, packageType);
}

/** 「고급게르 2인1실」「3성급 호텔」처럼 종류만 적은 이름 — 숙소를 알 수 있는 고유한 이름이 아니다 */
export const isStayKindName = (name: string) => !name
    .replace(/\([^)]*\)|（[^）]*）/g, m => (/[가-힣A-Za-z]/.test(m.replace(/인|실|성급|게르|호텔/g, '')) ? m : ''))
    .replace(/\d(?:[.~-]\d)*\s*(?:성급|인|실)|고급|일반|디럭스|럭셔리|프리미엄|스탠[다더]드|현대식|목조형?|여행자|시내|울란바[타토]르|게르|호텔|숙소|숙박|캠프장?|또는|or/gi, '')
    .replace(/[\s·,+/&()（）-]/g, '');

/** 묵는 밤의 숙소 종류를 한 줄로 — 고급·일반 게르가 섞이면 「고급게르 + 일반게르」, 호텔도 「4성급 호텔 + 3성급 호텔」(2026-12-24 오너 확정) */
export function stayLine(nights: StayNight[], packageType?: PackageType | null): string {
    const kinds = new Set(nights.map(night => nightStay(night, packageType)).filter(Boolean));
    const ger = ['고급게르', '일반게르'].filter(kind => kinds.has(kind)).join(' + ');
    const rest = [...kinds].filter(kind => kind !== '고급게르' && kind !== '일반게르');
    const starred = rest.filter(kind => /성급 호텔$/.test(kind)).sort().reverse();
    // 등급을 아는 호텔이 있으면 등급 없는 「호텔」은 따로 적지 않는다
    const hotels = starred.length ? starred.join(' + ') : kinds.has('호텔') ? '호텔' : '';
    return [hotels, ger, ...rest.filter(kind => !kind.endsWith('호텔'))].filter(Boolean).join(' · ');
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
