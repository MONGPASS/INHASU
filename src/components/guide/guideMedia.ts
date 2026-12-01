/**
 * 여행 가이드 화면(Claude Design ‘여행 가이드’ PC·모바일, 2026-12-01)의 블로그·유튜브 목록.
 * 옛 홈페이지(mongoliasky.co.kr)의 ‘은하수 NAVER BLOG’·‘은하수 YOUTUBE VLOG’ 화면에 걸려 있던 글과 영상이다.
 * 블로그 칸 배경은 여행지 사진(BLOG_PHOTO_KEYS, 관리자가 올린 사진이 있으면 그 사진), 영상 사진은 유튜브 썸네일이다.
 * 아래 목록은 처음 값이다. 실제 목록은 관리자 ‘여행 가이드 관리’가 설정 `guide_media_v1`에 저장한 것(parseGuideMedia)이다.
 * 분류 키는 한글로 둔다(영문 소문자 문자열은 아이콘 이름 검사에 걸릴 수 있다).
 */

export const NAVER_BLOG_URL = 'https://blog.naver.com/tulgabolor2';
export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@mongolia_inhasu';

const N = `${NAVER_BLOG_URL}/`;

export type BlogKind = '여행 팁' | '여행 후기' | '홉스골' | '울란바토르·테를지' | '단기선교';
export const BLOG_TABS: ('전체' | BlogKind)[] = ['전체', '여행 팁', '여행 후기', '홉스골', '울란바토르·테를지', '단기선교'];

export interface BlogPost { kind: BlogKind; series: string; title: string; href: string; /** 관리자가 올린 칸 배경 사진(없으면 여행지 사진) */ image?: string }

/** 블로그 썸네일에는 제목 글자가 박혀 있어 쓰지 않고, 분류에 맞는 여행지 사진(관리자 여행지 관리)을 배경으로 쓴다. */
export const BLOG_PHOTO_KEYS: Record<BlogKind, string[]> = {
    '여행 팁': ['은하수', '욜린암', '승마', '에르덴조'],
    '여행 후기': ['게르', '승마', '테르힝'],
    홉스골: ['홉스골', '오르홍', '쳉헤르', '우기호수'],
    '울란바토르·테를지': ['울란바타르', '테를지', '칭기즈', '자이슨'],
    단기선교: ['테를지', '수흐바타르', '하르허린', '엉거츠'],
};

export const DEFAULT_BLOG_POSTS: BlogPost[] = [
    { kind: '여행 후기', series: '고객 후기', title: '생생한 네이버 후기 모음집', href: 'https://absorbing-periodical-4fe.notion.site/4397fca3961142d5a6af08ab06959eec?pvs=4' },
    { kind: '여행 팁', series: '여행 팁', title: '5·6월 실시간 날씨와 준비물 꿀팁', href: `${N}224284069886` },
    { kind: '여행 팁', series: '여행 팁', title: '2026년 은하수 달력 공개', href: `${N}224263778682` },
    { kind: '홉스골', series: '홉스골투어 #03', title: '홉스골호수 여행후기', href: `${N}224263928032` },
    { kind: '홉스골', series: '홉스골투어 #02', title: '허르깅터거·홉스골호수 여행후기', href: `${N}224253020197` },
    { kind: '여행 팁', series: '여행 팁', title: '가이드·기사 팁, 얼마가 적당할까', href: `${N}224239197369` },
    { kind: '홉스골', series: '홉스골투어 #01', title: '미니사막·어르헝폭포 여행후기', href: `${N}224246622411` },
    { kind: '울란바토르·테를지', series: '울란바토르 자유여행', title: '언더그라운드 노래방 이용후기', href: `${N}224011455621` },
    { kind: '울란바토르·테를지', series: '테를지', title: '아이와 함께 가는 천진벌덕 기마동상', href: `${N}224005290737` },
    { kind: '단기선교', series: '몽골단기선교 #6', title: '테를지 투어와 허르헉·양꼬치 특식', href: `${N}224222848209` },
    { kind: '단기선교', series: '몽골단기선교 #5', title: '울란바토르 박물관 관람과 샤브샤브 특식', href: `${N}224222835417` },
    { kind: '단기선교', series: '몽골단기선교 #4', title: '김치 사역, 벽 페인팅 사역', href: `${N}224009940430` },
    { kind: '단기선교', series: '몽골단기선교 #3', title: '퉁흘마을 교회 어린이성경학교', href: `${N}224005406277` },
    { kind: '단기선교', series: '몽골단기선교 #2', title: '선교팀을 위한 맞춤 숙소와 식사', href: `${N}224003192477` },
    { kind: '단기선교', series: '몽골단기선교 #1', title: '항공부터 기차까지', href: `${N}224002761030` },
    { kind: '여행 후기', series: '여행 후기', title: '아이들과 찐 유목민 삶 체험', href: `${N}224002761030` },
    { kind: '울란바토르·테를지', series: '울란바토르 자유여행', title: '한식 맛집 추천', href: `${N}223814342728` },
    { kind: '울란바토르·테를지', series: '울란바토르 자유여행', title: '호텔 추천', href: `${N}223812337712` },
];

