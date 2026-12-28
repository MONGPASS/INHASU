import type { AssignmentAccommodation, AssignmentSource, ContractPackageType } from '../../../utils/reservationAssignment';
import { NEW_LODGE_WORKFLOW, isLodgeBookingConfirmed, lodgeMailStatus, lodgeReservationStatus } from '../../../utils/lodgeBookingStatus';
import { ROOM_PLAN_OPTIONS, ROOM_SHARE_OPTIONS, packagePlanFromGrades, sheetAreaFor, type PackagePlan } from '../../../utils/accommodationSheet';
import { occupancyValue, packageGrade, perRoomOf, roomRule, roomsNeeded } from '../../../utils/lodgeGrade';
import { scheduleStayRegion, type AccommodationSchedule } from '../../../utils/accommodationSchedule';
import { toTourDateKey } from '../../../utils/formatDate';
import type { RegisteredLodge } from '../../../utils/registeredAssignmentResources';

/**
 * 숙소 배정 계산 — 표로 보기(LodgeAssignBoard)와 배정 보드(LodgeAssignQueue)가 같은 계산을 쓴다.
 * 숙박일 상태·계약 일정 지역 불러오기·패키지 판단은 여기 한 곳에서 정한다.
 */
export type LodgePatch = Partial<AssignmentAccommodation['accommodation']>;
/** none 미배정 · sel 배정(요청 전) · req 진행 중(요청 메일을 보내고 답을 기다림) · ok 배정 완료(숙소가 확정) */
export type NightState = 'none' | 'sel' | 'req' | 'ok';

/** 시트·보드에 필요한 예약 정보만 받는다(페이지의 Reservation과 호환). */
export interface LodgeBoardTour {
    id: string; bookingId: string; source: AssignmentSource; customerName?: string; startDate?: string; endDate?: string;
    travelers?: number; assignmentCategory?: string; reservationNumber?: string | null;
    /** 예약에 붙인 고객 이름(통합 예약 목록과 같다). 비어 있으면 서버가 계약 서명자·여행자 이름을 넣는다. */
    leadName?: string;
    /** 예약 이름과 다른 계약 서명자·대표 여행자 이름 — 찾기에만 쓴다. */
    otherNames?: string[];
    /** 고객이 고른 패키지(서버 계산). 숙박 등급을 고르면 그 등급으로 다시 판단한다. */
    packagePlan?: PackagePlan | null;
    contractPackageType?: ContractPackageType;
    /** 계약 일정 — 숙박일마다 지역을 불러온다 */
    schedule?: AccommodationSchedule;
}

/** 숙박일 상태: 숙소 없음 → 미배정, 미발송·배정X·취소완료 → 요청 전, 확정 계열 → 배정 완료, 나머지 → 진행 중 */
export const nightStateOf = (acc: LodgePatch | undefined): NightState => {
    if (!acc?.name?.trim()) return 'none';
    const status = lodgeReservationStatus(acc.bookingStatus);
    if (isLodgeBookingConfirmed(status)) return 'ok';
    if (status === '배정X' || status === '취소완료') return 'sel';
    return status || !['발송전', '배정X'].includes(lodgeMailStatus(acc)) ? 'req' : 'sel';
};

/** 숙소 선택 해제(직접 입력으로 바꿀 때도 이전 숙소 정보를 지운다). 수배는 새로 시작한다. */
export const CLEAR_LODGE: LodgePatch = { id: undefined, name: '', images: [], description: '', facilities: [], address: '', roomAmenities: [], sharedFacilities: [], ...NEW_LODGE_WORKFLOW };

const pad = (n: number) => String(n).padStart(2, '0');
export const dateKeyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dateOnly = (value?: string) => { const k = value ? toTourDateKey(value) : ''; return /^\d{4}-\d{2}-\d{2}$/.test(k) ? k : ''; };
export const dotted = (k: string) => k ? `${k.slice(0, 4)}.${Number(k.slice(5, 7))}.${k.slice(8, 10)}` : '-';
export const tourNameOf = (t: { leadName?: string; customerName?: string }) => t.leadName?.trim() || t.customerName || '-';
/** 찾기에 쓰는 이름 전부(예약 이름 + 계약 서명자·대표 여행자) */
export const tourSearchNames = (t: { leadName?: string; customerName?: string; otherNames?: string[] }) => [t.leadName, t.customerName, ...(t.otherNames || [])].filter(Boolean).join(' ');
export const withCurrent = (options: readonly string[], current?: string) => current && !options.includes(current) ? [current, ...options] : [...options];
export const sameText = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

