import { useMemo, useState } from 'react';
import { SD } from '../site-seed/seed';
import { ALL, categoryLabel, categoryTabs } from '../magazine/magazineShared';
import { guideNeedles, splitGuideTitle } from './guideMedia';
export { blogPhotos } from './guideMedia';
import { SITE, clockText, dayText, durationText, mongoliaCalendarDate, monthCells, nextGoodNight, nightInfo, verdictOf, WEEKDAYS } from './milkyCalendar';

/** 여행 가이드 화면의 PC·모바일 공통 상태(가이드 목록 거르기 · 은하수 달력). */
export interface GuideArticle {
    id: string;
    title: string;
    description: string;
    content?: string;
    category: string;
    image: string;
    isFeatured?: boolean;
    author?: string;
    createdAt?: string;
}

export const GUIDE_MINT = '#12B28C';
export const GUIDE_MINT_TEXT = '#0A8A6B';
export const GUIDE_BEST_BG = '#E3F6F0';
/** 블로그 이웃 추가 띠 바탕 */
export const GUIDE_CTA_BG = '#EAFBF4';

const plain = (html = '') => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');

export function useGuideList(magazines: GuideArticle[], categories: string[]) {
    const [cat, setCat] = useState(ALL);
    const [query, setQuery] = useState('');
    const texts = useMemo(() => new Map(magazines.map((m) => [m.id, `${m.title} ${m.description} ${plain(m.content)}`.toLowerCase()])), [magazines]);

    const needles = guideNeedles(query);
    const matches = (m: GuideArticle) => !needles.length || needles.some((n) => (texts.get(m.id) || '').includes(n));
    const searched = magazines.filter(matches);
    const items = searched.filter((m) => cat === ALL || categoryLabel(m.category) === cat);
    // 관리자가 ‘인기 게시물’로 고른 글이 있으면 맨 앞(큰 칸)에 둔다
    const lead = Math.max(0, items.findIndex((m) => m.isFeatured));
    const ordered = items.length ? [items[lead], ...items.filter((_, i) => i !== lead)] : [];
    const tabs = [ALL, ...categoryTabs(categories)].map((label) => ({
        label,
        count: label === ALL ? searched.length : searched.filter((m) => categoryLabel(m.category) === label).length,
    }));
    return {
        cat, setCat, query, setQuery, tabs,
        feature: ordered[0], side: ordered.slice(1, 4), more: ordered.slice(4), total: ordered.length,
        reset: () => { setCat(ALL); setQuery(''); },
    };
}

export const articleView = (m: GuideArticle) => {
    const t = splitGuideTitle(m.title);
    const d = m.createdAt ? new Date(m.createdAt) : null;
    const date = d && !Number.isNaN(d.getTime()) ? `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}` : '';
    return { title: t.title, sub: t.sub || m.description, cat: categoryLabel(m.category) || '여행 가이드', date, author: m.author || '몽골리아 은하수' };
};

export function useMilkyCalendar() {
    const [offset, setOffset] = useState(0);
    const [picked, setPicked] = useState<Date | null>(null);
    // 현지 밤에 맞춰 표준시 UTC+8의 날짜를 사용한다.
    const now = mongoliaCalendarDate();
    const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    const view = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const y = view.getFullYear(), m = view.getMonth();
    // 한 달 계산(밤마다 10분 간격 해·달·은하수 높이)은 달이 바뀔 때만 다시 한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const cells = useMemo(() => monthCells(y, m, now), [y, m, todayKey]);
    const nights = cells.flatMap((c) => (c ? [c.info] : []));
    const firstRecommended = nights.find(n => n.recommendation.marked);
    const fallback = offset === 0 ? now : new Date(y, m, firstRecommended?.day ?? 1);
    const sel = picked?.getFullYear() === y && picked.getMonth() === m ? picked : fallback;
    const selKey = `${sel.getFullYear()}-${sel.getMonth()}-${sel.getDate()}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const info = useMemo(() => nightInfo(sel.getFullYear(), sel.getMonth(), sel.getDate()), [selKey]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const next = useMemo(() => nextGoodNight(now, 'recommended') ?? null, [todayKey]);
    const isToday = selKey === todayKey;
    return {
        title: `${y}년 ${m + 1}월`, monthLabel: `${m + 1}월`, weekdays: WEEKDAYS, site: SITE.name,
        cells,
        prev: () => { setPicked(null); setOffset(v => v - 1); }, next: () => { setPicked(null); setOffset(v => v + 1); },
        today: () => { setOffset(0); setPicked(null); },
        pick: (day: number) => setPicked(new Date(y, m, day)),
        isPicked: (day: number) => sel.getFullYear() === y && sel.getMonth() === m && sel.getDate() === day,
        selLabel: isToday ? '오늘 밤' : '고른 밤', selText: dayText(sel), info,
        verdict: info.recommendation.marked ? '은하수·별 관측 추천일' : info.kind === 'milky' ? '은하수 중심부를 살펴볼 수 있는 밤' : verdictOf(info), illumPct: info.recommendation.illumination, moonlessText: info.recommendation.darkMinutes ? durationText(info.recommendation.darkMinutes) : '없음',
        darkText: info.darkFrom === null ? '-' : `${clockText(info.darkFrom)} ~ ${clockText(info.darkTo)}`,
        milkyText: info.milkyFrom === null ? '이 밤엔 은하수 중심부가 어두운 하늘에 뜨지 않아요' : `${clockText(info.milkyFrom)} ~ ${clockText(info.milkyTo)} (${durationText(info.milkyMinutes)})`,
        nextText: next ? dayText(next.date) : '200일 안에 없어요', nextD: next ? (next.days === 0 ? '오늘' : `D-${next.days}`) : '',
        goNext: () => { if (!next) return; const d = next.date; setOffset((d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth()); setPicked(d); },
    };
}


/** 검은 바탕 · 흰 글자로 고르는 둥근 칩 */
export const chipStyle = (on: boolean, height = 40) => ({
    flex: 'none', height, padding: height > 38 ? '0 18px' : '0 14px', borderRadius: 9999, border: `1px solid ${on ? SD.gray900 : SD.gray300}`,
    background: on ? SD.gray900 : SD.white, color: on ? SD.white : SD.gray800, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
} as const);



/** 사진이 없을 때 칸 바탕 */
export const BLOG_TILE_BG = `linear-gradient(135deg, ${SD.gray800} 0%, ${SD.mint950} 100%)`;

/**
 * 여행 가이드 첫 화면 사진(2026-12-01 오너가 고른 사진, public/img/guide).
 * PC는 네 칸 순서대로: 왼쪽 큰 칸 · 오른쪽 위 · 오른쪽 큰 칸 · 왼쪽 아래. 모바일은 한 장.
 */
const GUIDE_IMG = '/img/guide';
export const GUIDE_HERO_IMAGES = [
    `${GUIDE_IMG}/hero-camel-dunes.webp`,
    `${GUIDE_IMG}/hero-sandboard.webp`,
    `${GUIDE_IMG}/hero-camel-ride.webp`,
    `${GUIDE_IMG}/hero-camel-camp.webp`,
];
export const GUIDE_HERO_MOBILE = `${GUIDE_IMG}/hero-camel-ride.webp`;

/** 가이드 글 중 검색어가 제목·요약·본문에 있는 글(홉스골=훕스골 같은 별칭 포함) */
export const searchArticles = (articles: GuideArticle[], query: string) => {
    const needles = guideNeedles(query);
    return needles.length ? articles.filter((m) => needles.some((n) => `${m.title} ${m.description} ${plain(m.content)}`.toLowerCase().includes(n))) : [];
};