export type VideoKind = '홉스골 가이드 시점' | '여행 꿀팁' | 'VLOG';
export const VIDEO_TABS: VideoKind[] = ['홉스골 가이드 시점', '여행 꿀팁', 'VLOG'];
export interface GuideVideo { id: string; badge: string; title: string }

export const DEFAULT_VIDEOS: Record<VideoKind, GuideVideo[]> = {
    '홉스골 가이드 시점': [
        { id: 'idpAkbHGN_0', badge: '홉스골편', title: '몽골 홉스골호수 여행의 전부' },
        { id: '8vQhwx5xkAI', badge: '홉스골편 #01', title: '미니사막 그리고 어르헝폭포 찍고 갑니다!' },
        { id: 'NFp-BrTb3_4', badge: '홉스골편 #02', title: '몽골 쳉헤르 온천 그리고 홉스골 호수 입성' },
    ],
    '여행 꿀팁': [
        { id: 'FcahhmvyP2s', badge: '여행 꿀팁', title: '몽골 은하수 잘 볼 수 있는 팁 — 보름달 뜨는 날짜 체크' },
        { id: 'SDmMdxZ16bM', badge: '여행 꿀팁', title: '99%가 모르는 몽골 여행 ‘진짜’ 전문가 여기 있습니다!' },
        { id: 'gShubS4yQmE', badge: '여행 꿀팁', title: '몽골 나담 축제 하이라이트 미리보기' },
    ],
    VLOG: [
        { id: '8w-SYYhg7dQ', badge: 'VLOG', title: '몽골인 부부의 울란바토르 데이트 코스 + 재즈클럽' },
        { id: 'zxJiURfI6dA', badge: 'VLOG', title: '아이들과 울란바토르 여행, 자이승 승전탑 + 맛집' },
        { id: 'VodXAZfue-k', badge: 'VLOG', title: '아이들과 테를지 여행, 몽골 가정집과 승마 체험' },
    ],
};

export type ShortKind = '숙소 인증' | '몽골 팁';
export const SHORT_TABS: ShortKind[] = ['숙소 인증', '몽골 팁'];

export const DEFAULT_SHORTS: Record<ShortKind, GuideVideo[]> = {
    '숙소 인증': [
        { id: '085Ke3na41Q', badge: 'Shorts', title: '테르힝차강노르 숙소 인증' },
        { id: 'HxCJwz37yVc', badge: 'Shorts', title: '홉스골 호숫가 고급 게르 숙소 인증' },
        { id: 'MR16ZjAHOGI', badge: 'Shorts', title: '홉스골투어 고급 게르 숙소 인증' },
        { id: 'qRcm-VzCR3s', badge: 'Shorts', title: '몽골 유목민 게르, 최신식 클래스' },
    ],
    '몽골 팁': [
        { id: 'oQIF_hQ2nZM', badge: 'Shorts', title: '차량 이동 중 창문 속 대자연 극장' },
        { id: 'qVDibvqufyo', badge: 'Shorts', title: '몽골 대자연 속 노천 온천은 이런 모습' },
        { id: 'p1Mgshaa8bs', badge: 'Shorts', title: '몽골의 나이아가라, 어르헝 폭포' },
        { id: '5rzE-u5bu68', badge: 'Shorts', title: '중앙몽골의 보석, 쳉헤르 온천' },
        { id: 'YqaBRWZV9UU', badge: 'Shorts', title: '몽골인도 꼭 가고 싶어 하는 인생 여행지 홉스골' },
        { id: 'Y7GRys3mI3o', badge: 'Shorts', title: '홉스골 가는 길에서 찍은 찐 오프로드' },
        { id: 'cczeHqDRQ4M', badge: 'Shorts', title: '몽골에서 만난 길뭉이' },
        { id: 'qxE8cIB5KGI', badge: 'Shorts', title: '오늘 밤, 주인공은 은하수입니다' },
    ],
};

