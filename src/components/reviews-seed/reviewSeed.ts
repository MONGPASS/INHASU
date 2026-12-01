import { useMemo, useState, type CSSProperties } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useMe } from '../mypage-desktop/useMyPageData';
import { useDesktopReviews, type DesktopReview } from '../reviews-desktop/reviewsData';

/** 후기 새 디자인의 민트 값(디자인 그대로). */
export const REVIEW_MINT = '#12B28C';
export const REVIEW_MINT_TEXT = '#075E4E';
export const REVIEW_MINT_SOFT = '#E3F6F0';
export const REVIEW_MINT_BG = '#F2FBF8';
export const REVIEW_ACCENT = '#0A8A6B';

/** 화면에서 숨기고 읽기 프로그램에만 읽히는 글자. */
export const srOnly: CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

/**
 * 후기 첫 화면 사진(오너가 고른 4장, public/img/reviews/). 순서는 PC 사진 묶음 자리 순서:
 * 왼쪽 위 · 오른쪽 위(낮은 칸) · 오른쪽 아래(긴 칸) · 왼쪽 아래. 휴대폰 첫 화면은 첫 장.
 */
export const REVIEW_HERO_IMAGES = ['/img/reviews/hero-camel-rest.webp', '/img/reviews/hero-camel-ride.webp', '/img/reviews/hero-deel-walk.webp', '/img/reviews/hero-horse-ger.webp'];

/** 좋았던 점 색 아이콘(오너가 준 그림, public/img/reviews/likes/<항목 id>.svg). 관리자가 더한 항목은 풍경 그림. */
const LIKE_ICON_IDS = new Set(['food', 'price', 'schedule', 'stay', 'guide', 'view']);
export const likeIconSrc = (id: string) => `/img/reviews/likes/${LIKE_ICON_IDS.has(id) ? id : 'view'}.svg`;

export type ReviewSort = 'new' | 'top' | 'helpful' | 'photo';

export interface ReviewPhoto {
    reviewId: string;
    img: string;
    author: string;
}

/** 목록 화면 자료: 통계 · 포토 후기 · 투어 칩 · 첫 화면 사진. */
export function useReviewBoard() {
    const { reviews, isLoading } = useDesktopReviews();
    return useMemo(() => {
        const count = reviews.length;
        const average = count ? (reviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1) : '0.0';
        const photos: ReviewPhoto[] = reviews.flatMap((r) => r.images.map((img) => ({ reviewId: r.id, img, author: r.author })));
        const tally = new Map<string, number>();
        for (const r of reviews) tally.set(r.productName, (tally.get(r.productName) || 0) + 1);
        const tours = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name]) => name);
        return { reviews, isLoading, count, average, photos, photoCount: photos.length, heroPhotos: REVIEW_HERO_IMAGES, tours };
    }, [reviews, isLoading]);
}

/** 거르기·정렬. 평점 높은순은 평점 → 도움 수, 도움 많은순은 도움 수 → 최신. */
export function filterReviews(list: DesktopReview[], tour: string, sort: ReviewSort, helpfulOf: (r: DesktopReview) => number) {
    let out = list.filter((r) => (!tour || r.productName === tour) && (sort !== 'photo' || r.images.length > 0));
    if (sort === 'top') out = [...out].sort((a, b) => b.rating - a.rating || helpfulOf(b) - helpfulOf(a) || b.createdAt - a.createdAt);
    if (sort === 'helpful') out = [...out].sort((a, b) => helpfulOf(b) - helpfulOf(a) || b.createdAt - a.createdAt);
    return out;
}

/** 로그인 화면으로 보내고 돌아올 자리를 넘긴다(AuthGuard와 같은 방식). */
export function useGoLogin() {
    const navigate = useNavigate();
    const location = useLocation();
    return () => navigate('/login', { state: { from: `${location.pathname}${location.search}${location.hash}` } });
}

