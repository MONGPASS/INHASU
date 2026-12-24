import type { DayInfoContent, RepresentativeSpotSnapshot, TimelineContent, TourProduct } from '../../../types/product';
import { hasAirportRide, nightStay } from '../../../utils/tourStay';
import { buildDayViews, findPlace, findSpot, isNone, isWinterTour, titlePlaces, type DayGroup } from '../designTemplates/itineraryDayModel';
import { EXPERIENCES, NOUN_ORDER, PLACES, SIGHTS } from './places';

/**
 * 모든 상품이 함께 쓰는 상세 디자인(2026-12-24 오너 요청)의 값을 상품에 저장된 자료로 만든다.
 * 여행지·체험·숙소·식사·지도는 저장된 일정에 있는 것만 쓴다 — 대표 명소에만 있고 일정에 없는 곳은 넣지 않는다.
 * 자료가 없는 구역은 비워 화면에서 빠지게 한다. 새로 등록하는 상품도 같은 규칙으로 저절로 채워진다.
 */

export type Region = 'gobi' | 'central' | 'khuvsgul' | 'trekking' | 'golf';
export interface Shot { photo: string; alt: string; pos?: string }
export interface CourseDay { name: string; text: string; stay: string; photo: string; pos: string }
export interface MapStop { label: string; no: number; at: [number, number] }
export interface HotelCard { label: string; title: string; text: [string, string]; photos: string[] }

export interface CommonTour {
    region: Region;
    winter: boolean;
    cover: { eyebrow: string; lines: string[]; tag: string; sub: string; photo: string };
    reasons: [Shot, Shot, Shot];
    worries: { shot: Shot; ask: string; answer: [string, string] }[];
    brand: { lines: [string, string]; shot: Shot };
    stay: { kind: 'luxury' | 'standard' | 'other' | 'none'; title: [string, string]; text: [string, string]; note: string; other: { name: string; photos: string[] } | null; hotel: HotelCard | null };
    meals: { lead: string; feature: { shot: Shot; badge: string; name: string; text: [string, string] }; items: { photo: string; name: string; text: string }[] };
    course: { eyebrow: string; title: [string, string]; text: [string, string]; label: string; photo: string; stops: MapStop[]; route: [number, number][]; days: CourseDay[] };
    places: { title: [string, string]; tiles: { name: string; line: string; photo: string; pos: string }[] };
    experiences: { count: string; items: { title: string; line: string; photo: string }[] };
    /** 초원 사이 길 사진(겨울은 상품 사진) */
    road: Shot;
    /** 은하수 구역 — 일정에 은하수·별이 있거나 초원에서 묵는 상품 */
    night: boolean;
    ending: { stayWord: string; shot: Shot };
    perks: { photo: string; name: string; text: string }[];
    perkCount: string;
    moments: { left: Shot[]; right: Shot[] };
}

/** 2017년에 현지 여행사로 시작했다 */
export const yearsInBusiness = (now: Date) => now.getFullYear() - 2016;

// ───────────────────────── 말 만들기 ─────────────────────────

const batchim = (word: string): number => {
    const last = word.replace(/[^가-힣]+$/, '').slice(-1);
    return last ? (last.charCodeAt(0) - 0xac00) % 28 : 0;
};
export const josa = (word: string, withBatchim: string, without: string) => word + (batchim(word) ? withBatchim : without);
const toward = (word: string) => { const b = batchim(word); return word + (b && b !== 8 ? '으로' : '로'); };
/** 「A, B와 C」 */
export const joinWords = (words: string[]) => words.length < 2 ? words[0] ?? '' : `${words.slice(0, -2).map(w => `${w}, `).join('')}${josa(words[words.length - 2], '과', '와')} ${words[words.length - 1]}`;
const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];

/** 표지 제목: 괄호·기간·상품 구분을 빼고 두 줄(길면 세 줄)로 고르게 나눈다 */
export function coverLines(name: string): string[] {
    const clean = name.replace(/\([^)]*\)/g, ' ').replace(/\d+\s*박\s*\d+\s*일/g, ' ').replace(/풀\s*패키지|실속형/g, ' ').replace(/\s*\+\s*/g, ' · ').replace(/\s+/g, ' ').trim() || name;
    const words = clean.split(' ').reduce<string[]>((out, w) => { if (w === '·' && out.length) out[out.length - 1] += ' ·'; else out.push(w); return out; }, []);
    const split = (count: number): string[] => {
        let best: string[] = [clean];
        const walk = (from: number, lines: string[]) => {
            if (lines.length === count - 1) {
                const all = [...lines, words.slice(from).join(' ')];
                const size = (v: string[]) => Math.max(...v.map(l => l.length));
                if (all.every(Boolean) && (best.length < count || size(all) < size(best))) best = all;
                return;
            }
            for (let to = from + 1; to < words.length; to += 1) walk(to, [...lines, words.slice(from, to).join(' ')]);
        };
        if (words.length >= count) walk(0, []);
        return best;
    };
    const two = split(2);
    const lines = Math.max(...two.map(l => l.length)) > 9 && words.length > 2 ? split(3) : two;
    return lines.map(l => l.replace(/\s*·$/, ' ·'));
}

// ───────────────────────── 지역 ─────────────────────────