export const videoLink = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const shortLink = (id: string) => `https://www.youtube.com/shorts/${id}`;
export const videoThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
/** 쇼츠는 세로 썸네일(없으면 hqdefault로 바꿔 끼운다). */
export const shortThumb = (id: string) => `https://i.ytimg.com/vi/${id}/oar2.jpg`;

/** 검색 주제(PC 해시태그 · 모바일 동그라미). keys는 사진을 고를 여행지 이름, q는 검색어. */
/** 사진(image)이 있으면 그 사진(2026-12-01 오너가 고른 사진, public/img/guide/topic-*.webp), 없으면 여행지 사진(keys). */
export interface GuideTopic { label: string; q: string; keys: string[]; image?: string }
export const GUIDE_TOPICS: GuideTopic[] = [
    { label: '은하수', q: '은하수', keys: ['은하수'] },
    { label: '고비사막', q: '고비', keys: ['홍고린엘스', '고비'], image: '/img/guide/topic-gobi.webp' },
    { label: '홉스골', q: '홉스골', keys: ['홉스골'] },
    { label: '겨울여행', q: '겨울', keys: ['테르힝', '테를지'] },
    { label: '게르', q: '게르', keys: ['게르'], image: '/img/guide/topic-ger.webp' },
    { label: '온천', q: '온천', keys: ['온천'], image: '/img/guide/topic-hotspring.webp' },
    { label: '승마', q: '승마', keys: ['승마'], image: '/img/guide/topic-horse.webp' },
    { label: '낙타 체험', q: '낙타', keys: ['낙타'], image: '/img/guide/topic-camel.webp' },
    { label: '모래썰매', q: '모래', keys: ['샌드보드'], image: '/img/guide/topic-sandboard.webp' },
    { label: '하르허링', q: '하르허링', keys: ['에르덴조'], image: '/img/guide/topic-kharkhorin.webp' },
    { label: '몽골 전통', q: '전통', keys: ['민속'], image: '/img/guide/topic-tradition.webp' },
    { label: '칭기즈칸', q: '칭기즈칸', keys: ['칭기즈'], image: '/img/guide/topic-chinggis.webp' },
];

/** 같은 곳을 다르게 쓰는 이름(홉스골·훕스골·홉스굴)도 함께 찾는다. */
const SEARCH_ALIASES: Record<string, string[]> = {
    홉스골: ['훕스골', '홉스굴', '흡스골'], 훕스골: ['홉스골'], 고비: ['남고비', '사막'], 울란바토르: ['울란바타르'],
    하르허링: ['하르허린', '카라코룸', '에르덴조'], 칭기즈칸: ['칭기스칸', '칭기즈', '칭기스', '기마상', '기마동상'], 모래: ['샌드보드', '모래썰매'],
    전통: ['유목', '민속', '나담'],
};
export const guideNeedles = (query: string) => {
    const q = query.trim().toLowerCase();
    return q ? [q, ...(SEARCH_ALIASES[q] ?? [])] : [];
};

/** ‘[몽골여행] 제목 | 부제’ → 제목·부제 */
export function splitGuideTitle(title: string): { title: string; sub: string } {
    const plain = (title || '').replace(/^\s*\[[^\]]{1,12}\]\s*/, '').trim();
    const at = plain.indexOf(' | ');
    return at > 0 ? { title: plain.slice(0, at).trim(), sub: plain.slice(at + 3).trim() } : { title: plain, sub: '' };
}

/**
 * 블로그 칸 배경 사진: 분류에 맞는 여행지 사진을 고른다. 같은 분류 안에서는 차례대로 다른 여행지·다른 사진을 써서 겹치지 않게 한다.
 * 맞는 사진이 없으면 ''(칸은 어두운 바탕만 칠한다).
 */
