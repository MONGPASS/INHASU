/**
 * 2027 은하수 달력의 자료와 계산(화면 부품이 함께 쓴다).
 * 밤 자료는 night-data.json(남고비 달란자드가드 기준, 몽골 시간 UTC+8)이고,
 * 관측 추천일 기준은 night-recommendation.js로 여행 가이드의 실시간 달력과 같다.
 */
import DATA from './night-data.json' with { type: 'json' };
import { isNightRecommended } from './night-recommendation.js';

export type Region = { k: 'c' | 'g' | 'h'; name: string; st: string; t: [number, number][]; p: number[]; note: string };

export const REGIONS: Region[] = [
    { k: 'c', name: '중앙몽골', st: '울란바토르 관측소', t: [[-31, -16], [-27, -9], [-16, 0], [-6, 10], [1, 17], [8, 23], [12, 26], [9, 23], [1, 17], [-8, 8], [-19, -5], [-28, -14]], p: [2, 3, 4, 9, 21, 45, 80, 66, 28, 10, 7, 3], note: '테를지·카라코룸 등 중부 여행지 기준이에요.' },
    { k: 'g', name: '남고비', st: '달란자드가드 관측소', t: [[-20, -7], [-16, -2], [-8, 6], [1, 14], [7, 21], [13, 27], [17, 29], [14, 27], [8, 21], [-1, 12], [-11, 3], [-18, -5]], p: [1, 3, 4, 4, 11, 21, 31, 29, 13, 6, 3, 3], note: '은하수 달력의 관측 기준 지역이에요. 세 지역 중 가장 따뜻하고 비가 적어요.' },
    { k: 'h', name: '훕스골', st: '므릉 관측소', t: [[-28, -14], [-24, -8], [-14, 2], [-4, 12], [2, 18], [9, 24], [12, 26], [9, 23], [2, 17], [-7, 8], [-16, -3], [-24, -12]], p: [1, 1, 2, 9, 17, 44, 75, 54, 20, 8, 3, 3], note: '호수에서 남쪽으로 약 100km 떨어진 므릉 기준이에요. 호숫가(하트갈)는 여름 평균기온이 5~6°C 더 낮아요.' },
];
/** 달력 기준 지역(남고비)의 월 평년 기온. */
export const TEMP = REGIONS[1].t;
export const MN = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
export const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export type Night = { md: string; set: string; dusk: string; dawn: string; rise: string; illum: number; dark: number; core: number; cs: string | null; ce: string | null; age: number };

type Row = [string, string, string, string, string, number, number, number, string | null, string | null, number];
export const NIGHTS: Night[] = (DATA.n as unknown as Row[]).map(r => ({ md: r[0], set: r[1], dusk: r[2], dawn: r[3], rise: r[4], illum: r[5], dark: r[6], core: r[7], cs: r[8], ce: r[9], age: r[10] }));
const BY_MONTH = Array.from({ length: 12 }, (_, i) => NIGHTS.filter(n => +n.md.slice(0, 2) === i + 1));

export const recommended = (n: Night) => isNightRecommended(n.illum, n.dark);
export const hm = (m: number) => `${Math.floor(m / 60)}시간 ${String(m % 60).padStart(2, '0')}분`.replace(' 00분', '');
export const fmtMD = (md: string) => `${+md.slice(0, 2)}/${+md.slice(3)}`;

export function monthInfo(i: number) {
    const ns = BY_MONTH[i];
    const nm = DATA.nm.filter(x => +x.d.slice(5, 7) === i + 1);
    const nmNight = ns.find(n => n.md === nm[0].night.slice(5)) || ns[0];
    return { ns, nm, nmNight };
}

/** 달이 가장 어두운 관측 추천일, 없으면 그믐밤. 창을 열 때 처음 고르는 날이다. */
export function defaultNight(i: number): Night {
    const { ns, nmNight } = monthInfo(i);
    return ns.filter(recommended).reduce<Night | null>((a, b) => (!a || b.illum < a.illum ? b : a), null) || nmNight;
}