const REGION: Record<Region, { en: string; where: string; route: string; trip: string; brand: [string, string] }> = {
    gobi: { en: 'GOBI', where: '고비사막', route: '고비', trip: '고비 여행', brand: ['고비사막을 가장', '편안하게 가는 법'] },
    central: { en: 'CENTRAL', where: '중앙몽골', route: '중앙몽골', trip: '중앙몽골 여행', brand: ['중앙몽골을 가장', '편안하게 가는 법'] },
    khuvsgul: { en: 'KHUVSGUL', where: '홉스골', route: '홉스골', trip: '홉스골 여행', brand: ['홉스골을 가장', '편안하게 가는 법'] },
    trekking: { en: 'TREKKING', where: '몽골 산길', route: '트레킹', trip: '트레킹 여행', brand: ['몽골 산길을 가장', '편안하게 걷는 법'] },
    golf: { en: 'GOLF', where: '몽골 초원', route: '골프', trip: '골프 여행', brand: ['몽골 라운드를 가장', '편안하게 즐기는 법'] },
};
const GOBI_PLACES = ['KHONGORYN ELS', 'YOLYN AM', 'BAYANZAG', 'TSAGAAN SUVARGA', 'BAGA GAZRIIN CHULUU', 'IKH GAZRIIN CHULUU'];

export function regionOf(product: Pick<TourProduct, 'name' | 'category'>, visited: string[]): Region {
    const text = `${product.category ?? ''} ${product.name ?? ''}`;
    if (/골프/.test(product.name ?? '')) return 'golf';
    if (/트레킹|올레/.test(text)) return 'trekking';
    if (/홉스|훕스|흡스/.test(text) || visited.includes('KHUVSGUL')) return 'khuvsgul';
    if (/고비/.test(text) || visited.some(en => GOBI_PLACES.includes(en))) return 'gobi';
    return 'central';
}

// ───────────────────────── 사진 고르기 ─────────────────────────

interface PoolPhoto { photo: string; needs?: string; pos?: string; alt?: string }
/** needs는 일정에 있어야 쓰는 여행지(영문 지명) — 가지 않는 곳의 사진이 섞이지 않게 */
const COVERS: Record<Exclude<Region, 'golf'>, PoolPhoto[]> = {
    gobi: [
        { photo: 'khongor-van', needs: 'KHONGORYN ELS', pos: '30% 50%' },
        { photo: 'bayanzag', needs: 'BAYANZAG' },
        { photo: 'khongor-wide', needs: 'KHONGORYN ELS' },
        { photo: 'gobi/bayanzag-caravan', needs: 'BAYANZAG' },
        { photo: 'tsagaan-suvarga', needs: 'TSAGAAN SUVARGA' },
        { photo: 'ikh-gazriin', needs: 'IKH GAZRIIN CHULUU' },
        { photo: 'baga-gazriin', needs: 'BAGA GAZRIIN CHULUU' },
    ],
    central: [
        { photo: 'steppe-camel', needs: 'ELSEN TASARKHAI', pos: '50% 100%' },
        { photo: 'orkhon-falls', needs: 'ORKHON FALLS' },
        { photo: 'tsenkher', needs: 'TSENKHER' },
        { photo: 'terelj-turtle', needs: 'TERELJ' },
        { photo: 'central/orkhon-dusk', needs: 'ORKHON FALLS' },
    ],
    khuvsgul: [
        { photo: 'khuvsgul/lake-clear', needs: 'KHUVSGUL' },
        { photo: 'khuvsgul/lake-hill', needs: 'KHUVSGUL' },
        { photo: 'khuvsgul/lake-overlook', needs: 'KHUVSGUL' },
        { photo: 'khuvsgul/ridge-trek', needs: 'KHUVSGUL' },
        { photo: 'khuvsgul/lake-speedboat', needs: 'KHUVSGUL' },
    ],
    trekking: [
        { photo: 'trekking/ridge-view' }, { photo: 'trekking/terelj-peak', needs: 'TERELJ' }, { photo: 'trekking/rock-range' },
        { photo: 'trekking/yeltiin-rocks' },
    ],
};
/** 같은 지역 상품끼리 표지가 겹치지 않게 상품 번호로 고른다(tests/common-tour-design.test.mjs가 지금 판매 중인 상품을 검사한다) */
export const coverIndex = (id: string, count: number) => count < 2 ? 0 : (Number(id.replace(/\D/g, '').slice(-8)) % 9973) * 519 % 10007 % count;