/**
 * 목록 카드의 ‘도움이 돼요’. 로그인한 사람만 누를 수 있고(서버 규칙), 누르면 서버가 돌려준 수로 바꾼다.
 * 목록은 내가 누른 후기를 한꺼번에 읽는 API가 없어 처음에는 꺼진 모양이다.
 */
export function useHelpfulToggles() {
    const { data: me } = useMe();
    const goLogin = useGoLogin();
    const [state, setState] = useState<Record<string, { on: boolean; count: number }>>({});
    const [busy, setBusy] = useState<string>('');
    const isOn = (r: DesktopReview) => state[r.id]?.on ?? false;
    const countOf = (r: DesktopReview) => state[r.id]?.count ?? r.helpful;
    const toggle = async (r: DesktopReview) => {
        if (!me) return goLogin();
        if (busy) return;
        setBusy(r.id);
        try {
            const res = await api.reviews.toggleHelpful(r.id);
            setState((cur) => ({ ...cur, [r.id]: { on: Boolean(res.helpful), count: Number(res.helpful_count || 0) } }));
        } catch (e) {
            console.error('Failed to toggle helpful:', e);
        } finally {
            setBusy('');
        }
    };
    return { isOn, countOf, toggle, busy };
}

const SENTENCE = /[^.!?。！？\n]+[.!?。！？]*/g;

function sentencesOf(text: string) {
    return (text.match(SENTENCE) || []).map((s) => s.trim()).filter(Boolean);
}

/** 본문을 문단으로 나눈다. 줄바꿈이 없는 긴 글은 두세 문장씩 묶는다. */
export function reviewParagraphs(content: string): string[] {
    const lines = content.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    if (lines.length !== 1 || lines[0].length <= 220) return lines;
    const out: string[] = [];
    let cur = '';
    for (const s of sentencesOf(lines[0])) {
        cur = cur ? `${cur} ${s}` : s;
        if (cur.length >= 140) {
            out.push(cur);
            cur = '';
        }
    }
    if (cur) out.push(cur);
    return out;
}

/** 상세 제목: 고객이 쓴 제목, 없으면 본문 첫 문장(따옴표는 화면에서 붙인다). */
export function reviewHeadline(review: DesktopReview): string {
    if (review.title) return review.title;
    const first = sentencesOf(review.content)[0] || review.content;
    const clean = first.replace(/[.。]+$/, '').trim();
    return clean.length > 70 ? `${clean.slice(0, 68).trim()}…` : clean || `${review.author} 님의 후기`;
}

const QUOTE_WORDS = ['감사', '최고', '추천', '강추', '다시', '잊지 못', '행복', '고맙', '인생'];

export interface ReviewBody {
    before: string[];
    quote: string;
    after: string[];
}

/**
 * 디자인의 본문 순서: 문단 둘 → 강조 인용(감사·추천 같은 말이 든 한 문장, 본문에서 그 문장은 뺀다) → 사진 → 나머지 문단.
 * 글이 짧거나 고를 문장이 없으면 인용 없이 문단만.
 */
export function reviewBody(review: DesktopReview, headline: string): ReviewBody {
    const paragraphs = reviewParagraphs(review.content);
    let quote = '';
    if (review.content.length >= 160) {
        for (const p of paragraphs) {
            const hit = sentencesOf(p).find((s) => s.length >= 15 && s.length <= 90 && QUOTE_WORDS.some((w) => s.includes(w)) && !headline.startsWith(s.replace(/[.。]+$/, '').slice(0, 20)));
            if (hit) {
                quote = hit;
                break;
            }
        }
    }
    const rest = quote ? paragraphs.map((p) => p.replace(quote, '').replace(/\s{2,}/g, ' ').trim()).filter(Boolean) : paragraphs;
    return { before: rest.slice(0, 2), quote, after: rest.slice(2) };
}

/** 같은 투어 다른 후기 목록 주소. */
export const reviewsByTourHref = (tour: string) => `/reviews?tour=${encodeURIComponent(tour)}`;
