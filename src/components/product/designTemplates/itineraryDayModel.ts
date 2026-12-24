import type { DayInfoContent, DetailSlide, PackageType, RepresentativeSpotSnapshot, TimelineContent } from '../../../types/product';
import { nightStay, stayItem, stayText } from '../../../utils/tourStay';
import { MAP_DESTINATIONS } from './mapDestinations';

/**
 * 여행지별 일정표(DesignItinerary)가 그릴 값을 저장된 일정에서 뽑는다.
 * 일차 정보(dayInfo)·일정 항목(timeline)·사진 블록과 상품의 대표 명소(representativeSpots)만 읽고,
 * 자료에 없는 칸은 비워 화면에서 그 구역이 빠지게 한다 — 문구나 사진을 지어내지 않는다.
 */

export interface ItineraryBlock { id?: string; type: string; content: unknown }
export interface DayGroup { dayInfo: DayInfoContent; events: ItineraryBlock[] }

interface Place {
    en: string;
    /** 상품·명소 자료에 섞여 쓰이는 표기 */
    names: string[];
    /** 오너 디자인의 그 여행지 ‘TIP’ 문구 (여름 기준이라 겨울 상품에는 쓰지 않는다) */
    tip?: string;
}

/** 오너 디자인(여행지별 일정표)에 있는 여행지 — 영문 표기와 TIP은 디자인 값 그대로 */
const PLACES: Place[] = [
    { en: 'KHUVSGUL', names: ['홉스골', '홉스굴', '훕스골', '훕스굴', '흡스골', '흡수골'], tip: '호숫가는 한여름에도 물이 차갑고 아침저녁으로 쌀쌀해요. 바람막이와 긴팔 겉옷을 챙겨 주세요.' },
    { en: 'ERDENET', names: ['에르데넷', '에르덴트', '에르데네트'], tip: '이동 시간이 길어요. 간식과 물을 미리 챙기고, 편한 옷을 입어 주세요.' },
    { en: 'BULGAN', names: ['볼강', '불간'], tip: '북쪽 지역은 여름에도 아침저녁으로 쌀쌀해요. 긴팔 겉옷과 모기 기피제를 챙겨 주세요.' },
    { en: 'URAN TOGOO', names: ['오랑터거', '우란터거', '오랑토고'], tip: '화산 길은 돌이 많아요. 운동화를 신고, 북쪽 지역은 아침저녁으로 쌀쌀하니 겉옷을 챙겨 주세요.' },
    { en: 'TERKHIIN TSAGAAN NUUR', names: ['테르힝차강', '테르힌차강', '차강호수', '차강노르'], tip: '화산 길은 검은 화산석이 많아 미끄러워요. 운동화를 신고, 호숫가는 바람이 강하니 겉옷을 챙겨 주세요.' },
    { en: 'KHORIDOL SARIDAG', names: ['허리덜'] },
    { en: 'SHINE-IDER', names: ['신이데르', '신에데르'] },
    { en: 'TSENKHER', names: ['쳉헤르', '쳉헤르온천', '첸헤르'] },
    { en: 'HUSTAI', names: ['호스타이', '후스타이'], tip: '타히는 야생동물이라 가까이 다가가거나 먹이를 주면 안 돼요. 멀리서도 잘 볼 수 있게 망원경이나 줌 카메라를 챙기면 좋아요.' },
    { en: 'UGII LAKE', names: ['어기호수', '어기호', '우기호수'], tip: '호숫가는 햇볕이 강하고 바람이 불어요. 모자 · 선크림 · 얇은 겉옷을 챙겨 주세요.' },
    { en: 'ORKHON FALLS', names: ['오르홍폭포', '어르헝폭포', '오르혼폭포', '오르홍계곡', '어르헝계곡', '어르헝', '오르홍', '오르혼'], tip: '폭포 아래로 내려가는 길은 돌이 많고 미끄러워요. 운동화를 신고, 데이터가 잘 안 터지니 오프라인 지도를 받아 두세요.' },
    { en: 'KHARKHORIN', names: ['하르허링', '하라호름', '카라코룸', '카라코람', '하르호린'], tip: '사원 안에서는 모자를 벗고 조용히 관람해 주세요. 내부 촬영은 가이드 안내에 따라 주세요.' },
    { en: 'ELSEN TASARKHAI', names: ['미니사막', '미니고비', '엘승타사르하이', '엘승타사르해', '엘센타사르하이'], tip: '모래가 신발에 많이 들어가요. 샌들이 있으면 편하고, 해가 지면 기온이 내려가니 겉옷도 챙겨 주세요.' },
    { en: 'KHONGORYN ELS', names: ['홍고린엘스', '헝고린', '홍고링엘스', '홍고린'] },
    { en: 'YOLYN AM', names: ['욜링암', '욜린암'], tip: '협곡 길은 고르지 않고 계곡물이 흘러 미끄러워요. 편한 운동화를 신고, 승마 때는 마부의 안내를 꼭 따라 주세요.' },
    { en: 'BAYANZAG', names: ['바양작', '바얀작', '바양자그'], tip: '절벽 가장자리는 흙이 무르니 가까이 다가가지 마세요. 해 질 녘 사진은 가이드가 추천하는 자리에서 찍어요.' },
    { en: 'TSAGAAN SUVARGA', names: ['차강소브라가', '차간소브락', '차강소브락', '차간소브라가', '차강수와라가'], tip: '꼭 운동화를 신고 골짜기로 내려가 보세요. 경사가 있으니 미끄러지지 않게 조심해요.' },
    { en: 'BAGA GAZRIIN CHULUU', names: ['바가가즈링', '바그가즈', '박가즈', '바가가즈린', '바가가자르', '바가가즈'], tip: '바위 지대는 돌이 많고 미끄러워요. 운동화를 신고, 바위에 오를 때는 가이드 안내에 따라 주세요.' },
    { en: 'IKH GAZRIIN CHULUU', names: ['이흐가즈링', '이흐가자르', '이흐가즈'] },
    { en: 'TERELJ', names: ['테를지', '테렐지', '고르히'] },
    { en: 'ULAANBAATAR', names: ['울란바토르', '울란바타르'] },
    { en: 'TSETSEE GUN', names: ['체체궁'] },
    { en: 'YAMAAT', names: ['야마트'] },
    { en: 'YOLT', names: ['열트'] },
    { en: 'MURUN', names: ['무릉', '므릉'] },
    { en: 'NOMADIC SHOW', names: ['노마딕쇼', '유목민쇼'] },
];

