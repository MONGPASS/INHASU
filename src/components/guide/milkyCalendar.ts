/**
 * 실시간 은하수 달력(여행 가이드 화면). 남고비 달란자드가드(매거진 ‘2027 은하수 달력’과 같은 기준)에서
 * 그날 밤 해·달·은하수 중심부의 높이를 10분 간격으로 계산한다(몽골 시간 UTC+8, 서머타임 없음).
 *
 * - 어두운 밤: 해가 지평선 아래 18° 밑(천문 박명이 끝난 뒤)
 * - 달 없음: 달이 지평선 아래이거나 밝기 15% 미만
 * - 은하수 중심부: 궁수자리 쪽 은하 중심(적경 266.4°, 적위 -28.9°)이 10° 위
 * - 은하수 최적 = 셋이 겹치는 시간이 1시간 이상 / 별 보기 좋은 밤 = 어둡고 달 없는 시간이 3시간 이상이고 어두운 시간의 70% 이상
 * 날씨·구름은 넣지 않는다(화면에 그렇게 적는다). 계산식은 천문 연감의 간단한 근사식(오차 몇 분)이다.
 */
import annual2027 from '../calendar2027/night-data.json' with { type: 'json' };
import { isNightRecommended } from '../calendar2027/night-recommendation.js';

const annualNights = new Map(annual2027.n.map(n => [n[0], { illumination: Number(n[5]), darkMinutes: Number(n[6]) }]));

export const SITE = { name: '남고비 달란자드가드', lat: 43.57, lng: 104.42, utcOffset: 8 };
// Return a local calendar-date object with the year/month/day in Mongolia.
export function mongoliaCalendarDate(epochMs = Date.now()): Date {
    const shifted = new Date(epochMs + SITE.utcOffset * 3_600_000);
    return new Date(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
}
export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const RAD = Math.PI / 180;
const OBLIQUITY = 23.4397 * RAD;
const J2000 = 2451545;
const SUN_DIST = 149598000;
const GALACTIC_CENTER = { ra: 266.405 * RAD, dec: -28.936 * RAD };
const STEP_MIN = 10;

const daysSinceJ2000 = (ms: number) => ms / 86400000 + 2440587.5 - J2000;
const equatorial = (l: number, b: number) => ({
    ra: Math.atan2(Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY), Math.cos(l)),
    dec: Math.asin(Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l)),
});

function sunCoords(d: number) {
    const m = (357.5291 + 0.98560028 * d) * RAD;
    const c = (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m)) * RAD;
    const l = m + c + 102.9372 * RAD + Math.PI;
    return equatorial(l, 0);
}

function moonCoords(d: number) {
    const L = (218.316 + 13.176396 * d) * RAD;
    const M = (134.963 + 13.064993 * d) * RAD;
    const F = (93.272 + 13.22935 * d) * RAD;
    const l = L + 6.289 * RAD * Math.sin(M);
    const b = 5.128 * RAD * Math.sin(F);
    return { ...equatorial(l, b), dist: 385001 - 20905 * Math.cos(M) };
}

/** 높이(도) */
function altitude(ra: number, dec: number, d: number, lat = SITE.lat, lng = SITE.lng) {
    const sidereal = (280.16 + 360.9856235 * d) * RAD + lng * RAD;
    const h = sidereal - ra;
    const phi = lat * RAD;
    return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(h)) / RAD;
}

/** 달 밝기(0~1)와 위상(0 = 삭, 0.5 = 보름) */
export function moonState(ms: number): { illum: number; phase: number } {
    const d = daysSinceJ2000(ms);
    const s = sunCoords(d), m = moonCoords(d);
    const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
    const inc = Math.atan2(SUN_DIST * Math.sin(phi), m.dist - SUN_DIST * Math.cos(phi));
    const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
    return { illum: (1 + Math.cos(inc)) / 2, phase: 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / Math.PI };
}

/** 달 모양 그림: 어두운 원을 옆으로 미는 거리(px). size는 그림 지름 */
export const moonShadow = (p: number, size: number) => Math.round((p < 0.5 ? -2 * p : 2 - 2 * p) * size * 10) / 10;

export type NightKind = 'milky' | 'stars' | 'none';
export interface NightInfo {
    /** 밤이 시작하는 날(현지 날짜) */
    y: number; m: number; day: number;
    kind: NightKind;
    /** 그날 밤 자정 무렵 달 밝기·위상 */
    illum: number; phase: number;
    /** 완전히 어두워지는·밝아지기 시작하는 현지 시각(분, 0 = 그날 0시. 24시를 넘으면 다음 날) */
    darkFrom: number | null; darkTo: number | null;
    /** 은하수(중심부)가 잘 보이는 첫·끝 시각과 길이(분) */
    milkyFrom: number | null; milkyTo: number | null; milkyMinutes: number;
    /** 어둡고 달 없는 시간(분) */
    starMinutes: number;
    /** 별표를 계산하는 데 쓰인 달빛·어두운 시간 (2027년은 연간 달력과 동일) */
    recommendation: { marked: boolean; illumination: number; darkMinutes: number };
}

