import { useEffect, useState, type RefObject } from 'react';
import { SITE } from '../magazine/magazineShared';
import { splitGuideTitle } from './guideMedia';

/**
 * 여행 가이드 상세(Claude Design ‘여행 가이드 상세’ PC·모바일, 2026-12-01)의 PC·모바일 공통 계산.
 * 화면은 magazine-desktop/MagazineArticleDesktop · magazine-mobile/MagazineArticleMobile.
 */
export const AUTHOR_FALLBACK = '몽골리아 은하수';
export const AUTHOR_ROLE = '현지 가이드 · 집필·감수';
export const AUTHOR_BLURB = '몽골 현지 여행 정보와 투어 운영 경험을 바탕으로, 여행 전에 도움이 되는 정보를 확인해 전해 드려요.';

/** 관리자 매거진의 태그(쉼표로 이어 저장) → ‘#겨울여행’ 목록 */
export const articleTags = (tag?: string) => [...new Set((tag || '').split(/[,，#]/).map((t) => t.trim()).filter(Boolean))].slice(0, 10);

/** 제목·부제(‘제목 | 부제’), 날짜(2026.11.30) */
export function articleHead(title: string, description: string, createdAt: string) {
    const t = splitGuideTitle(title);
    const d = createdAt ? new Date(createdAt) : null;
    const date = d && !Number.isNaN(d.getTime()) ? `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}` : '';
    return { title: t.title, sub: t.sub || description, date };
}

export const articleUrl = (id: string) => `${SITE}/travel-guide/${id}`;

/** 본문 구역 제목(h1·h2 — 글쓰기의 제목 1·2) 목차와 지금 읽는 자리. 본문이 그려진 뒤 DOM에서 읽는다. */
export function useArticleToc(bodyRef: RefObject<HTMLElement | null>, key: string, offset: number) {
    const [items, setItems] = useState<string[]>([]);
    const [active, setActive] = useState(0);
    useEffect(() => {
        const read = () => [...(bodyRef.current?.querySelectorAll('h1, h2') ?? [])].filter((el) => !el.closest('.not-prose') && (el.textContent || '').trim());
        const timer = window.setTimeout(() => setItems(read().map((el) => (el.textContent || '').trim())), 0);
        const onScroll = () => {
            const hs = read();
            let at = 0;
            hs.forEach((el, i) => { if (el.getBoundingClientRect().top - offset - 40 <= 0) at = i; });
            setActive(at);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { window.clearTimeout(timer); window.removeEventListener('scroll', onScroll); };
    }, [bodyRef, key, offset]);
    const jump = (n: number) => {
        const el = [...(bodyRef.current?.querySelectorAll('h1, h2') ?? [])].filter((h) => !h.closest('.not-prose') && (h.textContent || '').trim())[n];
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset - 16, behavior: 'smooth' });
    };
    return { items, active, jump };
}

/**
 * 공유: 카카오톡 · 링크 복사(X는 쓰지 않는다 — 2026-12-01 오너 요청).
 * 카카오 앱 키가 없어 카카오 공유 창 대신, 휴대폰은 기기 공유 창(카카오톡 선택), PC는 링크를 복사하고 카카오톡에 붙여 넣으라고 알린다.
 */
export function useArticleShare(id: string, title: string) {
    const [copied, setCopied] = useState('');
    const url = articleUrl(id);
    const copy = async () => {
        try { await navigator.clipboard.writeText(url); setCopied('링크를 복사했어요'); window.setTimeout(() => setCopied(''), 1800); } catch { /* 복사가 막힌 브라우저 */ }
    };
    const kakao = async () => {
        if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* 닫음 */ return; } }
        try { await navigator.clipboard.writeText(url); setCopied('링크를 복사했어요. 카카오톡 대화창에 붙여 넣어 주세요'); window.setTimeout(() => setCopied(''), 3000); } catch { /* 복사가 막힌 브라우저 */ }
    };
    return { copied, copy, kakao };
}
