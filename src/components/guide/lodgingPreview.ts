/**
 * 여행 숙소 미리보기(/travel-guide/lodging) 자료 — 관리자 ‘가이드·숙소·차량 → 등록 정보’의 숙소(`/api/data/lodges`)와
 * 숙소 지역 목록(`/api/data/lodge_cats`)을 고객 화면용으로 묶는다. 공개 응답(`publicLodge`)만 읽고, 전화번호·운영 메모·출처는 보여 주지 않는다.
 */
import { displayDetails, lodgingPhotos, type LodgingRecord } from '../../utils/lodgingDisplay';
import { LODGE_ZONES, OTHER_LODGE_ZONE, lodgeGradeGroupOf, lodgeZoneOf, type LodgeGradeGroup } from '../../utils/lodgeZones';

export interface PreviewLodge {
    name: string;
    region: string;
    zone: string;
    /** 관리자에 적힌 등급 그대로(비면 '') */
    grade: string;
    gradeGroup: LodgeGradeGroup;
    /** 이 숙소에서 고를 수 있는 숙소 종류(한 캠프에 고급·일반 게르가 함께 있으면 둘 다) */
    types: LodgeGradeGroup[];
    photos: string[];
    intro: string;
    roomAmenities: string;
    sharedFacilities: string;
    address: string;
    tags: string[];
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

const TYPE_LABEL: Record<LodgeGradeGroup, string> = { 고급게르: '고급 게르', 일반게르: '일반 게르', 호텔: '호텔', 기타: '' };
const TYPE_ORDER: LodgeGradeGroup[] = ['고급게르', '일반게르', '호텔', '기타'];

/** 숙소 종류 하나의 화면 이름(‘고급게르’ → ‘고급 게르’, 기타는 관리자 등급 그대로) */
export const typeLabel = (type: LodgeGradeGroup, grade = '') => TYPE_LABEL[type] || grade || '숙소';

/** 화면에 쓰는 등급 이름. 종류가 여럿이면 ‘고급 게르 · 일반 게르’ */
export const gradeLabel = (l: Pick<PreviewLodge, 'grade' | 'gradeGroup'> & { types?: LodgeGradeGroup[] }) =>
    (l.types?.length ? l.types : [l.gradeGroup]).map((t) => typeLabel(t, l.grade)).join(' · ');

const LUX = /고급|디럭스|럭셔리|프리미엄|luxury|deluxe|premium/i;
const STD = /일반|스탠다드|스탠더드|기본|standard/i;
/**
 * 관리자 등급 칸(과 태그)에서 이 숙소의 숙소 종류를 모두 읽는다.
 * ‘고급게르, 일반게르’·‘고급/일반 게르’·‘고급·일반 게르’처럼 적거나 태그에 ‘고급게르’·‘일반게르’를 달면 두 종류로 본다.
 */
export function lodgeTypesOf(grade: string, tags: string[] = []): LodgeGradeGroup[] {
    const found = new Set<LodgeGradeGroup>();
    const parts = grade.split(/[,/·ㆍ&+\n]|및|그리고/).map((p) => p.trim()).filter(Boolean);
    const ger = /게르|ger\b|yurt/i.test(grade);
    for (const p of parts) {
        if (ger && !/게르|ger\b|yurt|호텔|hotel/i.test(p) && (LUX.test(p) || STD.test(p))) found.add(LUX.test(p) ? '고급게르' : '일반게르');
        else found.add(lodgeGradeGroupOf(p));
    }
    for (const t of tags) {
        const k = t.replace(/\s/g, '');
        if (/^(고급|디럭스|럭셔리|프리미엄)게르$/.test(k)) found.add('고급게르');
        if (/^(일반|스탠다드|스탠더드|기본)게르$/.test(k)) found.add('일반게르');
    }
    if (found.size > 1) found.delete('기타');
    if (!found.size) found.add(lodgeGradeGroupOf(grade));
    return TYPE_ORDER.filter((t) => found.has(t));
}

const ONLY_STANDARD = /차강\s*소브?르?가?\s*락|차강\s*소와르가|tsagaan\s*s[uo]v?[ae]?rga/i;
const MIDDLE_GOBI = /중고비|중앙\s*고비|바가\s*가즈|baga\s*gaz|dundgo[bv]i|middle\s*gobi/i;
/** 남고비 숙소인지(지역 묶음 ‘고비 · 남부’에서 중고비를 뺀 곳) */
export const isSouthGobi = (region: string) => lodgeZoneOf(region) === '고비 · 남부' && !MIDDLE_GOBI.test(region);
/**
 * 고객 화면의 게르 꼬리표(2026-12-14 오너 결정): 게르 캠프는 어느 지역이든 고급 게르·일반 게르를 모두 고를 수 있으므로
 * 두 꼬리표를 함께 단다. 단 남고비는 일반 게르로 계약한 캠프(관리자 등급에 고급 게르가 없는 곳)를 일반 게르로 두고,
 * 차강소브락은 늘 일반 게르뿐이다. 호텔·그 밖의 숙소는 등급 그대로.
 */
export function displayTypes(name: string, region: string, types: LodgeGradeGroup[]): LodgeGradeGroup[] {
    if (!types.some((t) => t === '고급게르' || t === '일반게르')) return types;
    if (ONLY_STANDARD.test(name) || ONLY_STANDARD.test(region)) return ['일반게르'];
    if (isSouthGobi(region) && !types.includes('고급게르')) return ['일반게르'];
    return ['고급게르', '일반게르'];
}

/** 등록 정보 한 덩어리(이름 → 숙소)를 고객용 목록으로. 지역 목록 순서 → 이름 순. */
export function previewLodges(data: unknown, cats: unknown): PreviewLodge[] {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
    const order = Array.isArray(cats) ? cats.map(text).filter(Boolean) : [];
    const rank = (region: string) => { const i = order.indexOf(region); return i < 0 ? order.length : i; };
    const list = Object.entries(data as Record<string, LodgingRecord>).flatMap(([key, raw]) => {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
        const name = text(raw.name) || text(key);
        if (!name) return [];
        const d = displayDetails(raw);
        const region = text(raw.region);
        const grade = text(raw.grade);
        const tags = text(raw.tags).split(/[,#\n]/).map((t) => t.trim()).filter(Boolean);
        const types = displayTypes(name, region, lodgeTypesOf(grade, tags));
        return [{
            name, region, zone: lodgeZoneOf(region), grade, gradeGroup: types[0], types,
            photos: lodgingPhotos(raw), intro: text(d.desc), roomAmenities: text(d.roomAmenities), sharedFacilities: text(d.sharedFacilities),
            address: text(d.address),
            tags,
        }];
    });
    return list.sort((a, b) => rank(a.region) - rank(b.region) || a.region.localeCompare(b.region, 'ko') || a.name.localeCompare(b.name, 'ko'));
}

export interface LodgeZoneGroup { title: string; count: number; regions: { name: string; count: number }[] }

/** 지역 묶음 탭(숙소가 있는 묶음만, 묶음 순서는 관리자 숙소 고르기와 같음) */
export function lodgeZoneGroups(lodges: PreviewLodge[]): LodgeZoneGroup[] {
    return [...LODGE_ZONES.map((z) => z.title), OTHER_LODGE_ZONE].flatMap((title) => {
        const inZone = lodges.filter((l) => l.zone === title);
        if (!inZone.length) return [];
        const regions: { name: string; count: number }[] = [];
        for (const l of inZone) {
            const name = l.region || '지역 미정';
            const r = regions.find((x) => x.name === name);
            if (r) r.count += 1; else regions.push({ name, count: 1 });
        }
        return [{ title, count: inZone.length, regions }];
    });
}


/** ‘게르 내부 시설’ 같은 줄을 낱말 목록으로(쉼표·가운뎃점·줄바꿈) */
export const facilityItems = (value: string) => value.split(/[,·ㆍ\n/]+/).map((s) => s.trim()).filter(Boolean);

/** 객실(게르) 비치품: 앞의 ‘(게르)’ 같은 괄호 표기는 설명으로 떼고, 나머지를 낱말 목록으로 */
export function amenityList(value: string): { note: string; items: string[] } {
    const m = value.trim().match(/^\(([^)]*)\)\s*/);
    const note = m ? m[1].trim() : '';
    return { note, items: facilityItems(m ? value.trim().slice(m[0].length) : value) };
}