/** 특별한 순간·이유·정리에 쓰는 지역 사진 — 앞에서부터 아직 안 쓴 것을 고른다 */
const SCENES: Record<Region, PoolPhoto[]> = {
    gobi: [
        { photo: 'bayanzag-traveler', needs: 'BAYANZAG', pos: '24% 60%', alt: '바양작 절벽 위에 선 여행자' },
        { photo: 'green-valley-walk', needs: 'YOLYN AM', alt: '초록 골짜기를 걷는 여행자들' },
        { photo: 'camel-caravan', needs: 'KHONGORYN ELS', pos: '50% 60%', alt: '노을 속 낙타 행렬' },
        { photo: 'bayanzag-cliff', needs: 'BAYANZAG', pos: '40% 60%', alt: '파란 하늘 아래 바양작' },
        { photo: 'dunes-sky', needs: 'KHONGORYN ELS', alt: '끝없는 모래언덕' },
        { photo: 'with-camel', needs: 'KHONGORYN ELS', alt: '낙타와 함께' },
        { photo: 'yolyn-ice', needs: 'YOLYN AM', pos: '78% 50%', alt: '욜링암 협곡의 얼음' },
        { photo: 'cliff-arms', needs: 'TSAGAAN SUVARGA', pos: '50% 34%', alt: '절벽 끝에서 두 팔을 든 여행자' },
        { photo: 'milkyway-traveler', pos: '70% 60%', alt: '은하수 아래 게르' },
        { photo: 'sunset-two', pos: '40% 60%', alt: '노을 앞에 선 두 여행자' },
        { photo: 'gobi/suvarga-pink', needs: 'TSAGAAN SUVARGA', alt: '차강소브라가의 붉은 지층' },
        { photo: 'gobi/baga-rocks', needs: 'BAGA GAZRIIN CHULUU', alt: '바가가즈링촐로의 바위' },
        { photo: 'gobi/ikh-ridge', needs: 'IKH GAZRIIN CHULUU', alt: '이흐가즈링촐로의 능선' },
        { photo: 'gobi/ikh-peaks', needs: 'IKH GAZRIIN CHULUU', alt: '이흐가즈링촐로의 바위산' },
        { photo: 'gobi/suvarga-strata', needs: 'TSAGAAN SUVARGA', alt: '차강소브라가의 지층' },
        { photo: 'horse-ride', needs: 'TERELJ', alt: '초원에서 즐기는 승마' },
        { photo: 'central/terelj-grazing', needs: 'TERELJ', alt: '테를지의 초원' },
        { photo: 'steppe-road', alt: '초원 사이로 이어진 길' },
    ],
    central: [
        { photo: 'horse-ride', needs: 'TERELJ', alt: '초원에서 즐기는 승마' },
        { photo: 'camel-caravan', needs: 'ELSEN TASARKHAI', pos: '50% 60%', alt: '노을 속 낙타 행렬' },
        { photo: 'dunes-sky', needs: 'ELSEN TASARKHAI', alt: '끝없는 모래언덕' },
        { photo: 'with-camel', needs: 'ELSEN TASARKHAI', alt: '낙타와 함께' },
        { photo: 'lake-forest', alt: '초록 초원과 숲, 뭉게구름' },
        { photo: 'milkyway-traveler', pos: '70% 60%', alt: '은하수 아래 게르' },
        { photo: 'central/orkhon-rainbow', needs: 'ORKHON FALLS', alt: '오르홍 폭포의 무지개' },
        { photo: 'central/hotspring-forest', needs: 'TSENKHER', alt: '숲속의 쳉헤르 온천' },
        { photo: 'central/erdene-gate', needs: 'KHARKHORIN', alt: '에르덴조 사원의 문' },
        { photo: 'sunset-two', pos: '40% 60%', alt: '노을 앞에 선 두 여행자' },
        { photo: 'central/terelj-grazing', needs: 'TERELJ', alt: '테를지의 초원' },
        { photo: 'central/star-trails', alt: '별이 흐르는 밤하늘' },
        { photo: 'central/steppe-sunset', alt: '초원의 노을' },
        { photo: 'central/forest-horses', alt: '숲가의 말들' },
        { photo: 'steppe-road', alt: '초원 사이로 이어진 길' },
    ],
    khuvsgul: [
        { photo: 'lakeside-walk', needs: 'KHUVSGUL', alt: '호숫가를 걷는 여행자' },
        { photo: 'khuvsgul/lake-kayak', needs: 'KHUVSGUL', alt: '홉스골 호수의 카약' },
        { photo: 'khuvsgul/white-reindeer', needs: 'KHUVSGUL', alt: '하얀 순록' },
        { photo: 'lake-aerial', needs: 'KHUVSGUL', alt: '하늘에서 본 호수' },
        { photo: 'khuvsgul/khoridol-flowers', needs: 'KHUVSGUL', alt: '호숫가의 들꽃' },
        { photo: 'khuvsgul/taiga-lake', needs: 'KHUVSGUL', alt: '타이가 숲과 호수' },
        { photo: 'khuvsgul/tsaatan-tent', needs: 'KHUVSGUL', alt: '차탄족의 천막' },
        { photo: 'milkyway-traveler', pos: '70% 60%', alt: '은하수 아래 게르' },
        { photo: 'lake-forest', alt: '초록 초원과 숲, 뭉게구름' },
        { photo: 'horse-ride', alt: '초원에서 즐기는 승마' },
        { photo: 'sunset-two', pos: '40% 60%', alt: '노을 앞에 선 두 여행자' },
        { photo: 'steppe-road', alt: '초원 사이로 이어진 길' },
    ],
    trekking: [
        { photo: 'trekking/rock-walker', alt: '바위 사이를 걷는 여행자' },
        { photo: 'trekking/turtle-side', needs: 'TERELJ', alt: '옆에서 본 거북바위' },
        { photo: 'horse-ride', needs: 'TERELJ', alt: '초원에서 즐기는 승마' },
        { photo: 'trekking/log-cabins', alt: '숲가의 통나무집' },
        { photo: 'lake-forest', alt: '초록 초원과 숲, 뭉게구름' },
        { photo: 'corporate/trek-rest', alt: '산길에서 쉬는 여행자들' },
        { photo: 'central/terelj-grazing', needs: 'TERELJ', alt: '테를지의 초원' },
        { photo: 'milkyway-traveler', pos: '70% 60%', alt: '은하수 아래 게르' },
        { photo: 'central/forest-horses', alt: '숲가의 말들' },
        { photo: 'sunset-two', pos: '40% 60%', alt: '노을 앞에 선 두 여행자' },
        { photo: 'steppe-road', alt: '초원 사이로 이어진 길' },
    ],
    golf: [
        { photo: 'horse-ride', needs: 'TERELJ', alt: '초원에서 즐기는 승마' },
        { photo: 'terelj-turtle', needs: 'TERELJ', alt: '테를지의 거북바위' },
        { photo: 'central/terelj-grazing', needs: 'TERELJ', alt: '테를지의 초원' },
        { photo: 'milkyway-traveler', pos: '70% 60%', alt: '은하수 아래 게르' },
        { photo: 'lake-forest', alt: '초록 초원과 숲, 뭉게구름' },
        { photo: 'sunset-two', pos: '40% 60%', alt: '노을 앞에 선 두 여행자' },
        { photo: 'steppe-road', alt: '초원 사이로 이어진 길' },
        { photo: 'central/forest-horses', alt: '숲가의 말들' },
    ],
};

