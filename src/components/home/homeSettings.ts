/**
 * 관리자가 정하는 홈 설정(2026-11-25, 2026-12-14 개수 자유·투어 직접 고르기): 테마 줄 · 이달의 추천 PICK 탭 · 혜택 배너 · 영상 PLAY LIST.
 * 관리자 ‘사이트 관리 → 홈 화면 관리’에서 고치고, 설정 표(settings)의 `home_v2` 한 칸에 JSON으로 저장한다(GET/PUT /api/settings).
 * 테마 줄(0~THEME_MAX개)·PICK 탭(0~PICK_MAX개)은 자리마다 투어를 직접 고르거나(productIds, 고른 순서대로) 카테고리 하나를 고른다.
 * 둘 다 비었으면 처음 자리(기본 2줄·3탭)만 상품 이름·분류·태그의 낱말로 묶고(homeContent.ts의 THEME_WORDS), 더한 자리는 비어 있다.
 * 저장한 적이 없거나 값이 깨졌으면 homeContent.ts의 기본 문구·사진·배너를 쓴다.
 */
import type { Category } from '../../types/category';
import { normalizeBandColor } from './bandColors';
import { BENEFIT_BANDS, HOME_IMG, HOME_VIDEOS, PICK_TABS, THEME_ROWS, inTheme, type ThemeKey, type ThemeProductLike } from './homeContent';

export const HOME_SETTING_KEY = 'home_v2';
export const BAND_MAX = 8;
export const VIDEO_MAX = 12;
export const THEME_MAX = 8;
export const PICK_MAX = 8;
/** 한 자리에 직접 고를 수 있는 투어 수. */
export const SLOT_PRODUCT_MAX = 24;

export interface HomeThemeRow {
    title: string;
    sub: string;
    /** 큰 사진. */
    image: string;
    /** 이 줄에 상품을 보여 줄 카테고리 id. 비우면 낱말로 자동으로 묶는다. */
    categoryId: string;
    /** 직접 고른 투어(상품 id, 보여 줄 순서). 있으면 카테고리보다 먼저다. */
    productIds: string[];
}

export interface HomePickTab {
    label: string;
    categoryId: string;
    productIds: string[];
}

export interface HomeBand {
    id: string;
    /** 두 줄 제목(줄 바꿈은 \n). */
    title: string;
    /** 휴대폰용 짧은 제목. 비우면 title을 쓴다. */
    titleShort: string;
    tags: string;
    /** 큰 동그란 사진. */
    image: string;
    /** 작은 동그란 사진(PC에만 보인다). */
    image2: string;
    alt: string;
    /** 누르면 가는 곳: 사이트 안 경로(/…)나 https 주소. 비우면 눌리지 않는다. */
    link: string;
    /** 바탕색(#RRGGBB). 비우면 기본 민트(bandColors.ts의 DEFAULT_BAND_BG). 어두운 색이면 글자는 흰색으로. */
    bg: string;
}

export interface HomeVideo {
    id: string;
    title: string;
    /** 해시태그 문구(예: #초원질주 #승마). */
    tags: string;
    /** 영상 주소(https). 비우면 홈에 ‘준비 중’으로 보이고 눌리지 않는다. */
    url: string;
    /** 직접 올린 썸네일. 비우면 유튜브 썸네일을 쓰고, 유튜브 주소가 아니면 기본 사진을 쓴다. */
    image: string;
}

export interface HomeSettings {
    /** 테마 줄(0~THEME_MAX개, 순서대로). 빈 배열로 저장하면 홈에 테마 줄이 없다. */
    themeRows: HomeThemeRow[];
    /** 이달의 추천 PICK의 ‘전체’ 다음 탭(0~PICK_MAX개). */
    pickTabs: HomePickTab[];
    /** 혜택 배너. 빈 배열로 저장하면 홈에서 이 띠가 빠진다. */
    bands: HomeBand[];
    /** 영상 PLAY LIST. 빈 배열로 저장하면 홈에서 이 구역이 빠진다. */
    videos: HomeVideo[];
}

/** 자리마다 카테고리를 고르지 않았을 때 쓰는 낱말 묶음. */
export const ROW_FALLBACK: ThemeKey[] = THEME_ROWS.map((row) => row.theme);
export const PICK_FALLBACK: ThemeKey[] = PICK_TABS.filter((tab) => tab.id !== 'all').map((tab) => tab.id as ThemeKey);
/** PICK 탭 사진(PC 왼쪽 알약 배경). 자리마다 고정, 탭이 더 많으면 돌려 쓴다. */
export const PICK_TAB_IMAGES: string[] = PICK_TABS.filter((tab) => tab.id !== 'all').map((tab) => tab.image);
export const pickTabImage = (index: number) => PICK_TAB_IMAGES[index % PICK_TAB_IMAGES.length] || PICK_TABS[0].image;
/** 더한 테마 줄의 기본 큰 사진(기본 줄 사진을 돌려 쓴다). */
export const themeRowImage = (index: number) => THEME_ROWS[index % THEME_ROWS.length].image;