const squash = (value: string) => value.replace(/[\s·()]/g, '');
const AIRPORT = /공항|인천|출국|귀국/;

/** 글에 적힌 여행지 — 디자인 여행지 먼저, 없으면 여정 지도 여행지 */
export function findPlace(text: string): { en: string; tip?: string } | null {
    const target = squash(text);
    if (!target) return null;
    let best: { place: Place; pos: number } | null = null;
    for (const place of PLACES) {
        for (const name of place.names) {
            const pos = target.indexOf(name);
            if (pos !== -1 && (!best || pos < best.pos)) best = { place, pos };
        }
    }
    if (best) return best.place;
    const hit = MAP_DESTINATIONS.find(d => [d.ko, d.ja].some(name => target.includes(squash(name))));
    if (!hit) return AIRPORT.test(text) ? { en: 'AIRPORT' } : null;
    return { en: hit.en.replace(/\s*\(.*\)$/, '').toUpperCase() };
}

/** 일차 제목에 적힌 지명들 — 「공항 · 에르덴트」「울란바토르 → 테를지」처럼 나눠 적은 경우만 나뉜다 */
export const titlePlaces = (title?: string) => (title ?? '').split(/\s*(?:,|，|、|→|➝|▶|>|~|·|\/)\s*|\s+-\s+/).map(v => v.trim()).filter(Boolean);

/** 그날 머무는 곳 — 제목의 마지막 지명(공항은 건너뛴다) */
export function dayPlaceName(title?: string): string {
    const places = titlePlaces(title);
    return [...places].reverse().find(name => !AIRPORT.test(name)) ?? places[places.length - 1] ?? '';
}

/** 설명에 따로 한 줄로 적은 「이동 6시간 내외」 — 소개 글에서 빼 일정 칸의 제목 아래에 둔다 */
const HOURS_LINE = /^(?:약\s*)?\d+(?:\s*[-~]\s*\d+)?\s*시간(?:\s*(?:내외|정도|거리|이상))?$/;
const MOVE_LINE = /^(?:총\s*)?이동(?:\s*(?:시간|거리))?\s*[:：]?\s*(?:약\s*)?\d[^\n]{0,30}$/;
export function splitDescription(text?: string): { intro: string; move: string } {
    const move: string[] = [];
    const intro = (text ?? '').split('\n').filter(line => {
        // 「7-8시간」처럼 시간만 적은 줄도 그날 이동 시간이다
        const hours = HOURS_LINE.test(line.trim());
        if (!hours && !MOVE_LINE.test(line.trim())) return true;
        move.push(hours ? `이동 ${line.trim()}` : line.trim());
        return false;
    });
    return { intro: intro.join('\n').replace(/\n{3,}/g, '\n\n').trim(), move: move.join(' · ') };
}