// ───────────────────────── 일차 ─────────────────────────

interface Day {
    info: DayInfoContent;
    items: TimelineContent[];
    /** 그날 새로 들르는 곳(영문 지명, 모르면 저장된 이름) */
    places: { en: string; name: string }[];
    airport: boolean;
    stay: string;
    /** 숙소 종류(고급게르·일반게르·4성급 호텔 …) — 투어 카드와 같은 규칙(utils/tourStay.ts) */
    kind: string;
    photo: string;
}

const AIRPORT = /공항/;
const placeOf = (raw: string) => {
    const known = findPlace(raw);
    const en = known && known.en !== 'AIRPORT' ? known.en : '';
    return { en: en || raw, name: PLACES[en]?.name ?? raw.replace(/\([^)]*\)/g, '').trim() };
};
const spaced = (stay: string) => stay.replace(/([가-힣])게르/, '$1 게르');
const eventsOf = (group: DayGroup) => group.events.filter(b => b.type === 'timeline').map(b => b.content as TimelineContent).filter(t => t?.title);

export function readDays(groups: DayGroup[], product: TourProduct, winter: boolean): Day[] {
    const spots = product.representativeSpots ?? [];
    const views = buildDayViews(groups, { spots, winter });
    let before = '';
    return groups.map((group, index) => {
        const info = group.dayInfo;
        const names = titlePlaces(info.title);
        const last = index === groups.length - 1;
        const here = names.filter(name => !AIRPORT.test(name)).map(placeOf).filter((p, i, all) => all.findIndex(o => o.en === p.en) === i);
        const places = here.filter((p, i) => !(i === 0 && here.length > 0 && p.en === before && (here.length > 1 || last)));
        if (here.length) before = here[here.length - 1].en;
        const items = eventsOf(group);
        const name = (info.accommodation ?? '').trim();
        const kind = nightStay({ name, type: info.accommodationType, title: info.title }, product.packageType);
        const stay = kind ? spaced(kind) : name && !isNone(name) && !/(?:[xX×✕]|없음)$/.test(name) ? name.replace(/\([^)]*\)/g, '').trim() : '';
        return { info, items, places, stay, kind, airport: last && (names.some(n => AIRPORT.test(n)) || items.some(t => AIRPORT.test(t.title))), photo: views[index]?.photos[0] ?? '' };
    });
}

const eaten = (value?: string) => !!value?.trim() && !isNone(value);
const FEAST = /허르헉/;
const SHABU = /샤[브부]샤[브부]/;
const mealText = (d: Day) => [d.info.meals?.breakfast, d.info.meals?.lunch, d.info.meals?.dinner, ...d.items.map(t => t.title)].join(' ');
const sightsOf = (d: Day) => SIGHTS.filter(s => d.items.some(t => s.test.test(t.title)));
/** 그날 하는 체험 — 여행지마다 다른 말(욜링암 승마·호숫가 승마)은 그 여행지에 있는 날에만 고른다 */
function experiencesOf(d: Day) {
    const taken = new Set<string>();
    return EXPERIENCES.filter(x => {
        if (taken.has(x.word) || (x.at && !d.places.some(p => p.en === x.at)) || !d.items.some(t => x.test.test(t.title))) return false;
        taken.add(x.word);
        return true;
    });
}

function dayText(d: Day, first: boolean, last: boolean, pickup: boolean): string {
    const sights = sightsOf(d).map(s => s.short).slice(0, 3);
    const all = experiencesOf(d).map(x => x.word);
    const active = all.filter(w => w !== '은하수 헌팅');
    const doing = (active.length ? active : all).slice(0, 3);
    if (d.airport) {
        const start = eaten(d.info.meals?.breakfast) ? '아침을 먹고 ' : '';
        if (!sights.length && active.length) return `${josa(joinWords(active.slice(0, 2)), '을', '를')} 즐긴 뒤 공항에서 여행을 마무리해요.`;
        return sights.length ? `${josa(joinWords(sights), '을', '를')} 둘러본 뒤 공항에서 여행을 마무리해요.` : `${start}공항으로 이동해 여행을 마무리해요.`;
    }
    const meet = first ? `${pickup ? '공항에서 ' : ''}가이드를 만나 ` : '';
    const dinner = FEAST.test(mealText(d)) ? ' 저녁엔 허르헉을 먹어요.' : '';
    if (sights.length && doing.length) return `${meet}${josa(joinWords(sights), '을', '를')} 보고, ${josa(joinWords(doing), '을', '를')} 즐겨요.${dinner}`;
    if (sights.length) return `${meet}${josa(joinWords(sights), '을', '를')} 둘러봐요.${dinner}`;
    const seen = d.places[d.places.length - 1];
    if (!active.length && all.length && seen && (PLACES[seen.en]?.noun || !PLACES[seen.en])) return `${meet}${josa(seen.name, '을', '를')} 둘러보고, 밤에는 은하수를 찾아 나서요.${dinner}`;
    if (doing.length) return `${meet}${josa(joinWords(doing), '을', '를')} 즐겨요.${dinner}`;
    const place = d.places[d.places.length - 1];
    if (last) return place ? `${toward(place.name)} 돌아와 여행을 마무리해요.` : '몽골에서의 여행을 마무리해요.';
    if (!place) return '여유로운 시간을 보내요.';
    if (/호텔|숙소/.test(d.stay)) return `${meet}${toward(place.name)} 이동해 ${/호텔/.test(d.stay) ? '호텔' : '숙소'}에서 편히 쉬어요.`;
    if (PLACES[place.en] && !PLACES[place.en].noun) return `${meet}${toward(place.name)} 이동해요.${dinner}`;
    return `${meet}${josa(place.name, '을', '를')} 천천히 둘러봐요.${dinner}`;
}