export const DEFAULT_BANDS: HomeBand[] = BENEFIT_BANDS.map((band, i) => ({ id: `band-default-${i + 1}`, ...band, bg: '' }));

export const defaultHomeSettings = (): HomeSettings => ({
    themeRows: THEME_ROWS.map((row) => ({ title: row.title, sub: row.sub, image: row.image, categoryId: '', productIds: [] })),
    pickTabs: PICK_TABS.filter((tab) => tab.id !== 'all').map((tab) => ({ label: tab.label, categoryId: '', productIds: [] })),
    bands: DEFAULT_BANDS.map((band) => ({ ...band })),
    videos: HOME_VIDEOS.map((video, i) => ({ id: `video-default-${i + 1}`, title: video.title, tags: video.tags, url: video.url, image: '' })),
});

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
const record = (value: unknown): Record<string, unknown> | null => (value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null);
/** 직접 고른 투어 id 목록: 글자만, 같은 id는 한 번, 최대 SLOT_PRODUCT_MAX개. */
const idList = (value: unknown): string[] => {
    if (!Array.isArray(value)) return [];
    const ids = value.map((id) => text(id, 120).trim()).filter(Boolean);
    return [...new Set(ids)].slice(0, SLOT_PRODUCT_MAX);
};

/** 저장된 값(JSON 글자 또는 객체)을 화면이 쓰는 모양으로 고른다. 모르는 값은 버리고, 빈 칸은 기본값으로 채운다. */
export function parseHomeSettings(value: unknown): HomeSettings {
    let raw = value;
    if (typeof raw === 'string') {
        try { raw = JSON.parse(raw); } catch { raw = null; }
    }
    const settings = defaultHomeSettings();
    const source = record(raw);
    if (!source) return settings;

    // 처음 자리(기본 2줄·3탭)는 빈 칸·깨진 값을 기본값으로 채우고, 더한 자리는 제목·이름이 없으면 뺀다.
    if (Array.isArray(source.themeRows)) {
        const defaults = settings.themeRows;
        settings.themeRows = (source.themeRows as unknown[]).slice(0, THEME_MAX).map((value, i) => {
            const fallback = defaults[i];
            const row = record(value);
            if (!row) return fallback ? { ...fallback } : null;
            return {
                title: text(row.title, 60).trim() || fallback?.title || '',
                sub: text(row.sub, 120),
                image: text(row.image, 600) || fallback?.image || themeRowImage(i),
                categoryId: text(row.categoryId, 120),
                productIds: idList(row.productIds),
            };
        }).filter((row): row is HomeThemeRow => !!row && !!row.title);
    }
    if (Array.isArray(source.pickTabs)) {
        const defaults = settings.pickTabs;
        settings.pickTabs = (source.pickTabs as unknown[]).slice(0, PICK_MAX).map((value, i) => {
            const fallback = defaults[i];
            const tab = record(value);
            if (!tab) return fallback ? { ...fallback } : null;
            return { label: text(tab.label, 20).trim() || fallback?.label || '', categoryId: text(tab.categoryId, 120), productIds: idList(tab.productIds) };
        }).filter((tab): tab is HomePickTab => !!tab && !!tab.label);
    }
    if (Array.isArray(source.bands)) {
        settings.bands = source.bands
            .map(record)
            .filter((band): band is Record<string, unknown> => !!band)
            .map((band, i) => ({
                id: text(band.id, 60) || `band-${i + 1}`,
                title: text(band.title, 120), titleShort: text(band.titleShort, 120), tags: text(band.tags, 120),
                image: text(band.image, 600), image2: text(band.image2, 600), alt: text(band.alt, 120), link: text(band.link, 600),
                bg: normalizeBandColor(text(band.bg, 20)),
            }))
            .filter((band) => band.title.trim())
            .slice(0, BAND_MAX);
    }
    if (Array.isArray(source.videos)) {
        settings.videos = source.videos
            .map(record)
            .filter((video): video is Record<string, unknown> => !!video)
            .map((video, i) => ({
                id: text(video.id, 60) || `video-${i + 1}`,
                title: text(video.title, 80), tags: text(video.tags, 80), url: text(video.url, 600).trim(), image: text(video.image, 600),
            }))
            .filter((video) => video.title.trim())
            .slice(0, VIDEO_MAX);
    }
    return settings;
}

