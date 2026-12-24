/**
 * 공통 상품 디자인이 쓰는 여행지·볼거리·체험 자료.
 * 문구·사진은 오너 디자인(Claude Design ‘상품 상세’ 중앙몽골·고비 판) 값이고, 디자인에 없는 지역은 대표 명소에 등록된 소개를 줄인 것이다.
 * en은 일정표(itineraryDayModel의 findPlace)가 돌려주는 영문 지명과 같아야 한다.
 */

export interface PlaceInfo {
    name: string;
    /** 제목의 「협곡에서 사막까지」에 쓰는 낱말 — 하룻밤 거쳐 가는 도시는 비운다 */
    noun: string;
    line: string;
    /** 겨울 상품에서 바꿔 쓰는 문구 */
    winterLine?: string;
    /** 지도 좌표 [경도, 위도] — 울란바토르와 글자가 겹치지 않게 조금 옮긴 곳이 있다 */
    at?: [number, number];
}

export const PLACES: Record<string, PlaceInfo> = {
    ULAANBAATAR: { name: '울란바토르', noun: '', line: '', at: [106.917, 47.921] },
    ERDENET: { name: '에르데네트', noun: '', line: '', at: [104.08, 49.03] },
    MURUN: { name: '무릉', noun: '', line: '', at: [100.16, 49.64] },
    'KHONGORYN ELS': { name: '홍고린엘스', noun: '사막', line: '길이 약 100km, 높이 최대 300m의 모래언덕', at: [102.15, 43.76] },
    'YOLYN AM': { name: '욜링암', noun: '협곡', line: '여름에도 얼음이 남는 독수리 계곡', winterLine: '바위산 사이로 이어지는 독수리 계곡', at: [104.06, 43.49] },
    BAYANZAG: { name: '바양작', noun: '붉은 절벽', line: '석양에 붉게 타오르는 절벽', at: [103.73, 44.14] },
    'TSAGAAN SUVARGA': { name: '차강소브라가', noun: '하얀 절벽', line: '몽골의 그랜드캐년이라 불리는 하얀 절벽', at: [105.78, 44.6] },
    'BAGA GAZRIIN CHULUU': { name: '바가가즈링촐로', noun: '바위 지대', line: '초원 위에 솟은 화강암 바위', at: [106.05, 46.2] },
    'IKH GAZRIIN CHULUU': { name: '이흐가즈링촐로', noun: '바위 지대', line: '기암괴석이 숨어 있는 오지', at: [107.05, 45.52] },
    TSENKHER: { name: '쳉헤르 온천', noun: '온천', line: '숲속에서 솟는 약 87℃의 천연 온천', at: [101.73, 47.19] },
    'ELSEN TASARKHAI': { name: '미니사막', noun: '사막', line: '고비까지 가지 않아도 되는 엘승타사르하이', at: [103.66, 47.33] },
    'ORKHON FALLS': { name: '오르홍 폭포', noun: '폭포', line: '초원 한가운데 약 20m를 떨어지는 폭포', at: [101.96, 46.79] },
    KHARKHORIN: { name: '하르허링', noun: '옛 수도', line: '13세기 몽골 제국의 수도', at: [102.845, 47.45] },
    'UGII LAKE': { name: '어기호수', noun: '호수', line: '초록 초원과 파란 호수가 맞닿은 곳', winterLine: '눈 덮인 초원 사이의 고요한 호수', at: [102.77, 47.79] },
    KHUVSGUL: { name: '홉스골 호수', noun: '호수', line: '‘몽골의 바다’라 불리는 맑은 호수', winterLine: '꽁꽁 얼어붙은 ‘몽골의 바다’', at: [100.17, 50.9] },
    TERELJ: { name: '테를지 국립공원', noun: '초원', line: '거북바위와 초원, 강이 어우러진 곳', at: [107.98, 48.32] },
    'TSETSEE GUN': { name: '체체궁산', noun: '능선', line: '복드칸 산맥의 숲길을 따라 오르는 산', at: [106.95, 47.55] },
    YAMAAT: { name: '야마트산', noun: '능선', line: '야생화와 기암괴석 사이로 걷는 능선' },
    YOLT: { name: '열트산', noun: '능선', line: '자작나무 숲과 초원을 지나는 산길' },
};

/** 제목의 낱말을 고르는 순서 — 앞에 있는 것부터 */
export const NOUN_ORDER = ['협곡', '온천', '옛 수도', '폭포', '능선', '하얀 절벽', '붉은 절벽', '바위 지대', '사막', '초원', '호수'];

export interface SightInfo { name: string; short: string; line: string; test: RegExp; photos?: string[] }

/** 일정 항목에 적힌 볼거리 — 들르는 날의 한 줄 소개와 여행지 칸에 쓴다 */
export const SIGHTS: SightInfo[] = [
    { name: '거북바위', short: '거북바위', line: '거북을 꼭 닮은 화강암 바위', test: /거북바위/, photos: ['terelj-turtle', 'terelj-turtle-path', 'snow-turtle'] },
    { name: '아리야발 사원', short: '아리야발 사원', line: '산속에 자리한 명상과 힐링의 사원', test: /아리[야아]?발/, photos: ['ariyabal-temple'] },
    { name: '칭기즈칸 기마동상', short: '칭기즈칸 기마동상', line: '높이 40m의 스테인리스 기마상', test: /기마\s*동[상산]|기마상/, photos: ['genghis-statue'] },
    { name: '에르덴조 사원', short: '에르덴조 사원', line: '하르허링의 불교 역사가 담긴 사원', test: /에르덴조/, photos: ['erdene-hall', 'erdene-court', 'erdene-roof'] },
    { name: '수흐바타르 광장', short: '수흐바타르 광장', line: '울란바토르의 중심이 되는 광장', test: /(?:칭기[스즈]칸|수흐바타르)\s*광장/, photos: ['city-square'] },
    { name: '자이승 전망대', short: '자이승 전망대', line: '울란바토르 시내가 한눈에 들어오는 언덕', test: /자이[승슨]/, photos: ['city-lookout'] },
];