// ───────────────────────── 숙소 ─────────────────────────

function staySection(days: Day[], product: TourProduct, own: (test: RegExp) => string[]): CommonTour['stay'] {
    const nights = days.map((d, i) => ({ d, i, kind: d.kind })).filter(n => n.d.stay);
    const luxury = nights.filter(n => n.kind === '고급게르');
    const standard = nights.filter(n => n.kind === '일반게르');
    const placesOf = (list: typeof nights) => [...new Set(list.map(n => n.d.places[n.d.places.length - 1]?.name).filter((v): v is string => !!v && v !== '울란바토르'))];
    const otherNights = nights.filter(n => !/^(?:고급|일반)게르$/.test(n.kind) && !/호텔/.test(n.d.stay));
    const hotelNight = nights.find(n => /호텔/.test(n.d.stay) && n.d.places.some(p => p.en === 'ULAANBAATAR')) ?? nights.find(n => /호텔/.test(n.d.stay));
    let hotel: HotelCard | null = null;
    if (hotelNight) {
        const inCity = hotelNight.d.places.some(p => p.en === 'ULAANBAATAR');
        const city = hotelNight.d.places[hotelNight.d.places.length - 1]?.name ?? '';
        const photos = hotelNight.kind === '4성급 호텔' ? ['hotel-night', 'hotel-twin', 'hotel-double'] : own(/호텔/).slice(0, 3);
        hotel = {
            label: hotelNight.i === 0 ? '도착한 첫날 밤' : inCity ? '초원에서 돌아온 밤' : '이동 중에 쉬어 가는 밤',
            title: [city, hotelNight.d.stay].filter(Boolean).join(' '),
            text: hotelNight.i === 0 ? ['긴 비행의 피로는 호텔에서 먼저 풀어요.', '2인 1실로 편하게 쉬고 초원으로 떠나요.'] : inCity ? ['여정의 피로는 시내 호텔에서 풀어요.', '2인 1실로 편하게 쉬고 여행을 이어 가요.'] : ['먼 길을 가는 날에는 호텔에서 쉬어요.', '2인 1실로 편하게 쉬고 다시 떠나요.'],
            photos: photos.length >= 3 || photos.length === 1 ? photos : photos.slice(0, 1),
        };
    }
    const others = [...new Set(otherNights.map(n => n.d.stay))];
    const otherNote = otherNights.length ? `※ ${joinWords(placesOf(otherNights)) || '일부 일정'}에서는 ${joinWords(others)}에서 묵어요.` : '';
    if (luxury.length) {
        const note = standard.length ? `※ ${joinWords(placesOf(standard))}에서는 일반 게르에서 묵어요.` : otherNote;
        return { kind: 'luxury', title: ['욕실이 딸린', '고급 게르에서 쉬어요'], text: ['초원 한가운데서도 따뜻한 물로 씻고,', '화장실 걱정 없이 주무세요.'], note, other: null, hotel };
    }
    if (standard.length) {
        return { kind: 'standard', title: ['초원의 밤을 그대로', '전통 게르에서 쉬어요'], text: ['천창으로 별빛이 드는 몽골 유목민의 집에서', '초원의 밤을 보내요.'], note: '※ 이 상품은 일반 게르에서 묵어요.', other: null, hotel };
    }
    if (otherNights.length) {
        const name = others[0];
        // 호텔에 묵는 날의 체크인 사진이 섞이지 않게 그 숙소에 묵는 날의 사진만
        const stayPhotos = [...new Set(otherNights.flatMap(n => n.d.items).filter(t => /캠[핑프]|숙소|체크인/.test(t.title)).flatMap(t => (t.images ?? []).filter(Boolean)))];
        const people = otherNights[0].d.info.accommodation?.match(/(\d)\s*인\s*(\d)\s*실/);
        return { kind: 'other', title: ['직접 고른', `${name}에서 쉬어요`], text: ['걷고 난 하루의 끝,', '초원 속 숙소에서 편하게 주무세요.'], note: '', other: { name: people ? `${name} · ${people[1]}인 ${people[2]}실` : name, photos: stayPhotos.slice(0, 4) }, hotel };
    }
    return { kind: 'none', title: ['직접 고른', '숙소에서 쉬어요'], text: ['하루의 끝에는 편안한 숙소에서', '푹 쉬어요.'], note: '', other: null, hotel };
}

// ───────────────────────── 전체 ─────────────────────────

const durationText = (product: TourProduct, days: Day[]) => product.duration?.match(/\d+\s*박\s*\d+\s*일/)?.[0].replace(/(\d+)\s*박\s*(\d+)\s*일/, '$1박 $2일') ?? (days.length > 1 ? `${days.length - 1}박 ${days.length}일` : '');