export function phaseName(age: number, k: number) {
    if (k <= 2) return '삭(그믐)';
    if (age < 14.77) { if (k < 40) return '초승달'; if (k <= 60) return '상현달'; if (k < 97) return '차오르는 달'; return '보름달'; }
    if (k >= 97) return '보름달'; if (k > 60) return '기우는 달'; if (k >= 40) return '하현달'; return '그믐달';
}

/** 'HH:MM'을 16:00부터 이어지는 분으로(자정을 넘으면 다음 날). */
export function toMin(t: string, base: number) {
    const [h, mm] = t.split(':').map(Number);
    let v = h * 60 + mm;
    if (v < base) v += 1440;
    return v;
}

export type WearKey = 'tee' | 'long' | 'fleece' | 'wind' | 'lpad' | 'down' | 'therm' | 'pants' | 'leg' | 'warmp' | 'snowp';
export const WEAR_NAME: Record<WearKey, string> = { tee: '반팔 티', long: '긴팔 티', fleece: '플리스', wind: '바람막이', lpad: '경량 패딩', down: '롱 패딩', therm: '발열 내의', pants: '긴바지', leg: '레깅스·내의', warmp: '기모 바지', snowp: '방한 바지' };
export const wearImage = (k: WearKey) => `/img/calendar-2027/wear/${k}.webp`;

export function outfit(lo: number, hi: number) {
    const top: WearKey[] = [], bot: WearKey[] = [];
    if (hi >= 22) top.push('tee'); else if (hi >= 8) top.push('long'); else top.push('therm');
    if (lo < 10 && hi < 22) top.push('fleece');
    if (lo >= 10) top.push('wind'); else if (lo >= -5) top.push('lpad'); else top.push('down');
    if (lo >= 5) bot.push('pants');
    else if (lo >= -10) { bot.push('leg'); bot.push('warmp'); }
    else { bot.push('leg'); bot.push('warmp'); bot.push('snowp'); }
    if (lo >= 5 && lo < 12) bot.push('leg');
    const tip = lo >= 12 ? '낮엔 반팔, 해 진 뒤엔 바람막이를 걸치세요.'
        : lo >= 5 ? '일교차가 커요. 밤 관측엔 경량 패딩이 필요해요.'
            : lo >= -5 ? '밤엔 영하 근처예요. 겹쳐 입기가 기본이에요.'
                : lo >= -15 ? '한겨울 차림이 필요해요. 모자·장갑도 챙기세요.'
                    : '혹한기예요. 방한 부츠와 마스크까지 준비하세요.';
    return { top: top.slice(0, 3), bot: bot.slice(0, 3), tip };
}

