import type { PackageType } from '../types/product';
import { NO_STAY, nightStay } from './tourStay.ts';
import { sheetAreaFor } from './accommodationSheet.ts';
import { MAX_ROOMS_PER_NIGHT } from './reservationAssignment.ts';

/**
 * 숙소 배정의 등급을 패키지와 묵는 지역에서 정한다(2026-12-28 오너 요청: 풀패키지면 4성급 호텔·고급 게르 등이 저절로 들어오게).
 * 지역마다 어떤 숙소인지는 상품 카드·일정표와 같은 규칙(utils/tourStay의 nightStay) 하나로 정한다 — 규칙을 여기에 다시 적지 말 것.
 * 여기에는 시트 표기(지명·등급)를 그 규칙의 말로 바꾸는 표와, 일정에 숙소 글이 없을 때의 기본 숙소만 둔다.
 */
const AREA_PLACES: Record<string, string> = {
    UB: '울란바타르', Terelj: '테를지', Hustai: '후스타이', 'Elsen tasarkhai': '미니사막', Kharkhorin: '하르허린', 'Orkhon hurhree': '오르홍 폭포',
    UgiiNuur: '어기호수', Tsenher: '쳉헤르', Tsagaannuur: '차강노르', 'Shine-Eder': '신이데르', Bulgan: '볼간', Erdenet: '에르데네트', Moron: '무릉', Huvsgul: '홉스굴',
    'Baga gazriin chuluu': '바가가즈린촐로', Tsagaansuvarga: '차강소브라가', Bayanzag: '바양작', 'Khongoriin els': '홍고린엘스', 'Yoliin am': '욜린암',
};
/** 규칙의 숙소 종류 → 시트의 등급(LODGE_GRADE_OPTIONS). 없는 종류(등급을 모르는 「호텔」 등)는 고르지 않은 채로 둔다 */
const KIND_GRADES: Record<string, string> = {
    고급게르: '고급 게르', 일반게르: '일반 게르', '5성급 호텔': '5성급 호텔', '4성급 호텔': '4성급호텔', '3성급 호텔': '3성급 호텔', '목조형 숙소': '목조하우스', 게스트하우스: '게스트하우스',
};

/** 일정에 숙소 글이 없을 때: 울란바타르는 호텔, 쳉헤르 온천은 일반게르(2026-12-28 오너), 그 밖은 패키지에 맞는 게르 */
const defaultStay = (place: string) => /울란바[타토]르/.test(place) ? '호텔' : /[쳉챙첸]헤르/.test(place) ? '일반게르' : '일반/고급게르';

/**
 * 그날의 등급. area는 숙소지역(시트 지명이나 저장된 지역), stay는 계약 일정의 그날 숙소 글(같은 지역일 때만 넘긴다).
 * 지역을 모르거나 묵지 않는 날, 등급을 정할 수 없는 숙소는 빈칸이다.
 */
export function packageGrade(area: string, stay: { name?: string; type?: string } | undefined, packageType: PackageType): string {
    const key = sheetAreaFor(area);
    if (!key) return '';
    const title = AREA_PLACES[key] ?? key;
    const name = (stay?.name ?? '').trim();
    if (name && NO_STAY.test(name)) return '';
    const kind = (name && nightStay({ name, type: stay?.type, title }, packageType)) || '';
    // 숙소 이름만 있거나 「로컬 게르」처럼 등급을 알 수 없으면 그 지역의 기본 숙소로 본다(현대식게르는 따로 있는 종류라 비워 둔다)
    const unknown = !kind || (kind.endsWith('게르') && !KIND_GRADES[kind] && kind !== '현대식게르');
    return KIND_GRADES[!unknown ? kind : nightStay({ name: defaultStay(title), title }, packageType)] ?? '';
}

/** 저장된 1실 인원(「4 хүн/өрөө」·「2인실」)에서 사람 수. 읽을 수 없으면 null */
export const perRoomOf = (occupancy: unknown) => Number(/^\s*(\d+)\s*(?:хүн|인)/.exec(String(occupancy ?? ''))?.[1]) || null;
/** 1실 인원의 저장 값(기존 데이터와 같은 표기) */
export const occupancyValue = (perRoom: number | null) => perRoom ? `${perRoom} хүн/өрөө` : '';
/** 1실 인원 기준(2026-12-28 오너): 배정 구분이 「3인1실」이면 그 구성, 아니면 호텔은 2인 1실·게르는 4인 1실. 이용하지 않거나 다른 숙소면 정하지 않는다 */
export function roomRule(grade: string | undefined, assignType?: string): number | null {
    if (/^이용x/.test(assignType ?? '')) return null;
    return perRoomOf(assignType) ?? (/호텔/.test(grade ?? '') ? 2 : /게르/.test(grade ?? '') ? 4 : null);
}
/** 인원에 필요한 방수. 인원·1실 인원을 모르거나 한 박에 적을 수 있는 방수를 넘으면 null */
export function roomsNeeded(travelers: number | undefined, perRoom: number | null): number | null {
    const count = travelers && perRoom ? Math.ceil(travelers / perRoom) : 0;
    return count >= 1 && count <= MAX_ROOMS_PER_NIGHT ? count : null;
}