export function buildCommonTour(product: TourProduct, groups: DayGroup[]): CommonTour {
    const winter = isWinterTour(`${product.name} ${product.category}`);
    const spots: RepresentativeSpotSnapshot[] = product.representativeSpots ?? [];
    const days = readDays(groups, product, winter);
    const visited = [...new Map(days.flatMap(d => d.places).map(p => [p.en, p])).values()];
    const goes = new Set(visited.map(p => p.en));
    const region = regionOf(product, [...goes]);
    const area = REGION[region];
    const included = (product.included ?? []).join(' ');
    const allItems = days.flatMap(d => d.items);
    const pickup = hasAirportRide(product.included, allItems.map(t => t.title));
    const duration = durationText(product, days);
    const mains = (product.mainImages ?? []).filter(Boolean);
    // 겨울 상품은 초록 초원 사진 대신, 골프는 디자인에 없는 사진이라 상품에 등록한 사진을 먼저 쓴다
    const ownFirst = winter || region === 'golf';

    const used = new Set<string>();
    const take = (candidates: (string | undefined)[], fallback = ''): string => {
        const list = candidates.filter((v): v is string => !!v);
        const photo = list.find(v => !used.has(v)) ?? list[0] ?? fallback;
        if (photo) used.add(photo);
        return photo;
    };
    /** 제목이 맞는 일정 항목에 붙인 사진 */
    const own = (test: RegExp) => [...new Set(allItems.filter(t => test.test(t.title)).flatMap(t => (t.images ?? []).filter(Boolean)))];
    const spotPhotos = (test: RegExp) => spots.filter(s => test.test(s.name ?? '')).flatMap(s => [s.img, ...(s.subImgs ?? [])]).filter((v): v is string => !!v);
    const fits = (p: PoolPhoto) => !p.needs || goes.has(p.needs);
    // 공항 대합실·주차장 사진은 여행 장면으로 쓰지 않는다
    const airportPhotos = new Set(own(/공항|미팅|픽업|샌딩|출국|귀국/));
    const dayPhotos = days.filter((d, i) => !d.airport && !(i === 0 && d.items.some(t => /공항|미팅/.test(t.title)))).flatMap(d => [d.info.heroImage, ...(d.info.galleryImages ?? [])]).filter((v): v is string => !!v && !airportPhotos.has(v));

    // 표지
    const coverPool: PoolPhoto[] = ownFirst || region === 'golf' ? mains.map(photo => ({ photo })) : COVERS[region].filter(fits);
    const sharp = coverPool.filter(p => !(Number(p.photo.match(/_v1_(\d+)x\d+_/)?.[1]) < 800));
    const covers = sharp.length ? sharp : coverPool.length ? coverPool : mains.map(photo => ({ photo }));
    const cover = covers.length ? covers[coverIndex(product.id, covers.length)].photo : 'steppe-road';
    used.add(cover);

    // 제목 낱말: 일정에 있는 여행지의 모습에서
    const nouns = [...new Set([...goes].map(en => PLACES[en]?.noun).filter((v): v is string => !!v))].sort((a, b) => NOUN_ORDER.indexOf(a) - NOUN_ORDER.indexOf(b));
    const tag = region === 'golf' ? '초원 위 라운드의 여유' : winter && region === 'khuvsgul' ? '얼어붙은 호수를 만나러' : nouns.length > 1 ? `${nouns[0]}에서 ${nouns[1]}까지` : nouns[0] ? `${nouns[0]}에서 별밤까지` : '초원에서 별밤까지';
    const lines = coverLines(product.name);

    // 여행지 칸: 일정에 있는 여행지 → 볼거리 순서로 최대 6칸
    const tiles: CommonTour['places']['tiles'] = [];
    const placeDays = (en: string) => days.filter(d => d.places.some(p => p.en === en)).map(d => d.photo);
    for (const p of visited) {
        const info = PLACES[p.en];
        if (tiles.length === 6 || (info && !info.noun)) continue;
        const spot = findSpot(p.name, spots) ?? spots.find(s => s.name && p.name && s.name.includes(p.name)) ?? null;
        const stored = [...placeDays(p.en), spot?.img, ...(spot?.subImgs ?? [])];
        const design = info?.photo === cover ? undefined : info?.photo;
        const photo = take(ownFirst ? [...stored, design] : [design, ...stored]);
        if (photo) tiles.push({ name: p.name, line: (winter && info?.winterLine) || info?.line || spot?.short?.trim() || '', photo, pos: photo === info?.photo ? info?.pos ?? '50% 50%' : '50% 50%' });
    }
    for (const s of SIGHTS) {
        if (tiles.length === 6) break;
        const day = days.find(d => d.items.some(t => s.test.test(t.title)));
        if (!day) continue;
        const only = allItems.filter(t => s.test.test(t.title) && SIGHTS.filter(o => o.test.test(t.title)).length === 1).flatMap(t => t.images ?? []);
        const photo = take([...spotPhotos(s.test), ...only, s.photo].filter(v => v && !used.has(v)));
        if (photo) tiles.push({ name: s.name, line: s.line, photo, pos: '50% 50%' });
    }
    // 두 칸씩 놓이는 줄이 비지 않게(1·2·1·2)
    if (tiles.length === 2 || tiles.length === 5) tiles.pop();
    const scenery = nouns.slice(0, 3);
    const placesLead = region === 'golf' ? '라운드 사이사이에도' : scenery.length > 2 ? `${josa(scenery[0], '과', '와')} ${scenery[1]}, ${scenery[2]}까지` : scenery.length === 2 ? `${josa(scenery[0], '과', '와')} ${scenery[1]}까지` : '하늘과 초원이 맞닿은';

    // 체험 칸
    const experiences: CommonTour['experiences']['items'] = [];
    for (const d of days) for (const x of experiencesOf(d)) {
        if (experiences.some(e => e.title === x.title || (x.word === '승마' && e.title.endsWith('승마')) || (x.word === '절벽 길 걷기' && e.title === '절벽 길 걷기'))) continue;
        if (x.word === '은하수 헌팅' || experiences.length === 6) continue;
        const stored = [...own(x.test), ...spotPhotos(x.test)];
        const photo = take(ownFirst || !x.photo ? [...stored, x.photo] : [x.photo, ...stored]);
        const hours = /트레킹$/.test(x.title) ? d.items.find(t => x.test.test(t.title))?.title.match(/\d+(?:\s*[-~]\s*\d+)?\s*시간/)?.[0] : '';
        if (photo) experiences.push({ title: x.title, line: hours ? `${hours.replace(/\s+/g, '')} 동안 걷는 산길` : x.line, photo });
    }
    if (experiences.length < 5 && days.some(d => d.items.some(t => /은하수/.test(t.title)))) {
        experiences.push({ title: '은하수 헌팅', line: '불빛 없는 밤하늘 아래에서', photo: 'milkyway-gers' });
    }

    // 지도
    const stops: MapStop[] = [];
    const route: [number, number][] = [];
    days.forEach((d, i) => d.places.forEach(p => {
        const key = p.en === 'YAMAAT' || p.en === 'YOLT' ? 'TERELJ' : p.en;
        const at = PLACES[key]?.at;
        if (at && route[route.length - 1] !== at) route.push(at);
        if (at && !stops.some(s => s.at === at)) stops.push({ label: PLACES[key].name.replace(/ (?:국립공원|호수|온천)$/, ''), no: i + 1, at });
    }));

    const mainPlaces = visited.filter(p => PLACES[p.en]?.noun || !PLACES[p.en]).map(p => p.name.replace(/ 국립공원$/, ''));
    const shownPlaces = mainPlaces.slice(0, 4).join(' · ');
    const stay = staySection(days, product, own);
    const luxury = stay.kind === 'luxury';

    // 식사
    const meals = days.map(mealText).join(' ');
    const hasFeast = FEAST.test(meals), hasShabu = SHABU.test(meals), camp = /캠프식/.test(meals) || days.some(d => /게르/.test(d.stay));
    const feature: CommonTour['meals']['feature'] = hasFeast
        ? { shot: { photo: 'khorkhog', alt: '달군 돌로 쪄 낸 허르헉', pos: '50% 60%' }, badge: '투어 특식', name: '허르헉', text: ['귀한 손님이 오면 내놓는 유목민의 요리예요.', '양고기와 감자를 달군 돌로 천천히 쪄 내요.'] }
        : hasShabu
            ? { shot: { photo: 'meal-shabu', alt: '샤부샤부 한 상' }, badge: '투어 특식', name: '샤부샤부', text: ['몽골의 고기와 채소를 담백하게 즐기는 저녁이에요.', '따뜻한 국물로 하루의 피로를 풀어요.'] }
            : { shot: { photo: 'meal-local', alt: '몽골 현지식' }, badge: '현지식', name: '몽골 가정식', text: ['이동하는 길에 현지 식당에서 먹는 한 끼예요.', '갓 볶아 낸 고기와 면을 따뜻하게 즐겨요.'] };
    const mealItems = [
        feature.name !== '몽골 가정식' && { photo: 'meal-local', name: '현지식', text: '이동 중 만나는 몽골 가정식' },
        camp && { photo: 'meal-camp', name: '캠프식', text: '외국인 입맛에 맞춘 식사' },
        hasShabu && hasFeast && { photo: 'meal-shabu', name: '샤부샤부', text: '양고기와 채소를 담백하게' },
        { photo: 'meal-buuz', name: '보쯔', text: '고기를 넣어 찐 몽골 만두' },
    ].filter((v): v is { photo: string; name: string; text: string } => !!v);

    // 지역 사진 묶음
    const pool: Shot[] = [
        ...(ownFirst ? [...mains, ...dayPhotos].map(photo => ({ photo, alt: `${product.name} 여행 사진` })) : []),
        ...SCENES[region].filter(fits).map(p => ({ photo: p.photo, alt: p.alt ?? '', pos: p.pos })),
        ...(ownFirst ? [] : [...dayPhotos, ...mains].map(photo => ({ photo, alt: `${product.name} 여행 사진` }))),
    ];
    const nextShot = (): Shot => {
        const shot = pool.find(s => !used.has(s.photo)) ?? pool[0];
        used.add(shot.photo);
        return shot;
    };
    const rides = goes.has('KHONGORYN ELS') || goes.has('ELSEN TASARKHAI');
    const pick = (shot: Shot, ok: boolean): Shot => {
        if (!ok || ownFirst || used.has(shot.photo)) return nextShot();
        used.add(shot.photo);
        return shot;
    };
    const reasons: [Shot, Shot, Shot] = [
        rides ? pick({ photo: 'camel-group', alt: '사막에서 낙타를 타고 손을 흔드는 일행', pos: '50% 74%' }, true) : pick({ photo: 'horse-group', alt: '초원에서 말을 타며 손을 흔드는 일행', pos: '50% 60%' }, allItems.some(t => /승마/.test(t.title))),
        luxury ? { photo: 'ger-deck', alt: '나무 데크가 있는 고급 게르', pos: '50% 42%' } : stay.kind === 'standard' ? { photo: 'ger-rocks', alt: '바위산 아래 일반 게르', pos: '78% 88%' } : { photo: stay.other?.photos[0] ?? 'ger-turtle-rock', alt: '초원의 숙소' },
        pick({ photo: 'yolyn-walk', alt: '욜링암 협곡으로 걸어가는 여행자들', pos: '50% 82%' }, goes.has('YOLYN AM')),
    ];
    const brandShot = pick(region === 'gobi' ? { photo: 'dune-camp', alt: '모래언덕 아래 게르 풍경', pos: '70% 88%' } : { photo: 'ger-rocks', alt: '바위산 아래 말들이 풀을 뜯는 게르', pos: '50% 88%' }, region === 'gobi' ? goes.has('KHONGORYN ELS') : region === 'central' && goes.has('TERELJ') && stay.kind !== 'standard');
    const endingShot = pick({ photo: 'khongor-wide', alt: '구름 아래 펼쳐진 홍고린엘스 모래언덕' }, goes.has('KHONGORYN ELS'));
    const coursePhoto = !ownFirst && goes.has('KHONGORYN ELS') ? 'khongor-storm' : ownFirst ? cover : (days.map(d => d.photo).find(v => v && !used.has(v)) ?? cover);

    // 이용자 특전: 포함 사항에 있는 것만(포함 사항을 아직 적지 않은 상품은 모두)
    const listed = (word: RegExp) => !included || word.test(included);
    const perks = [
        pickup && { photo: 'airport-traveler', name: '공항 픽업 · 샌딩', text: '왕복 1회 무료' },
        listed(/모카포트/) && { photo: 'perk-mokapot', name: '커피 모카포트', text: '6명 이하 그룹' },
        listed(/캠핑\s*의자/) && { photo: 'perk-camping-chair', name: '캠핑 의자 & 테이블', text: '6명 이하 그룹' },
        listed(/낙타/) && { photo: 'perk-camel-socks', name: '낙타털 양말', text: '6명 이하 그룹' },
        listed(/생수/) && { photo: 'perk-water', name: '매일 생수 제공', text: '총 1L' },
        listed(/은하수/) && { photo: 'perk-milkyway', name: '새벽 은하수 헌팅', text: '6명 이하 그룹' },
    ].filter((v): v is { photo: string; name: string; text: string } => !!v);

    const road: Shot = winter ? nextShot() : { photo: 'steppe-road', alt: '초원 사이로 길게 이어진 길' };
    used.add(road.photo);
    const moments = Array.from({ length: 10 }, nextShot).filter((shot, i, all) => all.findIndex(o => o.photo === shot.photo) === i);
    const answers = (shot: Shot, ask: string, answer: [string, string]) => ({ shot, ask, answer });
    const nameLine = lines.join(' ');
    return {
        region, winter,
        cover: { eyebrow: `MILKY WAY ${winter ? 'WINTER' : area.en} ADVENTURE`, lines, tag, sub: `몽골리아 은하수의 ${[duration, winter ? '겨울 여행' : area.trip].filter(Boolean).join(' ')}`, photo: cover },
        reasons,
        worries: [
            answers({ photo: 'airport-traveler', alt: '공항에서 여행 가방을 끄는 여행자', pos: '50% 62%¦62% 50%' }, '답장이 늦을까 걱정', ['상담부터 여행 당일까지', '직접 맡아요']),
            answers({ photo: 'khorkhog', alt: '함께 나누는 허르헉 한 상', pos: '50% 55%¦50% 50%' }, '추가 요금 걱정', [pickup ? '숙소, 식사, 공항 픽업이' : '숙소, 식사, 입장료가', '모두 들어 있어요']),
            answers({ photo: 'nomad-family', alt: '유목민 게르를 방문한 모습', pos: '50% 62%¦82% 50%' }, '말이 안 통할 걱정', ['한국어 가이드가 처음부터', '끝까지 함께해요']),
            luxury ? answers({ photo: 'ger-bathroom', alt: '욕실이 딸린 고급 게르 내부', pos: '80% 62%¦88% 50%' }, '찬물 샤워 걱정', ['고급 게르 안에 온수 샤워와', '양변기가 있어요'])
                : stay.kind === 'standard' ? answers({ photo: 'ger-turtle-rock', alt: '초원의 일반 게르', pos: '60% 100%' }, '찬물 샤워 걱정', ['캠프 공용 시설에서', '온수 샤워를 할 수 있어요'])
                    : answers({ photo: stay.other?.photos[0] ?? 'ger-turtle-rock', alt: '초원의 숙소' }, '숙소가 불편할까 걱정', ['직접 확인한 숙소만', '골라서 묵어요']),
        ],
        brand: { lines: winter ? ['겨울 몽골을 가장', '편안하게 가는 법'] : area.brand, shot: brandShot },
        stay,
        meals: { lead: /식사/.test(included) || !included ? '식사는 투어 일정에 모두 들어 있어요.' : '식사는 일정에 맞춰 준비해요.', feature, items: mealItems },
        course: {
            eyebrow: `${winter ? 'WINTER' : area.en} ROUTE`,
            title: [`${tag},`, nameLine],
            text: shownPlaces ? [`${duration ? `${duration} 동안 ` : ''}차례로 만나는 곳이에요.`, mainPlaces.length > 4 ? `${shownPlaces} 외 ${mainPlaces.length - 4}곳` : shownPlaces] : ['', ''],
            label: winter ? '겨울' : area.route,
            photo: coursePhoto,
            stops: stops.length > 1 ? stops : [], route,
            days: days.map((d, i) => {
                const names = [...d.places.map(p => p.name), ...(d.airport ? ['칭기즈칸 국제공항'] : [])];
                const flight = d.airport && names.length === 1;
                const place = d.places[d.places.length - 1];
                return {
                    name: names.join(' · ') || place?.name || d.info.title?.trim() || `${i + 1}일차`,
                    text: dayText(d, i === 0, i === days.length - 1, pickup),
                    stay: d.stay ? `숙소 · ${d.stay}` : '',
                    photo: flight ? 'airport-plane' : d.photo || (place && PLACES[place.en]?.photo) || 'steppe-road',
                    pos: flight ? '60% 60%' : '50% 50%',
                };
            }),
        },
        places: { title: [placesLead, `${winter ? '겨울 몽골' : area.where}에서 만나는 풍경`], tiles },
        experiences: { count: COUNT[experiences.length] ?? '', items: experiences.length > 2 ? experiences : [] },
        road,
        night: days.some(d => /게르|캠핑|캠프|텐트/.test(d.stay) || d.items.some(t => /은하수|별/.test(t.title))),
        ending: { stayWord: luxury ? '욕실이 딸린 게르' : '직접 고른 숙소', shot: endingShot },
        perks, perkCount: COUNT[perks.length] ?? '',
        moments: { left: moments.filter((_, i) => i % 2 === 0), right: moments.filter((_, i) => i % 2 === 1) },
    };
}