/** 유튜브 주소에서 영상 id를 꺼낸다(watch?v= · youtu.be/ · shorts/ · embed/ · live/). 유튜브가 아니면 빈 글자. */
export function youtubeId(url: string): string {
    let parsed: URL;
    try { parsed = new URL((url || '').trim()); } catch { return ''; }
    const host = parsed.hostname.replace(/^(www\.|m\.|music\.)/, '');
    const ok = (id: string | null | undefined) => (id && /^[\w-]{11}$/.test(id) ? id : '');
    if (host === 'youtu.be') return ok(parsed.pathname.split('/')[1]);
    if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return '';
    if (parsed.pathname === '/watch') return ok(parsed.searchParams.get('v'));
    const [, kind, id] = parsed.pathname.split('/');
    return ['shorts', 'embed', 'live', 'v'].includes(kind) ? ok(id) : '';
}

/** 영상 링크로 쓸 수 있는 주소(https만). 그 밖은 빈 글자 — ‘준비 중’ 카드가 된다. */
export const safeVideoLink = (url: string) => (/^https:\/\/[^\s]+$/.test((url || '').trim()) ? url.trim() : '');

const VIDEO_FALLBACK_IMAGES = [HOME_IMG.steppeRiders, HOME_IMG.winterGer, HOME_IMG.miniDesert, HOME_IMG.winterLake, HOME_IMG.steppeGallop, HOME_IMG.winterForest];

/** 영상 카드 썸네일: 직접 올린 사진 → 유튜브 썸네일 → 자리별 기본 사진. */
export function videoThumb(video: Pick<HomeVideo, 'image' | 'url'>, index: number): string {
    if (video.image) return video.image;
    const id = youtubeId(video.url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : VIDEO_FALLBACK_IMAGES[index % VIDEO_FALLBACK_IMAGES.length];
}

/** 저장할 JSON 글자. 제목 없는 혜택 배너는 뺀다. */
export const serializeHomeSettings = (settings: HomeSettings) => JSON.stringify(parseHomeSettings(settings));

type CategoryLike = Pick<Category, 'id' | 'name'>;
const inCategory = (p: ThemeProductLike, c: CategoryLike) => p.category === c.name || p.category === c.id;

/** 고른 카테고리(있으면)와 자리 이름. 지워진 카테고리는 없는 것으로 본다. */
export const findCategory = <C extends CategoryLike>(categories: C[], categoryId: string): C | undefined =>
    categoryId ? categories.find((c) => c.id === categoryId) : undefined;

/** 한 자리(테마 줄·PICK 탭)의 상품 고르기 값. */
export interface SlotPick { categoryId: string; productIds?: string[] }

/** 자리 번호의 낱말 묶음(처음 자리만 있다). */
export const rowFallback = (index: number): ThemeKey | undefined => ROW_FALLBACK[index];
export const pickFallback = (index: number): ThemeKey | undefined => PICK_FALLBACK[index];

/**
 * 그 자리에 보일 상품: 직접 고른 투어(고른 순서, 받은 목록에 있는 것만 — 판매 중이 아니면 빠진다) →
 * 고른 카테고리의 상품 → 낱말로 묶은 상품(fallback이 있을 때만). 카테고리·낱말 상품은 받은 순서 그대로.
 */
export function slotProducts<P extends ThemeProductLike & { id?: string | number }>(products: P[], categories: CategoryLike[], slot: SlotPick | string, fallback?: ThemeKey): P[] {
    const pick: SlotPick = typeof slot === 'string' ? { categoryId: slot } : slot;
    const ids = pick.productIds || [];
    if (ids.length) {
        const byId = new Map(products.map((p) => [String(p.id), p]));
        const chosen = ids.map((id) => byId.get(id)).filter((p): p is P => !!p);
        if (chosen.length) return chosen;
    }
    const category = findCategory(categories, pick.categoryId);
    if (category) return products.filter((p) => inCategory(p, category));
    return fallback ? products.filter((p) => inTheme(p, fallback)) : [];
}

/** 줄 사진·‘전체 보기’가 가는 곳: 카테고리를 골랐으면 그 카테고리 페이지, 아니면 전체 상품. */
export const slotLink = (categories: CategoryLike[], categoryId: string) => {
    const category = findCategory(categories, categoryId);
    return category ? `/category/${category.id}` : '/products';
};

/** 배너 링크로 쓸 수 있는 주소만 돌려준다(사이트 안 경로 또는 https). 그 밖은 빈 글자 — 눌리지 않는 배너가 된다. */
export const safeBandLink = (link: string) => {
    const value = (link || '').trim();
    return /^\/(?!\/)/.test(value) || /^https:\/\//.test(value) ? value : '';
};
