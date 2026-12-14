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
    photos: string[];
    intro: string;
    roomAmenities: string;
    sharedFacilities: string;
    address: string;
    tags: string[];
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** 화면에 쓰는 등급 이름(‘고급게르’ → ‘고급 게르’) */
export const gradeLabel = (l: Pick<PreviewLodge, 'grade' | 'gradeGroup'>) => {
    if (l.gradeGroup === '고급게르') return '고급 게르';
    if (l.gradeGroup === '일반게르') return '일반 게르';
    if (l.gradeGroup === '호텔') return '호텔';
    return l.grade || '숙소';
};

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
        return [{
            name, region, zone: lodgeZoneOf(region), grade, gradeGroup: lodgeGradeGroupOf(grade),
            photos: lodgingPhotos(raw), intro: text(d.desc), roomAmenities: text(d.roomAmenities), sharedFacilities: text(d.sharedFacilities),
            address: text(d.address),
            tags: text(raw.tags).split(/[,#\n]/).map((t) => t.trim()).filter(Boolean),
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