/** 그 여행지의 대표 명소 — 이름이 같은 여행지면 가장 짧은 이름(「홉스골 모터보트 체험」보다 「홉스골」) */
export function findSpot(name: string, spots: RepresentativeSpotSnapshot[]): RepresentativeSpotSnapshot | null {
    if (!name) return null;
    const en = findPlace(name)?.en;
    const key = squash(name);
    return spots
        .filter(spot => spot?.name && (en ? findPlace(spot.name)?.en === en : squash(spot.name).includes(key)))
        .sort((a, b) => a.name.length - b.name.length)[0] ?? null;
}

/** 「조식x」「호텔x」「숙박 없음」처럼 없다고 적은 값 */
export const isNone = (value?: string) => /^(?:조식|중식|석식|숙소|숙박|호텔|게르)?\s*(?:[xX×✕]|없음)$/.test((value ?? '').trim());

export interface StayTag { label: string; on: boolean }
/** 「전기O」「샤워X」처럼 저장된 시설을 「전기 가능」「샤워 없음」으로, 나머지는 그대로 */
export function stayTags(d: DayInfoContent): StayTag[] {
    const raw = [d.accommodationType, d.accommodationOccupancy, ...(d.accommodationAmenities ?? []), ...(d.accommodationRoomAmenities ?? []), ...(d.accommodationSharedFacilities ?? [])]
        // 「전기 O 샤워 O 인터넷 가능」처럼 한 칸에 이어 적은 시설은 나눈다
        .flatMap(value => (typeof value === 'string' ? value.split(/(?<=[가-힣]\s*[OXox○×✕])\s+(?=[가-힣])/) : []));
    const seen = new Set<string>();
    const tags: StayTag[] = [];
    for (const value of raw) {
        const text = value.trim();
        if (!text || text === d.accommodation?.trim()) continue;
        const marked = text.match(/^(.*[가-힣])\s*[:：]?\s*([OXox○×✕])$/);
        const on = !marked || /[Oo○]/.test(marked[2]);
        const label = marked ? `${marked[1].trim()} ${on ? '가능' : '없음'}` : text;
        if (seen.has(label)) continue;
        seen.add(label);
        tags.push({ label, on });
    }
    return tags;
}

const GRADED = /성급|게르|호텔/;
/** 그 밤의 숙소 종류 — 상품 카드의 숙소 줄과 같은 규칙(utils/tourStay의 nightStay) 하나로 정한다 */
const stayOf = (d: DayInfoContent, packageType?: PackageType | null) => nightStay({ name: d.accommodation, type: d.accommodationType, title: d.title }, packageType);

/**
 * 일정표의 숙소 줄과 숙소 창에 쓸 값: 숙소 이름 대신 종류만 보여 준다(2026-12-23 오너 요청).
 * 등급은 묵는 지역 기준이다(2026-12-24 오너 확정) — 4성급은 풀패키지의 울란바타르 호텔뿐.
 * 종류를 알 수 없는 숙소는 저장된 이름을 그대로 둔다.
 */
export function stayView(d: DayInfoContent, packageType?: PackageType | null) {
    const name = (d.accommodation ?? '').trim();
    const type = (d.accommodationType ?? '').trim();
    const kind = stayOf(d, packageType);
    const tags = stayTags(d);
    const images = (d.accommodationImages ?? []).filter(Boolean);
    if (!kind) return { label: name, tags, images, subtitle: d.accommodationSubtitle ?? '', description: d.accommodationDescription ?? '', address: d.accommodationAddress ?? '' };
    const room = name.match(/\d+\s*인\s*\d+\s*실/)?.[0];
    const roomTags = room ? [{ label: room, on: true }] : [];
    // 저장된 숙소와 실제 숙소의 종류가 다르면(일반게르 캠프 ↔ 고급게르) 저장된 사진·시설은 다른 숙소의 것이라 보여 주지 않는다
    const saved = nightStay({ name, type }, packageType);
    if (saved !== kind && !(saved.endsWith('호텔') && kind.endsWith('호텔'))) return { label: kind, tags: roomTags, images: [], subtitle: '', description: '', address: '' };
    // 종류만 보여 주므로 숙소를 알 수 있는 이름·현지 이름·주소, 이름이 들어간 소개는 뺀다
    const names = [name, ...name.split(/[()（）]/), d.accommodationSubtitle ?? ''].map(v => squash(v).toLowerCase()).filter(v => v.length > 2 && !GRADED.test(v));
    const says = (text: string) => names.some(v => squash(text).toLowerCase().includes(v));
    const rest = tags.filter(tag => tag.label !== type && !/\d\s*성급/.test(tag.label) && !says(tag.label) && !(room && squash(tag.label) === squash(room)));
    const description = d.accommodationDescription ?? '';
    return { label: kind, tags: [...roomTags, ...rest], images, subtitle: '', description: says(description) ? '' : stayText(description, kind), address: '' };
}