export interface LodgeModelNight {
    night: AssignmentAccommodation; index: number; acc: LodgePatch; date: string; area: string; fromPlan: boolean; state: NightState;
    /** 보여 줄 등급: 고른 등급 → (숙소를 정하기 전이면) 풀패키지 기준 등급 */
    grade: string;
    /** 풀패키지 예약에서 이 지역의 등급. 풀패키지가 아니거나 정할 수 없으면 빈칸 */
    planGrade: string;
    /** 지금 보이는 등급이 풀패키지 기준으로 저절로 들어온 값인지. 저장된 값이 아니라서 패키지·지역을 바꾸면 함께 바뀐다 */
    gradeFromPlan: boolean;
    travelers?: number;
    /** 기준 1실 인원(호텔 2 · 게르 4, 배정 구분이 N인1실이면 N). 정할 수 없으면 null */
    autoPerRoom: number | null;
    /** 보여 줄 1실 인원(저장 표기): 고른 값 → 기준 */
    occupancy: string;
    occupancyFromRule: boolean;
    /** 인원 ÷ 보이는 1실 인원. 정할 수 없으면 null */
    autoRooms: number | null;
    /** 보여 줄 방수: 적은 방수 → 계산한 방수 */
    rooms: number | null;
    roomsFromRule: boolean;
}
export interface LodgeModel<T extends LodgeBoardTour = LodgeBoardTour> {
    tour: T;
    rows: AssignmentAccommodation[];
    nights: LodgeModelNight[];
    /** 지역이 비어 있는 숙박일(행 번호)에 함께 저장할 계약 일정 지역 */
    fill: Record<number, string>;
    /** 시트의 예약 상태(미배정이 하나라도 있으면 none, 모두 확정이면 ok, 나머지 req) */
    bs: NightState;
    start: string; end: string;
    plan: PackagePlan | null;
    /** 계약 일정상 숙박 수 — 이보다 뒤에 추가한 숙박만 지울 수 있다 */
    planned: number;
}

/**
 * 예약의 패키지: 계약 패키지 → 배정한 숙박 등급 → 고객이 고른 패키지.
 * 풀패키지도 에르데네트 3성급·신이데르 일반 게르처럼 정해진 등급이 있으므로, 그 등급에 묵는 밤은 혼합·실속으로 세지 않는다.
 */
function tourPlanOf(tour: LodgeBoardTour, grades: Array<string | undefined>, fullGrades: string[]): PackagePlan | null {
    if (tour.contractPackageType) return tour.contractPackageType;
    if (tour.packagePlan === 'full' && [null, 'full'].includes(packagePlanFromGrades(grades.filter((grade, index) => grade !== fullGrades[index])))) return 'full';
    return packagePlanFromGrades(grades) || tour.packagePlan || null;
}

export const shareLabel = (occupancy: string) => ROOM_PLAN_OPTIONS.find(o => o.value === occupancy)?.label || occupancy;
/** 1실 인원 고르기: 1~4인1실. 기준과 다르게 골랐으면 기준으로 되돌리는 줄을 앞에 둔다 */
export function shareOptions(n: Pick<LodgeModelNight, 'occupancy' | 'autoPerRoom'>) {
    const rule = occupancyValue(n.autoPerRoom);
    return [...(n.occupancy !== rule ? [{ value: '', label: rule ? `기준대로 (${shareLabel(rule)})` : '미정' }] : rule ? [] : [{ value: '', label: '미정' }]),
        ...(n.occupancy && !ROOM_SHARE_OPTIONS.some(o => o.value === n.occupancy) ? [{ value: n.occupancy, label: shareLabel(n.occupancy) }] : []), ...ROOM_SHARE_OPTIONS];
}
/** 저장된 방수(빈칸이면 null) */
const chosenRooms = (acc: LodgePatch) => Number(acc.roomCount) > 0 ? Number(acc.roomCount) : null;
/** 저장된 1실 인원. 숫자를 읽을 수 있으면 같은 표기로 맞춘다 */
const storedOccupancy = (acc: LodgePatch) => { const text = String(acc.occupancy ?? '').trim(); return occupancyValue(perRoomOf(text)) || text; };
/**
 * 숙박일을 고칠 때 1실 인원과 방수를 함께 맞춘다. 숙소를 정한 밤에는 보이던 기준 값을 함께 저장하고, 숙소를 비우면 기준 값은 지운다(다시 저절로 계산).
 * 관리자가 기준과 다르게 고른 1실 인원·방수는 숙소나 등급을 바꿔도 그대로 두고, 1실 인원을 다시 고르면 방수를 새로 계산한다.
 */