export const GEAR_SOURCES: [string, string][] = [
    ['브리태니커 몽골 기후', 'https://www.britannica.com/place/Mongolia/Climate-and-soils'],
    ['Eternal Landscapes 여름 준비물', 'https://eternal-landscapes.co.uk/mongolia-packing-list-summer/'],
    ['Eternal Landscapes 겨울 준비물', 'https://eternal-landscapes.co.uk/packing-list-for-mongolia-winter/'],
    ['미 국무부 몽골 여행정보', 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Mongolia.html'],
    ['영국 외무부(FCDO)', 'https://www.gov.uk/foreign-travel-advice/mongolia/safety-and-security'],
    ['호주 Smartraveller', 'https://smartraveller.gov.au/destinations/mongolia'],
    ['캐나다 정부 여행정보', 'https://travel.gc.ca/destinations/mongolia'],
    ['Lonely Planet', 'https://www.lonelyplanet.com/articles/things-to-know-before-traveling-to-mongolia'],
    ['CDC Yellow Book 진드기뇌염', 'https://www.cdc.gov/yellow-book/hcp/travel-associated-infections-diseases/tick-borne-encephalitis.html'],
    ['WHO 몽골 대기오염', 'https://www.who.int/mongolia/news/detail/28-02-2018-world-health-organization-issues-recommendations-to-tackle-health-impacts-of-air-pollution-in-mongolia'],
    ['세계은행 기후 포털', 'https://climateknowledgeportal.worldbank.org/node/2620'],
    ['몽골 모래폭풍 연구(PMC)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8302971'],
    ['Tour2Mongolia 겨울 준비물', 'https://tour2mongolia.com/travel-tips/what-to-pack-for-a-winter-tour-in-mongolia'],
    ['Wendy Wu Tours 준비물', 'https://www.wendywutours.com.au/resource/pdf/pre-departure/Packing-List-Mongolia.pdf'],
];

// 키는 사진 파일 이름이다(public/img/calendar-2027/gear). Material 아이콘 이름과 겹치지 않게 짓는다(CLAUDE.md 3.6).
export type GearKey = 'sun' | 'glass' | 'lip' | 'lamp' | 'powerbank' | 'med' | 'wipe' | 'cash' | 'hotpack' | 'kf94' | 'buff' | 'bug' | 'rain' | 'bottle';
export const GEAR: Record<GearKey, { n: string; r: string; s: number[] }> = {
    sun: { n: '선크림', r: '맑은 날 연 220~260일, 평균 해발 1,580m', s: [1, 2] },
    glass: { n: '선글라스', r: '강한 햇빛, 겨울엔 눈 반사', s: [2, 13] },
    lip: { n: '립밤·보습제', r: '매우 건조한 기후', s: [2, 14] },
    lamp: { n: '손전등', r: '가로등이 거의 없는 초원의 밤', s: [4, 2] },
    powerbank: { n: '보조배터리', r: '게르 캠프는 정해진 시간에만 전기', s: [2] },
    med: { n: '상비약·멀미약', r: '비포장 장거리 이동, 현지 약 구하기 어려움', s: [2, 5, 6] },
    wipe: { n: '물티슈·손소독제', r: '지방에선 위생용품 구하기 어려움', s: [8, 2] },
    cash: { n: '현금(투그릭)', r: '울란바토르 밖은 ATM이 드묾', s: [6] },
    hotpack: { n: '핫팩', r: '한겨울 영하 40°C까지', s: [3, 5, 13] },
    kf94: { n: 'KF94 마스크', r: '울란바토르 겨울 석탄 매연(WHO 기준 8~14배)', s: [10, 4] },
    buff: { n: '버프·넥게이터', r: '3~6월 모래폭풍, 얼굴·목 가리개', s: [12, 6, 2] },
    bug: { n: '벌레 기피제', r: '호수·숲 모기, 4~11월 진드기', s: [2, 9] },
    rain: { n: '우비', r: '여름 소나기, 연 강수의 85%가 4~9월', s: [11, 1] },
    bottle: { n: '개인 물병', r: '끓인 물을 담아 다니기', s: [2, 7] },
};
export const gearImage = (k: GearKey) => `/img/calendar-2027/gear/${k}.webp`;
const CORE: GearKey[] = ['sun', 'glass', 'lip', 'lamp', 'powerbank', 'med', 'wipe', 'cash'];
const SEASON: GearKey[][] = [['hotpack', 'kf94'], ['hotpack', 'kf94'], ['hotpack', 'kf94'], ['buff', 'bug'], ['buff', 'bug'], ['bug', 'rain'], ['bug', 'rain'], ['bug', 'rain'], ['bug', 'bottle'], ['kf94', 'bottle'], ['hotpack', 'kf94'], ['hotpack', 'kf94']];

/** 그달 준비물(앞 두 개가 그달에 더하는 것)과 쓰인 출처 번호. */
export function monthGear(i: number) {
    const keys = [...SEASON[i], ...CORE];
    const used = new Set<number>();
    keys.forEach(k => GEAR[k].s.forEach(x => used.add(x)));
    return { keys, sources: [...used].sort((a, b) => a - b) };
}

export const MOON_KEY: [number, number, string][] = [[0, 0, '삭(그믐)'], [25, 4, '초승달'], [50, 7.4, '상현달'], [100, 14.8, '보름달'], [50, 22.1, '하현달'], [25, 25.5, '그믐달']];
