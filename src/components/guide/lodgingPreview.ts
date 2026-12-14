/**
 * 여행 숙소 미리보기(/travel-guide/lodging) 자료 — 관리자 ‘가이드·숙소·차량 → 등록 정보’의 숙소(`/api/data/lodges`)와
 * 숙소 지역 목록(`/api/data/lodge_cats`)을 고객 화면용으로 묶는다. 공개 응답(`publicLodge`)만 읽고, 전화번호·운영 메모·출처는 보여 주지 않는다.
 */
import { displayDetails, lodgingPhotos, type LodgingRecord } from '../../utils/lodgingDisplay';
import { lodgeGradeGroupOf, type LodgeGradeGroup } from '../../utils/lodgeZones';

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

/**
 * 고객 화면의 지역 탭(2026-12-14 오너 결정): 구 홈페이지(mongoliasky.co.kr) 숙소 게시판의 탭 그대로, 이 순서로 한 줄.
 * 큰 묶음(중부·남고비)은 만들지 않는다. 숙소마다 관리자 지역 → 이름 → 태그 → 주소 → 소개 순서로 찾아 처음 걸리는 탭에 넣는다.
 */
export const LODGE_TABS: ReadonlyArray<{ title: string; area: string; re: RegExp }> = [
    { title: '울란바타르 숙소', area: '울란바타르', re: /울란바타르|울란바토르|ulaan\s*baatar|ulan\s*bator/i },
    { title: '테를지 국립 공원 숙소', area: '테를지 국립 공원', re: /테를지|테렐지|terelj/i },
    { title: '미니사막 숙소', area: '미니사막', re: /미니\s*사막|미니\s*고비|엘승|elsen|mini\s*(gobi|desert)/i },
    { title: '하르허링 숙소', area: '하르허링', re: /하르허링|하르호린|하라호름|카라코룸|kharkhorin|karakorum|에르덴\s*조|erdene\s*zuu/i },
    { title: '쳉헤르 온천 숙소', area: '쳉헤르 온천', re: /쳉헤르|챙헤르|tsenkher|tsenher|온천|hot\s*spring/i },
    { title: '어르헝 폭포 숙소', area: '어르헝 폭포', re: /어르헝|오르홍|orkhon|울란\s*츠트갈랑|ulaan\s*tsutgalan/i },
    { title: '호스타이 국립 공원 숙소', area: '호스타이 국립 공원', re: /호스타이|후스타이|hustai|khustai/i },
    { title: '우기 호수 숙소', area: '우기 호수', re: /우기\s*(호수|누르)|어기\s*(호수|누르)|^우기$|^어기$|ugii|ogii\s*(lake|nuur)/i },
    { title: '차간소브락 숙소', area: '차간소브락', re: /차[간강]\s*소[브와]?[르]?[가]?\s*락|차강\s*소와르가|tsagaan\s*s[uo]v?[ae]?rga/i },
    { title: '바양작 숙소', area: '바양작', re: /바양\s*작|bayan\s*zag/i },
    { title: '욜린암 숙소', area: '욜린암', re: /욜[린링]\s*암|yol(yn|iin)?\s*am\b/i },
    { title: '홍고린 엘스 숙소', area: '홍고린 엘스', re: /홍고[린르]\s*엘스|khongor|hongor/i },
    { title: '바그가즈린촐로 숙소', area: '바그가즈린촐로', re: /바[그가]\s*가즈|baga\s*gaz/i },
    { title: '옹기 사원 숙소', area: '옹기 사원', re: /옹기|ongi/i },
    { title: '홉스골', area: '홉스골', re: /[홉훕]스[골굴]|khuvsgul|kh?ovsgol|무릉|m[oö]r[oö]n|하트갈|khatgal/i },
    { title: '신에데르', area: '신에데르', re: /신\s*에데르|shine[-\s]*ider/i },
    { title: '차강노르', area: '차강노르', re: /차강\s*노르|tsagaan\s*nuur|테르힝|terkhiin/i },
    { title: '볼강', area: '볼강', re: /볼강|bulgan/i },
    { title: '에르덴트', area: '에르덴트', re: /에르데네?트|erdenet/i },
];
/** 어느 탭에도 넣지 못한 숙소(전체 보기에만 이 제목으로 모아 보인다) */
export const OTHER_REGION = '지역 확인 중';
/** 남고비 탭(일반 게르로 계약한 캠프는 일반 게르만 — 2026-12-14 오너 결정) */
const SOUTH_GOBI_TABS = new Set(['차간소브락 숙소', '바양작 숙소', '욜린암 숙소', '홍고린 엘스 숙소', '옹기 사원 숙소']);