export function withRoomRule(n: Pick<LodgeModelNight, 'acc' | 'travelers' | 'autoPerRoom' | 'autoRooms'>, patch: LodgePatch): LodgePatch {
    // 등록 숙소를 고른 변경(id가 있음)에 딸려 온 1실 인원·방수는 관리자가 고른 값이 아니다.
    const picksLodge = Object.hasOwn(patch, 'id'), picks = (key: string) => !picksLodge && Object.hasOwn(patch, key);
    const next = { ...n.acc, ...patch }, named = !!next.name?.trim(), rule = roomRule(next.type, next.assignType);
    const before = storedOccupancy(n.acc), ruled = !before || before === occupancyValue(n.autoPerRoom);
    const occupancy = picks('occupancy') ? storedOccupancy(patch) || (named ? occupancyValue(rule) : '')
        : !ruled ? n.acc.occupancy : named ? occupancyValue(rule) || storedOccupancy(next) : '';
    const count = named ? roomsNeeded(n.travelers, perRoomOf(occupancy)) : null, rooms = chosenRooms(n.acc);
    const roomCount = picks('roomCount') ? patch.roomCount ?? count : picks('occupancy') || rooms === null || rooms === n.autoRooms ? count : rooms;
    return { ...patch, ...(occupancy !== (next.occupancy ?? '') ? { occupancy } : {}), ...(roomCount !== (next.roomCount ?? null) ? { roomCount } : {}) };
}

/**
 * 숙소를 비우거나(name 없음) 직접 적을 때의 값. 등록 숙소를 골라 따라온 등급은 그 숙소와 함께 지우고, 관리자가 고른 등급은 둔다.
 * 직접 적은 숙소에는 보이던 풀패키지 등급을 함께 저장한다(숙소를 정한 뒤에는 저절로 바뀌지 않게).
 */
export function releaseLodgePatch(n: Pick<LodgeModelNight, 'acc' | 'planGrade'>, lodges: Array<Pick<RegisteredLodge, 'id' | 'type'>>, name = ''): LodgePatch {
    if (!n.planGrade) return { ...CLEAR_LODGE, name };
    const fromLodge = !!n.acc.id && lodges.some(l => l.id === n.acc.id && l.type === n.acc.type);
    const chosen = fromLodge ? undefined : n.acc.type;
    if (!name.trim()) return { ...CLEAR_LODGE, name, type: chosen === n.planGrade ? undefined : chosen };
    // 이미 직접 적은 숙소의 이름만 고칠 때는 등급을 건드리지 않는다.
    const typing = !n.acc.id && !!n.acc.name?.trim();
    return { ...CLEAR_LODGE, name, type: chosen || (typing ? undefined : n.planGrade) };
}

export function buildLodgeModel<T extends LodgeBoardTour>(tour: T, options: {
    rows: AssignmentAccommodation[]; planned: number; clearedAreas: Set<string>; lodgeRegions: string[];
}): LodgeModel<T> {
    const { rows, planned: plannedCount, clearedAreas, lodgeRegions } = options;
    const storedAreaOf = (acc: LodgePatch) => (typeof acc.region === 'string' && acc.region) || acc.location || '';
    // 저장된 지역 → (관리자가 비우지 않았으면) 계약 일정의 그날 지역을 시트 지명으로. 한 칸이라도 고치면 함께 저장한다.
    const planned = rows.map((night, index) => {
        const d = tour.schedule?.days?.find(item => item.day === night.day);
        return !storedAreaOf(night.accommodation || {}) && !clearedAreas.has(`${tour.id}:${index}`) && d ? sheetAreaFor(scheduleStayRegion(d, lodgeRegions, tour.schedule?.source)) : '';
    });
    const fill = Object.fromEntries(planned.map((area, index) => [index, area]).filter(([, area]) => area)) as Record<number, string>;
    const areas = rows.map((night, index) => storedAreaOf(night.accommodation || {}) || planned[index]);
    const fullGrades = rows.map((night, index) => {
        const d = tour.schedule?.days?.find(item => item.day === night.day);
        // 지역을 일정과 다르게 바꾼 숙박일에는 일정의 숙소 글을 쓰지 않는다.
        const sameArea = !!d && sheetAreaFor(scheduleStayRegion(d, lodgeRegions, tour.schedule?.source)) === sheetAreaFor(areas[index]);
        return packageGrade(areas[index], sameArea ? d.stay : undefined, 'full');
    });
    const plan = tourPlanOf(tour, rows.map(n => n.accommodation?.type), fullGrades);
    const isFull = plan === 'full' && (tour.contractPackageType || tour.packagePlan) === 'full';
    const nights = rows.map((night, index) => {
        const acc = night.accommodation || {}, stored = storedAreaOf(acc), planGrade = isFull ? fullGrades[index] : '';
        const gradeFromPlan = !acc.type && !acc.name?.trim() && !!planGrade;
        const grade = acc.type || (gradeFromPlan ? planGrade : ''), autoPerRoom = roomRule(grade, acc.assignType), ownOccupancy = storedOccupancy(acc);
        const autoRooms = roomsNeeded(tour.travelers, ownOccupancy ? perRoomOf(ownOccupancy) : autoPerRoom), chosen = chosenRooms(acc);
        return { night, index, acc, date: dateOnly(night.date), area: areas[index], fromPlan: !stored && !!planned[index], state: nightStateOf(acc), grade, planGrade, gradeFromPlan,
            travelers: tour.travelers, autoPerRoom, occupancy: ownOccupancy || occupancyValue(autoPerRoom), occupancyFromRule: !ownOccupancy && !!autoPerRoom,
            autoRooms, rooms: chosen ?? autoRooms, roomsFromRule: chosen === null && autoRooms !== null };
    });
    const states = nights.map(n => n.state);
    const bs: NightState = states.some(s => s === 'none') ? 'none' : states.some(s => s !== 'ok') ? 'req' : 'ok';
    return { tour, rows, nights, fill, bs, start: dateOnly(tour.startDate), end: dateOnly(tour.endDate), plan, planned: plannedCount };
}

