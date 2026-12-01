/**
 * 후기의 ‘동행 유형’·‘좋았던 점’ 고르기 항목(2026-11-27, 디자인 ‘투어 상품 상세’의 여행 후기 요약 상자).
 * 고객은 후기를 쓸 때 고르고(`reviews.companion` 한 개 · `reviews.liked_points` 여러 개 — 항목 id를 저장한다),
 * 상품 상세는 그 수를 세어 요약 상자에 보여 준다. 항목 목록은 관리자 ‘후기 관리 → 고르기 항목’에서 고치고
 * 설정 표 `review_options` 한 칸(JSON)에 둔다. 저장한 적이 없으면 아래 기본 목록을 쓴다.
 * 이름만 고치면 id가 그대로라 이미 받은 후기의 집계가 이어진다.
 */
export const REVIEW_OPTIONS_KEY = 'review_options';
export const REVIEW_OPTION_MAX = 12;
export const REVIEW_OPTION_LABEL_MAX = 30;

export interface ReviewOption {
    id: string;
    label: string;
}

export interface ReviewOptions {
    /** 동행 유형 — 요약 상자에 ‘"가족 여행"으로 좋아요’처럼 들어가므로 ‘… 여행’ 꼴 이름이 자연스럽다 */
    companions: ReviewOption[];
    /** 좋았던 점 */
    points: ReviewOption[];
}

export const DEFAULT_REVIEW_OPTIONS: ReviewOptions = {
    companions: [
        { id: 'family', label: '가족 여행' },
        { id: 'parents', label: '부모님 효도 여행' },
        { id: 'kids', label: '아이 동반 여행' },
        { id: 'couple', label: '커플 여행' },
        { id: 'friends', label: '친구 여행' },
        { id: 'solo', label: '혼자 여행' },
    ],
    points: [
        { id: 'food', label: '현지 음식이 맛있어요' },
        { id: 'price', label: '가격이 합리적이에요' },
        { id: 'schedule', label: '일정이 알차요' },
        { id: 'stay', label: '객실이 깨끗해요' },
        { id: 'guide', label: '현지 가이드가 배려 깊고 세심해요' },
        // 후기 작성 디자인(2026-12)의 여섯째 칸
        { id: 'view', label: '풍경이 멋져요' },
    ],
};

const cleanId = (value: unknown) => String(value ?? '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);

function cleanList(value: unknown): ReviewOption[] {
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    const out: ReviewOption[] = [];
    for (const item of value) {
        const row = (item ?? {}) as Partial<ReviewOption>;
        const id = cleanId(row.id);
        const label = String(row.label ?? '').replace(/\s+/g, ' ').trim().slice(0, REVIEW_OPTION_LABEL_MAX);
        if (!id || !label || seen.has(id)) continue;
        seen.add(id);
        out.push({ id, label });
        if (out.length >= REVIEW_OPTION_MAX) break;
    }
    return out;
}

/** 설정 값(JSON 글자 또는 객체) → 항목 목록. 못 읽거나 한쪽 목록이 비었으면 그쪽은 기본 목록. */
export function parseReviewOptions(raw: unknown): ReviewOptions {
    let value: unknown = raw;
    if (typeof raw === 'string') {
        try { value = JSON.parse(raw); } catch { value = null; }
    }
    const obj = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof ReviewOptions, unknown>>;
    const companions = cleanList(obj.companions);
    const points = cleanList(obj.points);
    return {
        companions: companions.length ? companions : DEFAULT_REVIEW_OPTIONS.companions,
        points: points.length ? points : DEFAULT_REVIEW_OPTIONS.points,
    };
}

/** 관리자가 새로 더하는 항목의 id(겹치지 않게) */
export function newReviewOptionId(existing: ReviewOption[]): string {
    const used = new Set(existing.map((o) => o.id));
    for (let n = existing.length + 1; ; n++) {
        const id = `opt${n}`;
        if (!used.has(id)) return id;
    }
}

/** 후기에 저장된 좋았던 점(JSON 글자 또는 배열) → id 목록 */
export function parseLikedPoints(value: unknown): string[] {
    let list: unknown = value;
    if (typeof value === 'string') {
        if (!value) return [];
        try { list = JSON.parse(value); } catch { return []; }
    }
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(list.map(cleanId).filter(Boolean))).slice(0, REVIEW_OPTION_MAX);
}

export const cleanCompanion = cleanId;

/** ‘가족 여행’ → ‘으로’, ‘친구’ → ‘로’ (받침에 맞춘 조사) */
export function roParticle(word: string): '으로' | '로' {
    const last = word.trim().slice(-1);
    const code = last.charCodeAt(0);
    if (Number.isNaN(code) || code < 0xac00 || code > 0xd7a3) return '로';
    const jong = (code - 0xac00) % 28;
    return jong === 0 || jong === 8 ? '로' : '으로';
}

export interface ReviewTagSummary {
    /** 가장 많이 고른 동행 유형 이름(없으면 빈 글자) */
    companion: string;
    /** 한 번이라도 고른 좋았던 점 — 항목 목록 순서 그대로 */
    points: { id: string; label: string; count: number }[];
}

/** 후기들에서 동행 유형·좋았던 점을 센다. 지금 항목 목록에 없는 id(지운 항목)는 세지 않는다. */
export function summariseReviewTags(reviews: { companion: string; liked: string[] }[], options: ReviewOptions): ReviewTagSummary {
    const companionCount = new Map<string, number>();
    const pointCount = new Map<string, number>();
    for (const r of reviews) {
        if (r.companion) companionCount.set(r.companion, (companionCount.get(r.companion) ?? 0) + 1);
        for (const id of r.liked) pointCount.set(id, (pointCount.get(id) ?? 0) + 1);
    }
    let top: ReviewOption | undefined;
    for (const option of options.companions) {
        const count = companionCount.get(option.id) ?? 0;
        if (count > 0 && (!top || count > (companionCount.get(top.id) ?? 0))) top = option;
    }
    return {
        companion: top?.label ?? '',
        points: options.points.map((o) => ({ ...o, count: pointCount.get(o.id) ?? 0 })).filter((o) => o.count > 0),
    };
}
