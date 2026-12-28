/**
 * 여행자 정보 작성란 — 몇 칸이고 누구 칸인지. 관리자 예약 편집기·고객 입력 화면·계약서 서명·고객 현황이 함께 쓴다.
 * - 칸 수는 지금 예약 인원을 따른다(계약 뒤 인원이 늘면 빈 칸이 생긴다).
 * - 관리자가 칸을 직접 넣거나 빼면 그 수를 쓰고(booking.travelerSlots), 그 뒤 예약 인원이 바뀌면 다시 인원을 따른다.
 * - 이미 적힌 여행자는 인원이 줄어도 저절로 빠지지 않는다. 관리자가 빼야 빠진다.
 */
type Json = Record<string, any>;
export interface TravelerSlot { type: string; traveler: Json | null }

const TYPES = ['성인', '아동', '유아'];
const MAX_SLOTS = 60;

export function travelerTypes(counts: Json | null | undefined = {}): string[] {
    const people = [counts?.adult, counts?.child, counts?.infant];
    return TYPES.flatMap((type, i) => Array.from({ length: Math.max(0, Math.min(30, Math.floor(Number(people[i])) || 0)) }, () => type));
}

/** 이름·여권명·연락처·여권번호 가운데 하나라도 적힌 여행자(저장할 때 남기는 기준과 같다) */
export const isFilledTraveler = (t: any): boolean => !!t && ['nameKo', 'passportName', 'phone', 'passportNo'].some(key => String(t[key] || '').trim());

const peopleKey = (rec: Json) => ['adult', 'child', 'infant'].map(key => Math.max(0, Number(rec?.[key]) || 0)).join('-');

export function travelerSlots(rec: Json | null | undefined, booking: Json | null | undefined = rec?.booking): TravelerSlot[] {
    const record = rec || {}, manual = booking?.travelerSlots;
    const byHand = manual && manual.people === peopleKey(record) && Array.isArray(manual.types) && manual.types.length > 0;
    const wanted: string[] = byHand ? manual.types.slice(0, MAX_SLOTS).map((type: unknown) => TYPES.includes(String(type)) ? String(type) : '성인') : travelerTypes(record);
    const filled: Json[] = (Array.isArray(booking?.travelers) ? booking.travelers : []).filter(isFilledTraveler);
    // 적힌 여행자는 저장된 순서대로 두고, 모자란 만큼 빈 칸을 뒤에 붙인다
    const rest = wanted.slice();
    filled.forEach(t => { const at = rest.indexOf(t.type || '성인'); if (at >= 0) rest.splice(at, 1); });
    return [...filled.map(traveler => ({ type: String(traveler.type || '성인'), traveler })),
        ...rest.slice(0, Math.max(0, wanted.length - filled.length)).map(type => ({ type, traveler: null }))];
}

/** 관리자가 칸을 넣거나 뺀 뒤의 예약. 예약 인원과 같아지면 기록을 지워 다시 인원을 따른다. */
export function withTravelerSlots(rec: Json, booking: Json, types: string[]): Json {
    const { travelerSlots: _previous, ...rest } = booking;
    const same = types.slice().sort().join() === travelerTypes(rec).sort().join();
    return same ? rest : { ...rest, travelerSlots: { people: peopleKey(rec), types } };
}