/** 그날 밤(현지 17시 → 다음 날 7시)을 계산한다. m은 0부터(1월 = 0). */
export function nightInfo(y: number, m: number, day: number): NightInfo {
    const start = Date.UTC(y, m, day, 17 - SITE.utcOffset);
    let darkFrom: number | null = null, darkTo: number | null = null, milkyFrom: number | null = null, milkyTo: number | null = null;
    let milkyMinutes = 0, starMinutes = 0, actualMoonlessMinutes = 0;
    for (let t = 0; t <= 14 * 60; t += STEP_MIN) {
        const ms = start + t * 60000;
        const d = daysSinceJ2000(ms);
        const sun = sunCoords(d);
        if (altitude(sun.ra, sun.dec, d) >= -18) continue;
        const local = 17 * 60 + t;
        if (darkFrom === null) darkFrom = local;
        darkTo = local;
        const moon = moonCoords(d);
        const moonDown = altitude(moon.ra, moon.dec, d) < 0;
        if (moonDown) actualMoonlessMinutes += STEP_MIN;
        const moonless = moonDown || moonState(ms).illum < 0.15;
        if (!moonless) continue;
        starMinutes += STEP_MIN;
        if (altitude(GALACTIC_CENTER.ra, GALACTIC_CENTER.dec, d) > 10) {
            milkyMinutes += STEP_MIN;
            if (milkyFrom === null) milkyFrom = local;
            milkyTo = local;
        }
    }
    const { illum, phase } = moonState(Date.UTC(y, m, day + 1, 0 - SITE.utcOffset));
    const darkMinutes = darkFrom === null || darkTo === null ? 0 : darkTo - darkFrom + STEP_MIN;
    // 별 보기 좋은 밤: 어둡고 달 없는 시간이 3시간 이상이고, 어두운 시간의 70% 이상
    const kind: NightKind = milkyMinutes >= 60 ? 'milky' : starMinutes >= Math.max(180, darkMinutes * 0.7) ? 'stars' : 'none';
    const md = `${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const published = y === 2027 ? annualNights.get(md) : undefined;
    const basis = published ?? { illumination: Math.round(illum * 100), darkMinutes: actualMoonlessMinutes };
    const recommendation = { ...basis, marked: isNightRecommended(basis.illumination, basis.darkMinutes) };
    return { y, m, day, kind, illum, phase, darkFrom, darkTo, milkyFrom, milkyTo, milkyMinutes, starMinutes, recommendation };
}

/** 분 → ‘밤 10시 55분’ / ‘새벽 3시 5분’ */
export function clockText(min: number | null): string {
    if (min === null) return '-';
    const m = Math.round(min) % (24 * 60);
    const h = Math.floor(m / 60), mm = m % 60;
    const part = h === 0 ? '밤' : h < 5 ? '새벽' : h < 12 ? '아침' : h < 18 ? '오후' : '밤';
    const hh = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${part} ${hh}시${mm ? ` ${mm}분` : ''}`;
}

export const durationText = (min: number) => {
    const h = Math.floor(min / 60), mm = min % 60;
    return h ? `${h}시간${mm ? ` ${mm}분` : ''}` : `${mm}분`;
};

export interface CalendarCell { info: NightInfo; today: boolean }

/** 그 달의 칸(앞쪽 빈칸은 null) */
export function monthCells(y: number, m: number, today: Date): (CalendarCell | null)[] {
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const cells: (CalendarCell | null)[] = Array.from({ length: first }, () => null);
    for (let d = 1; d <= days; d++) {
        cells.push({ info: nightInfo(y, m, d), today: y === today.getFullYear() && m === today.getMonth() && d === today.getDate() });
    }
    return cells;
}

/** 연속된 날짜를 ‘7월 1일 – 8일’로 묶는다 */
export function rangesOf(nights: NightInfo[], kind: NightKind): string[] {
    const out: string[] = [];
    let start: NightInfo | null = null, last: NightInfo | null = null;
    for (const n of [...nights, null]) {
        if (n && n.kind === kind) { if (!start) start = n; last = n; continue; }
        if (start && last) out.push(`${start.m + 1}월 ${start.day}일${last.day > start.day ? ` – ${last.day}일` : ''}`);
        start = null; last = null;
    }
    return out;
}

/** from부터 200일 안의 다음 은하수 최적일(겨울에도 봄 새벽 은하수까지 찾는다) */
export function nextGoodNight(from: Date, kind: NightKind | 'recommended' = 'milky'): { date: Date; days: number } | null {
    for (let k = 0; k < 200; k++) {
        const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + k);
        const night = nightInfo(date.getFullYear(), date.getMonth(), date.getDate());
        if (kind === 'recommended' ? night.recommendation.marked : night.kind === kind) return { date, days: k };
    }
    return null;
}

export const dayText = (date: Date) => `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;

export function verdictOf(n: NightInfo): string {
    if (n.kind === 'milky') return '은하수 보기 좋은 밤';
    if (n.kind === 'stars') return '별 보기 좋은 밤';
    return n.illum >= 0.5 ? '달이 밝은 밤' : '별이 조금 보이는 밤';
}

export const seasonNote = (m: number) => (m >= 3 && m <= 8
    ? '은하수 시즌이에요. 달이 없는 밤이면 은하수 중심부를 맨눈으로 볼 수 있어요.'
    : '이 시기엔 은하수 중심부가 밤에 뜨지 않아요. 대신 달 없는 밤에 쏟아지는 별을 즐기기 좋아요.');