export interface ExperienceInfo {
    /** 하루 소개 문장에 쓰는 말 */
    word: string;
    title: string;
    line: string;
    test: RegExp;
    /** 앞에서부터 아직 안 쓴 사진(없으면 일정에 붙인 사진) */
    photos?: string[];
    /** 겨울 상품에서 쓰는 사진 */
    winter?: string[];
    /** 이 여행지에 묵거나 들르는 날에만 (영문 지명) */
    at?: string;
}

export const EXPERIENCES: ExperienceInfo[] = [
    { word: '낙타 타기', title: '낙타 타기', line: '쌍봉낙타와 사막을 느긋하게', test: /낙타/, photos: ['camels', 'camel-lying', 'camel-group'], at: 'KHONGORYN ELS' },
    { word: '낙타 타기', title: '낙타 타기', line: '쌍봉낙타 등에 올라 느긋하게', test: /낙타/, photos: ['camel-rider', 'mini-gobi', 'camel-ride', 'steppe-camel'], winter: ['saddled-camel'] },
    { word: '모래썰매', title: '모래썰매', line: '모래언덕을 단숨에', test: /모래썰매|샌드보드/, photos: ['sled-riders', 'sand-sledding'] },
    { word: '모래언덕 오르기', title: '모래언덕 오르기', line: '정상에서 만나는 사막 풍경', test: /모래언덕\s*등산/, photos: ['dune-sunset', 'dune-wind'], winter: ['dune-sunset'] },
    { word: '협곡 트레킹', title: '욜링암 트레킹', line: '독수리 계곡 속으로 천천히', test: /욜[링린]암.*트[레래]킹/, photos: ['green-valley-walk', 'yolyn-ice', 'yolyn-walk'] },
    { word: '절벽 길 걷기', title: '절벽 길 걷기', line: '깎아지른 절벽 사이를 따라', test: /바양작.*(?:탐방|트[레래]킹|관[광람])|차[강간]소브[라락].*(?:관[광람]|트[레래]킹)/, photos: ['bayanzag-traveler', 'bayanzag-shadow'], at: 'BAYANZAG' },
    { word: '온천욕', title: '온천욕', line: '숲속 온천에 몸을 담그고', test: /온천욕/, photos: ['tsenkher-pool'], winter: ['snow-tub', 'snow-bath', 'snow-steam', 'snow-hotspring'] },
    { word: '모터보트', title: '모터보트', line: '맑은 호수 위를 시원하게', test: /모터\s*보트/, photos: ['khuvsgul-speedboat', 'khatgal-boats'] },
    { word: '차탄족 체험', title: '차탄족 체험', line: '순록과 함께 사는 사람들', test: /순록|차탄/, photos: ['tsaatan-reindeer', 'white-reindeer', 'reindeer-herd'] },
    { word: '승마', title: '욜링암 승마', line: '독수리 계곡을 말과 함께', test: /승마/, photos: ['yolyn-riding', 'yolyn-horses'], at: 'YOLYN AM' },
    { word: '승마', title: '호숫가 승마', line: '홉스골 호숫가를 말과 함께', test: /승마/, photos: ['lakeside-horses', 'lakeside-ride', 'grazing-horses'], at: 'KHUVSGUL' },
    { word: '승마', title: '초원 승마', line: '끝없는 초원을 말과 함께', test: /승마/, photos: ['riders-line', 'steppe-riders', 'ranch-rider', 'horse-group'], winter: ['snow-rider'] },
    { word: '유목민 게르 방문', title: '유목민 게르 방문', line: '따뜻한 차와 이야기', test: /유목민/, photos: ['nomad-room', 'nomad-gers', 'ger-door'], winter: ['nomad-room', 'ger-door'] },
    { word: '체체궁산 트레킹', title: '체체궁산 트레킹', line: '숲길을 따라 정상까지', test: /체체궁.*트[레래]킹/, photos: ['forest-climb', 'forest-hikers'] },
    { word: '야마트산 트레킹', title: '야마트산 트레킹', line: '기암괴석 사이 능선을 따라', test: /야마트.*트[레래]킹/, photos: ['terelj-peak', 'rock-rest'] },
    { word: '열트산 트레킹', title: '열트산 트레킹', line: '자작나무 숲과 초원 사이로', test: /열트.*트[레래]킹/, photos: ['yeltiin-rocks', 'backpack-walk'] },
    { word: '몽골 올레 걷기', title: '몽골 올레 걷기', line: '테를지의 숲과 강을 따라', test: /올레/, photos: ['forest-climb', 'forest-hikers', 'pine-gravel'] },
    { word: '18홀 라운드', title: '골프 라운드', line: '초원 위 코스에서 즐기는 18홀', test: /18홀/, photos: ['golf-players', 'golf-ball', 'golf-course'] },
    { word: '전통 공연', title: '몽골 전통 공연', line: '마두금 연주와 흐미, 전통 춤', test: /(?:전통|민속)\s*공연/ },
    { word: '캠프파이어', title: '캠프파이어', line: '별 아래 불가에서', test: /캠프\s*파이어/, photos: ['campfire'], winter: ['campfire', 'snow-sparkler'] },
    { word: '은하수 헌팅', title: '은하수 헌팅', line: '불빛 없는 밤하늘 아래에서', test: /은하수/, photos: ['star-trails'] },
];