/**
 * 배정 보드의 예약 상태 — 가장 덜 된 숙박을 따른다.
 * 미배정 숙박이 있으면 미배정, 요청 전 숙박이 있으면 배정(요청 메일을 보낼 차례), 답을 기다리는 숙박이 있으면 진행 중, 모두 확정이면 배정 완료.
 * 숙박일이 하나도 없으면(기간 확인 필요) 미배정으로 둔다.
 */
export const tourStateOf = (nights: Array<{ state: NightState }>): NightState => {
    if (!nights.length || nights.some(n => n.state === 'none')) return 'none';
    if (nights.some(n => n.state === 'sel')) return 'sel';
    if (nights.some(n => n.state === 'req')) return 'req';
    return 'ok';
};

/** 숙소 연락 단계: 숙소 배정 → 1메일 → 2메일 → 3메일. 끝낸 단계 수(0~4)를 센다. */
export const LODGE_CONTACT_STEPS = ['숙소 배정', '1메일', '2메일', '3메일'] as const;
const MAIL_DONE: Record<string, number> = { '1메일완료': 1, '2메일완료': 2, '3메일완료': 3 };
export const contactStepsDone = (acc: LodgePatch) => acc.name?.trim() ? 1 + (MAIL_DONE[lodgeMailStatus(acc)] || 0) : 0;
/** 다음에 표시할 메일 회차(발송전 → 1메일완료 …). 끝났거나 배정X면 null. */
export const nextMailStage = (acc: LodgePatch): string | null => {
    const mail = lodgeMailStatus(acc);
    if (mail === '배정X') return null;
    const done = MAIL_DONE[mail] || 0;
    return done >= 3 ? null : `${done + 1}메일완료`;
};

/** 출발까지 남은 일수(오늘 기준, 날짜를 모르면 null) */
export const daysUntil = (dateKey: string, today = new Date()) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
    return Math.round((Date.parse(`${dateKey}T00:00:00Z`) - Date.parse(`${dateKeyOf(today)}T00:00:00Z`)) / 86400000);
};

/** 숙소 고르기: 등록 숙소의 지역(지역이 없으면 ‘지역 미정’) */
export const NO_LODGE_REGION = '지역 미정';
export const lodgeRegionOf = (l: Pick<RegisteredLodge, 'region' | 'location'>) => (l.region || l.location || '').trim() || NO_LODGE_REGION;
const squash = (value: string) => value.toLowerCase().replace(/\s+/g, '');
/** 숙소 고르기 검색: 이름·지역·등급·주소 어디에 있어도 찾는다(대소문자·띄어쓰기 무시) */
export const lodgeMatches = (l: Pick<RegisteredLodge, 'name' | 'region' | 'location' | 'type' | 'address'>, query: string) => {
    const q = squash(query);
    return !q || squash([l.name, l.region, l.location, l.type, l.address].filter(Boolean).join(' ')).includes(q);
};

// 지역 묶음·등급 묶음은 고객 화면(여행 숙소 미리보기)도 함께 쓴다.
export { LODGE_ZONES, OTHER_LODGE_ZONE, lodgeZoneOf, LODGE_GRADE_GROUPS, lodgeGradeGroupOf, type LodgeGradeGroup } from '../../../utils/lodgeZones';