/** 체크인처럼 숙소를 적은 일정 항목의 호텔 등급도 숙소 줄과 같게 */
function withStayText(group: DayGroup, packageType?: PackageType | null): DayGroup {
    const kind = stayOf(group.dayInfo, packageType);
    if (!kind) return group;
    return { ...group, events: group.events.map(b => {
        if (b.type !== 'timeline' || !b.content) return b;
        return { ...b, content: stayItem(b.content as TimelineContent, kind, group.dayInfo.title) };
    }) };
}

/** image / slide 블록의 사진 */
function blockImages(b: ItineraryBlock): string[] {
    if (b.type === 'image') return typeof b.content === 'string' && b.content ? [b.content] : [];
    if (b.type === 'slide') return ((b.content as DetailSlide)?.images ?? []).filter(Boolean);
    return [];
}

export interface Scene { title: string; description: string; image: string; images: string[] }
export interface PlanLine { text: string; note: string }
export interface DayView {
    /** 머무는 곳 (제목에 적힌 표기 그대로) */
    place: string;
    placeEn: string;
    subtitle: string;
    intro: string;
    move: string;
    /** 맨 위 사진 — 큰 사진 1장 + 작은 사진 최대 2장 */
    photos: string[];
    lines: PlanLine[];
    /** 어두운 사진 위에 문구를 얹는 큰 장면 */
    main: Scene | null;
    cards: Scene[];
    night: Scene | null;
    notices: { label: string; text: string }[];
    tip: string;
}

const NIGHT = /은하수\s*(?:헌[팅텡]|감상|관측|관찰|보기|촬영|체험|사진)|^은하수$|별\s*(?:보기|감상|관측|구경)|별밤|별빛/;
/** 여행지 장면이 아닌 진행 항목 — 큰 장면으로는 고르지 않는다 */
const ROUTINE = /픽업|샌딩|체크\s*인|체크\s*아웃|장보기|환전|유심|식사|조식|중식|석식|공항|휴식|투어 종료|미팅|(?:이동|출발)$/;
export const isRoutine = (title: string) => ROUTINE.test(title.replace(/\([^)]*\)/g, '').trim());
/** 사진을 붙이지 않은 활동 ↔ 그 활동의 대표 명소 */
const ACTIVITY_SPOTS = [/은하수/, /승마/, /낙타/, /샌드보드|모래썰매/, /거북바위/, /기마/, /아리[야아]?발/, /온천/, /에르덴조/, /자이[승슨]/, /유목민/, /광장/];
/** 사진 카드에 얹을 수 있는 설명 길이. 더 길면 일정 목록의 그 항목 아래에 둔다 */
const CARD_NOTE = 40;