/** 관리자 지역 → 이름 → 태그 → 주소 → 소개 순서로 처음 걸리는 탭(없으면 OTHER_REGION) */
export function lodgeTabOf(...texts: string[]): string {
    for (const t of texts) {
        if (!t) continue;
        const hit = LODGE_TABS.find((tab) => tab.re.test(t));
        if (hit) return hit.title;
    }
    return OTHER_REGION;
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

const ONLY_STANDARD = /차[간강]\s*소[브와]?[르]?[가]?\s*락|차강\s*소와르가|tsagaan\s*s[uo]v?[ae]?rga/i;
/**
 * 고객 화면의 게르 꼬리표(2026-12-14 오너 결정): 게르 캠프는 어느 지역이든 고급 게르·일반 게르를 모두 고를 수 있으므로
 * 두 꼬리표를 함께 단다. 단 남고비(차간소브락·바양작·욜린암·홍고린 엘스·옹기 사원 탭)는 일반 게르로 계약한 캠프
 * (관리자 등급에 고급 게르가 없는 곳)를 일반 게르로 두고, 차간소브락은 늘 일반 게르뿐이다. 호텔·그 밖의 숙소는 등급 그대로.
 */
export function displayTypes(name: string, tab: string, types: LodgeGradeGroup[]): LodgeGradeGroup[] {
    if (!types.some((t) => t === '고급게르' || t === '일반게르')) return types;
    if (ONLY_STANDARD.test(name) || tab === '차간소브락 숙소') return ['일반게르'];
    if (SOUTH_GOBI_TABS.has(tab) && !types.includes('고급게르')) return ['일반게르'];
    return ['고급게르', '일반게르'];
}

/** 등록 정보 한 덩어리(이름 → 숙소)를 고객용 목록으로. 탭 순서 → 이름 순. */
export function previewLodges(data: unknown, _cats?: unknown): PreviewLodge[] {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
    const list = Object.entries(data as Record<string, LodgingRecord>).flatMap(([key, raw]) => {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
        const name = text(raw.name) || text(key);
        if (!name) return [];
        const d = displayDetails(raw);
        const adminRegion = text(raw.region);
        const grade = text(raw.grade);
        const tags = text(raw.tags).split(/[,#\n]/).map((t) => t.trim()).filter(Boolean);
        const zone = lodgeTabOf(adminRegion, name, tags.join(' '), text(d.address), text(d.desc));
        const region = LODGE_TABS.find((t) => t.title === zone)?.area ?? adminRegion;
        const types = displayTypes(name, zone, lodgeTypesOf(grade, tags));
        return [{
            name, region, zone, grade, gradeGroup: types[0], types,
            photos: lodgingPhotos(raw), intro: text(d.desc), roomAmenities: text(d.roomAmenities), sharedFacilities: text(d.sharedFacilities),
            address: text(d.address),
            tags, adminRegion,
        }];
    });
    const tabRank = (z: string) => { const i = LODGE_TABS.findIndex((t) => t.title === z); return i < 0 ? LODGE_TABS.length : i; };
    return list.sort((a, b) => tabRank(a.zone) - tabRank(b.zone) || a.name.localeCompare(b.name, 'ko'));
}

export interface LodgeZoneGroup { title: string; count: number }

/** 지역 탭(숙소가 있는 탭만, LODGE_TABS 순서 — 못 넣은 숙소 묶음은 맨 뒤) */
export function lodgeZoneGroups(lodges: PreviewLodge[]): LodgeZoneGroup[] {
    return [...LODGE_TABS.map((t) => t.title), OTHER_REGION].flatMap((title) => {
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