export function blogPhotos(pick: (keys: string[], index?: number) => string, posts: BlogPost[]): string[] {
    const seen: Record<string, number> = {};
    return posts.map((p) => {
        if (p.image) return p.image;
        const n = (seen[p.kind] = (seen[p.kind] ?? -1) + 1);
        const keys = BLOG_PHOTO_KEYS[p.kind];
        for (let k = 0; k < keys.length; k++) {
            const src = pick([keys[(n + k) % keys.length]], Math.floor(n / keys.length));
            if (src) return src;
        }
        return '';
    });
}

export interface MediaHits {
    blogs: BlogPost[];
    videos: (GuideVideo & { short: boolean })[];
}

/** 블로그 글·영상·쇼츠에서 검색어를 찾는다(제목·분류·꼬리표, 홉스골=훕스골 같은 별칭 포함). 같은 영상은 한 번만. */
export function searchMedia(query: string, media: GuideMedia): MediaHits {
    const { blogs: BLOG_POSTS, videos: VIDEOS, shorts: SHORTS } = media;
    const needles = guideNeedles(query);
    if (!needles.length) return { blogs: [], videos: [] };
    const hit = (text: string) => needles.some((n) => text.toLowerCase().includes(n));
    const blogs = BLOG_POSTS.filter((b) => hit(`${b.title} ${b.series} ${b.kind}`));
    const seen = new Set<string>();
    const videos = [
        ...(Object.entries(VIDEOS) as [VideoKind, GuideVideo[]][]).flatMap(([k, list]) => list.map((v) => ({ ...v, tab: k, short: false }))),
        ...(Object.entries(SHORTS) as [ShortKind, GuideVideo[]][]).flatMap(([k, list]) => list.map((v) => ({ ...v, tab: k, short: true }))),
    ].filter((v) => hit(`${v.title} ${v.badge} ${v.tab}`) && !seen.has(v.id) && !!seen.add(v.id))
        .map((v) => ({ id: v.id, badge: v.badge, title: v.title, short: v.short }));
    return { blogs, videos };
}

// ───────────── 관리자 ‘여행 가이드 관리’가 저장하는 목록 ─────────────

export const GUIDE_MEDIA_KEY = 'guide_media_v1';
export const BLOG_KINDS = BLOG_TABS.filter((k): k is BlogKind => k !== '전체');
export const MEDIA_MAX = 300;

export interface BlogEntry extends BlogPost { key: string; hidden?: boolean }
export interface VideoEntry extends GuideVideo { kind: VideoKind; hidden?: boolean }
export interface ShortEntry extends GuideVideo { kind: ShortKind; hidden?: boolean }
export interface GuideMediaSettings { blogs: BlogEntry[]; videos: VideoEntry[]; shorts: ShortEntry[] }
/** 고객 화면이 쓰는 모양(숨긴 것은 빠진다) */
export interface GuideMedia { blogs: BlogPost[]; videos: Record<VideoKind, GuideVideo[]>; shorts: Record<ShortKind, GuideVideo[]> }