/** 모든 일차를 함께 계산한다 — 같은 명소 소개·보충 사진이 여러 날에 되풀이되지 않게 */
export function buildDayViews(source: DayGroup[], options: { spots?: RepresentativeSpotSnapshot[]; winter?: boolean; packageType?: PackageType | null } = {}): DayView[] {
    const groups = source.map(group => withStayText(group, options.packageType));
    const spots = options.spots ?? [];
    const introduced = new Set<string>();
    // 상품 전체에서 이미 쓰는 사진 — 빈 장면을 대표 명소 사진으로 채울 때 같은 사진이 되풀이되지 않게
    const shown = new Set(groups.flatMap(({ dayInfo: d, events }) => [d.heroImage ?? '', ...(d.galleryImages ?? []), ...events.flatMap(b => b.type === 'timeline' ? (b.content as TimelineContent)?.images ?? [] : blockImages(b))]));
    /** 사진 없는 활동 항목 → 같은 활동의 대표 명소에서 아직 안 쓴 사진 */
    const fill = (item?: TimelineContent, night = false): Scene | null => {
        const title = item?.title?.trim() ?? '';
        const match = night ? ACTIVITY_SPOTS[0] : ACTIVITY_SPOTS.find((word, i) => i > 0 && word.test(title));
        if (!title || !match) return null;
        const src = spots.filter(s => match.test(s.name ?? '')).flatMap(s => [s.img, ...(s.subImgs ?? [])]).find(v => v && !shown.has(v));
        if (!src) return null;
        shown.add(src);
        return { title, description: '', image: src, images: [src] };
    };
    return groups.map(({ dayInfo: d, events }, index) => {
        const place = dayPlaceName(d.title);
        const known = findPlace(place);
        const spot = findSpot(place, spots);
        const { intro, move } = splitDescription(d.description);
        const short = spot?.short?.trim() ?? '';
        const subtitle = spot && !introduced.has(spot.name) && squash(short) !== squash(d.title ?? '') ? short : '';
        if (spot) introduced.add(spot.name);

        const chosen = [...(d.galleryImages ?? []), ...events.flatMap(blockImages)].filter(Boolean);
        // 「어르헝폭포 → 쳉헤르 온천」처럼 옮겨 가는 날은 떠나온 곳의 명소 사진·소개가 저장돼 있기도 하다
        // — 도착지 명소에 사진·소개가 있으면 그것을 앞에 두고, 떠나온 곳의 사진은 모자란 자리에만 쓴다(그 사진은 떠나온 날에 나온다)
        const from = [...titlePlaces(d.title).slice(0, -1), dayPlaceName(groups[index - 1]?.dayInfo.title)].filter(name => name && findPlace(name)?.en !== known?.en);
        const others = spot ? from.map(name => findSpot(name, spots)).filter(other => other !== null && other !== spot) as RepresentativeSpotSnapshot[] : [];
        const own = new Set([spot?.img, ...(spot?.subImgs ?? [])]);
        const away = (src: string) => !own.has(src) && others.some(other => [other.img, ...(other.subImgs ?? [])].includes(src));
        const all = [...new Set([...(d.heroImage ? [d.heroImage] : []), ...chosen])];
        const stored = all.filter(src => !away(src));
        const left = all.filter(away);
        const awayIntro = !!intro && !!spot?.desc?.trim() && others.some(other => !!other.desc && squash(other.desc).slice(0, 30) === squash(intro).slice(0, 30));
        const items = events.filter(b => b.type === 'timeline').map(b => b.content as TimelineContent).filter(Boolean);
        const itemPhotos = items.flatMap(t => (t.images ?? []).filter(Boolean));
        // 그날 사진이 3장보다 적으면 같은 여행지 명소 사진 → 일정 항목의 둘째 사진 순서로 채운다
        const spotPhotos = [spot?.img ?? '', ...(spot?.subImgs ?? [])].filter(src => src && !itemPhotos.includes(src));
        const secondPhotos = items.flatMap(t => (t.images ?? []).filter(Boolean).slice(1));
        const photos = [...new Set([...stored, ...spotPhotos, ...left, ...secondPhotos])].slice(0, 3);
        if (photos.length === 0 && itemPhotos.length > 0) photos.push(itemPhotos[0]);
        const extra = stored.filter(src => !photos.includes(src));

        const used = new Set(photos);
        const toScene = (t: TimelineContent): Scene => {
            const images = (t.images ?? []).filter(Boolean);
            const image = images.find(src => !used.has(src)) ?? images[0];
            used.add(image);
            return { title: t.title?.trim() ?? '', description: t.description?.trim() ?? '', image, images };
        };
        const withPhoto = items.filter(t => (t.images ?? []).some(Boolean));
        const nightItem = [...withPhoto].reverse().find(t => NIGHT.test(t.title ?? '')) ?? null;
        const rest = withPhoto.filter(t => t !== nightItem);
        const scenic = rest.filter(t => !isRoutine(t.title ?? ''));
        const mainItem = scenic.find(t => known && findPlace(t.title ?? '')?.en === known.en)
            ?? scenic[0] ?? null;
        photos.forEach(src => shown.add(src));
        const bare = items.filter(t => !(t.images ?? []).some(Boolean));
        const main = mainItem ? toScene(mainItem) : bare.filter(t => !NIGHT.test(t.title ?? '')).reduce<Scene | null>((found, t) => found ?? fill(t), null);
        const cardItems = rest.filter(t => t !== mainItem);
        const cards = [
            ...cardItems.map(toScene).map(scene => scene.description.length > CARD_NOTE ? { ...scene, description: '' } : scene),
            ...extra.filter(src => !used.has(src)).map(src => ({ title: '', description: '', image: src, images: [src] })),
        ];
        const night = nightItem ? toScene(nightItem) : fill(bare.find(t => NIGHT.test(t.title ?? '')), true);

        const lines = items.filter(t => t.time || t.title || (t.description && !t.badge)).map(t => {
            const shown = t.badge || t === mainItem || t === nightItem || (cardItems.includes(t) && (t.description ?? '').trim().length <= CARD_NOTE);
            return { text: [t.time, t.title].filter(Boolean).join(' '), note: shown ? '' : (t.description ?? '').trim() };
        });
        return {
            place, placeEn: known?.en ?? '', subtitle, intro: awayIntro ? spot?.desc?.trim() ?? intro : intro, move, photos, lines, main, cards, night,
            notices: items.filter(t => t.badge && t.description?.trim()).map(t => ({ label: t.badge as string, text: t.description.trim() })),
            tip: options.winter ? '' : known?.tip ?? '',
        };
    });
}

