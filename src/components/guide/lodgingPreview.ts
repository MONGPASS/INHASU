/**
 * 여행 숙소 미리보기(/travel-guide/lodging) 자료 — 관리자 ‘가이드·숙소·차량 → 등록 정보’의 숙소(`/api/data/lodges`)와
 * 숙소 지역 목록(`/api/data/lodge_cats`)을 고객 화면용으로 묶는다. 공개 응답(`publicLodge`)만 읽고, 전화번호·운영 메모·출처는 보여 주지 않는다.
 */
import { displayDetails, lodgingPhotos, type LodgingRecord } from '../../utils/lodgingDisplay';
import { lodgeGradeGroupOf, lodgeZoneOf, type LodgeGradeGroup } from '../../utils/lodgeZones';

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
    /** 관리자에 적힌 지역 그대로(‘중앙몽골’처럼 넓은 이름이면 화면의 region은 정확한 지역명으로 바뀐다) */
    adminRegion: string;
}

/** ‘중앙몽골’·‘중부’처럼 넓게만 적힌 지역 */
const BROAD_REGION = /^(중앙\s*몽골|중부|중부\s*몽골|central(\s*mongolia)?)$/i;
/**
 * 고객 화면의 지역 분류(2026-12-14 오너 요청): 구 홈페이지(mongoliasky.co.kr)의 여행지 이름 기준으로 한 줄만 나눈다(세부 분류 없음).
 * 구 홈페이지 메뉴 ‘몽골여행 전체’의 중부 투어 · 고비 사막 · 훕스골 호수에 울란바타르 시내 호텔 칸을 더했다.
 */
export const OLD_SITE_REGIONS = ['울란바타르', '중부', '고비 사막', '훕스골 호수'] as const;
export const OTHER_REGION = '그 밖의 지역';
export function oldSiteRegionOf(area: string): string {
    const zone = lodgeZoneOf(area);
    if (zone === '울란바타르 · 근교') return /테를지|terelj|호스타이|후스타이|hustai|khustai/i.test(area) ? '중부' : '울란바타르';
    if (zone === '중부') return '중부';
    if (zone === '고비 · 남부') return '고비 사막';
    if (zone === '북부') return '훕스골 호수';
    return OTHER_REGION;
}

/** 정확한 지역명과 찾는 낱말(숙소 이름 → 태그 → 주소 → 소개 순서로 처음 걸리는 것) */
const EXACT_AREAS: ReadonlyArray<[string, RegExp]> = [
    ['테를지', /테를지|terelj/i],
    ['호스타이', /호스타이|후스타이|hustai|khustai/i],
    ['엘승타사르해', /엘승\s*타사르해|엘승|미니\s*사막|elsen\s*tasarkhai|elsen|mini\s*gobi|미니\s*고비/i],
    ['하르호린', /하르호린|하라호름|카라코룸|kharkhorin|karakorum|에르덴\s*조|erdene\s*zuu/i],
    ['쳉헤르', /쳉헤르|챙헤르|tsenkher|tsenher|tsenkh/i],
    ['오르홍 폭포', /오르홍|orkhon/i],
    ['어기 호수', /어기\s*(호수|누르)|어기|ugii|ogii/i],
    ['쳉헤르', /온천|hot\s*spring/i],
    ['테르힝 차강 호수', /테르힝|terkhiin|차강\s*호수/i],
    ['체체를렉', /체체를렉|tsetserleg/i],
];

/**
 * 고객 화면에 보이는 지역(2026-12-14 오너 요청): 관리자 지역이 ‘중앙몽골’처럼 넓으면 숙소 이름·태그·주소·소개에서
 * 정확한 지역명을 찾아 쓴다. 찾지 못하면 관리자 지역 그대로 둔다. 관리자 자료는 바꾸지 않는다.
 */
export function exactAreaOf(region: string, ...texts: string[]): string {
    if (!BROAD_REGION.test(region.trim())) return region;
    for (const t of texts) {
        if (!t) continue;
        const hit = EXACT_AREAS.find(([, re]) => re.test(t));
        if (hit) return hit[0];
    }
    return region;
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
    const zoneRank = (z: string) => { const i = (OLD_SITE_REGIONS as readonly string[]).indexOf(z); return i < 0 ? OLD_SITE_REGIONS.length : i; };
    const rank = (region: string) => { const i = order.indexOf(region); return i < 0 ? order.length : i; };
    const list = Object.entries(data as Record<string, LodgingRecord>).flatMap(([key, raw]) => {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
        const name = text(raw.name) || text(key);
        if (!name) return [];
        const d = displayDetails(raw);
        const adminRegion = text(raw.region);
        const grade = text(raw.grade);
        const tags = text(raw.tags).split(/[,#\n]/).map((t) => t.trim()).filter(Boolean);
        const region = exactAreaOf(adminRegion, name, tags.join(' '), text(d.address), text(d.desc));
        const types = displayTypes(name, region, lodgeTypesOf(grade, tags));
        return [{
            name, region, zone: oldSiteRegionOf(region), grade, gradeGroup: types[0], types,
            photos: lodgingPhotos(raw), intro: text(d.desc), roomAmenities: text(d.roomAmenities), sharedFacilities: text(d.sharedFacilities),
            address: text(d.address),
            tags, adminRegion,
        }];
    });
    return list.sort((a, b) => zoneRank(a.zone) - zoneRank(b.zone) || rank(a.adminRegion) - rank(b.adminRegion) || a.region.localeCompare(b.region, 'ko') || a.name.localeCompare(b.name, 'ko'));
}

export interface LodgeZoneGroup { title: string; count: number }

/** 지역 탭(구 홈페이지 지역 이름 순서, 숙소가 있는 곳만) */
export function lodgeZoneGroups(lodges: PreviewLodge[]): LodgeZoneGroup[] {
    return [...OLD_SITE_REGIONS, OTHER_REGION].flatMap((title) => {
        const count = lodges.filter((l) => l.zone === title).length;
        return count ? [{ title, count }] : [];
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