const YT_ID = /^[\w-]{11}$/;
/** 유튜브 주소(watch?v= · youtu.be/ · shorts/ · embed/ · live/)나 영상 id에서 11자리 id를 꺼낸다. 아니면 ''. */
export function youtubeIdOf(input: string): string {
    const text = (input || '').trim();
    if (YT_ID.test(text)) return text;
    let url: URL;
    try { url = new URL(text.startsWith('http') ? text : `https://${text}`); } catch { return ''; }
    const host = url.hostname.replace(/^(www|m|music)\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        id = url.searchParams.get('v') || '';
        const [, kind, rest] = url.pathname.split('/');
        if (!id && ['shorts', 'embed', 'live', 'v'].includes(kind)) id = rest || '';
    }
    return YT_ID.test(id) ? id : '';
}
/** https 주소만 */
export const safeHttps = (url: string) => (/^https:\/\/[^\s"'<>]+$/.test((url || '').trim()) ? url.trim() : '');
const safeImage = (url: unknown) => (typeof url === 'string' && (url.startsWith('/') && !url.startsWith('//') || safeHttps(url)) ? url.trim() : '');
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const newKey = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function defaultGuideMedia(): GuideMediaSettings {
    return {
        blogs: DEFAULT_BLOG_POSTS.map((b, i) => ({ ...b, key: `blog-default-${i + 1}` })),
        videos: VIDEO_TABS.flatMap((kind) => DEFAULT_VIDEOS[kind].map((v) => ({ ...v, kind }))),
        shorts: SHORT_TABS.flatMap((kind) => DEFAULT_SHORTS[kind].map((v) => ({ ...v, kind }))),
    };
}

/** 저장된 값(JSON 글자나 객체)을 검사해 읽는다. 없거나 깨졌으면 처음 값. 맞지 않는 줄은 버린다. */
export function parseGuideMedia(value: unknown): GuideMediaSettings {
    let raw: unknown = value;
    if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = null; } }
    if (!raw || typeof raw !== 'object') return defaultGuideMedia();
    const obj = raw as Record<string, unknown>;
    const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, MEDIA_MAX) : null);
    const blogsIn = list(obj.blogs), videosIn = list(obj.videos), shortsIn = list(obj.shorts);
    if (!blogsIn && !videosIn && !shortsIn) return defaultGuideMedia();
    const keys = new Set<string>();
    const blogs: BlogEntry[] = (blogsIn ?? []).flatMap((b) => {
        const r = (b ?? {}) as Record<string, unknown>;
        const kind = BLOG_KINDS.includes(r.kind as BlogKind) ? (r.kind as BlogKind) : null;
        const href = safeHttps(String(r.href ?? ''));
        const title = text(r.title, 80);
        if (!kind || !href || !title) return [];
        let key = text(r.key, 40) || newKey();
        if (keys.has(key)) key = newKey();
        keys.add(key);
        const image = safeImage(r.image);
        return [{ key, kind, href, title, series: text(r.series, 30) || kind, ...(image ? { image } : {}), ...(r.hidden ? { hidden: true } : {}) }];
    });
    const vids = <K extends string>(items: unknown[] | null, kinds: K[], badge: (k: K) => string) => {
        const seen = new Set<string>();
        return (items ?? []).flatMap((v) => {
            const r = (v ?? {}) as Record<string, unknown>;
            const id = youtubeIdOf(String(r.id ?? ''));
            const kind = kinds.includes(r.kind as K) ? (r.kind as K) : null;
            const title = text(r.title, 100);
            if (!id || !kind || !title || seen.has(id)) return [];
            seen.add(id);
            return [{ id, kind, title, badge: text(r.badge, 30) || badge(kind), ...(r.hidden ? { hidden: true } : {}) }];
        });
    };
    return {
        blogs: blogsIn ? blogs : defaultGuideMedia().blogs,
        videos: videosIn ? vids(videosIn, VIDEO_TABS, (k) => k) : defaultGuideMedia().videos,
        shorts: shortsIn ? vids(shortsIn, SHORT_TABS, () => 'Shorts') : defaultGuideMedia().shorts,
    };
}

export const serializeGuideMedia = (settings: GuideMediaSettings) => JSON.stringify(parseGuideMedia(settings));

/** 고객 화면용: 숨긴 것을 빼고 분류별로 묶는다(저장한 순서 그대로) */
export function visibleGuideMedia(settings: GuideMediaSettings): GuideMedia {
    const strip = <T extends { hidden?: boolean }>(items: T[]) => items.filter((x) => !x.hidden);
    const group = <K extends string>(items: (GuideVideo & { kind: K; hidden?: boolean })[], kinds: K[]) =>
        Object.fromEntries(kinds.map((k) => [k, strip(items).filter((v) => v.kind === k).map(({ id, badge, title }) => ({ id, badge, title }))])) as Record<K, GuideVideo[]>;
    return {
        blogs: strip(settings.blogs).map(({ kind, series, title, href, image }) => ({ kind, series, title, href, ...(image ? { image } : {}) })),
        videos: group(settings.videos, VIDEO_TABS),
        shorts: group(settings.shorts, SHORT_TABS),
    };
}

/** 처음 값 그대로 고객 화면용(설정을 읽기 전·테스트) */
export const DEFAULT_GUIDE_MEDIA: GuideMedia = visibleGuideMedia(defaultGuideMedia());