/** 유심·환전·장보기처럼 준비하는 일 */
const ERRAND = /^(?:유심|환전|장보기)(?:\s*[/·,]\s*(?:유심|환전|장보기))*$/;
/** 따로 볼거리가 없는 짧은 진행 항목 — 평범한 식사·픽업·이동·체크인·자유 시간·출발 (허르헉·샤브샤브 같은 특식은 아니다) */
const SHORT = [
    /^(?:(?:이동|캠프|호텔|숙소)\s*중?\s*)?(?:조식|중식|석식|(?:아침|점심|저녁)\s*식사)(?:\([가-힣]+식\))?$/, /^(?:점심|저녁)\s*(?:현지식|한식|도시락)$/,
    /^(?:공항(?:\s*또는\s*호텔)?|호텔)\s*(?:픽업|샌딩)$/, /^가이드\s*미팅$/, /^(?:호텔|캠핑장|캠프장|캠프|숙소)\s*체크\s*(?:인|아웃)$/,
    /이동(?:\s*\([^)]*\))?$/, /^(?:오전\s*|저녁\s*식사\s*후\s*)?자유\s*시간$/, /^(?:조식\s*후\s*)?국제공항\s*출발(?:\s*\([^)]*\))?$/, /^투어\s*종료$/,
];
const lineKind = (line: PlanLine) => line.note ? '' : ERRAND.test(line.text) ? 'errand' : SHORT.some(test => test.test(line.text)) ? 'short' : '';
/** 글자 폭(한글 1). 휴대폰 일정 칸에서도 한 줄에 들어가는 길이까지만 모은다 */
const textWidth = (text: string) => [...text].reduce((sum, ch) => sum + (/[가-힣]/.test(ch) ? 1 : /[\s·()]/.test(ch) ? 0.3 : 0.6), 0);
const LINE_WIDTH = 14.5;

/** 이어지는 짧은 항목을 순서 그대로 「유심 · 환전 · 장보기」처럼 한 줄에 모은다(2026-12-24 오너 요청). 볼거리와 활동은 한 줄씩 남긴다 */
export function joinShortLines(lines: PlanLine[]): PlanLine[] {
    const rows: { line: PlanLine; kind: string }[] = [];
    for (const line of lines) {
        const kind = lineKind(line);
        const last = rows[rows.length - 1];
        // 「시내투어 · 유심」 다음의 환전·장보기도 그 줄에 잇는다
        const joins = !!kind && !!last && !last.line.note && (last.kind === kind || (kind === 'errand' && /·\s*(?:유심|환전|장보기)$/.test(last.line.text)));
        const text = joins ? `${last.line.text} · ${line.text}` : '';
        if (text && textWidth(text) <= LINE_WIDTH) last.line = { text, note: '' };
        else rows.push({ line, kind });
    }
    return rows.map(row => row.line);
}

/** 겨울 상품인지 — 디자인의 여름 TIP을 붙이지 않으려고 본다 */
export const isWinterTour = (text: string) => /겨울|설원|얼음\s*축제/.test(text);
