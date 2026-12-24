import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

const still = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** 계속 되풀이되는 움직임. 묶음(data-live·.flow)이 있으면 그 묶음이, 없으면 그 요소가 스스로 시작한다. commonDesign.css의 목록과 같다. */
const LOOPS = '.kb,.whypop,.whybar,.whyshine,.tenline,.tenstar,.nox,.nohit,.bob,.track,.dasha,.dashb,.ringa,.ringb,.ping,.trail,.thumb,.shoot';
/** 떠오르는 움직임이 거의 끝난 다음에 되풀이 움직임을 시작한다(ms). */
const AFTER_REVEAL = 450;
/** 코스 줄마다 하나씩 늦춰 둔 시간(ms). CourseSection의 animation-delay와 같다. */
const SEQ_STEP = 1100;

const rewind = (el: Element, at = 0) => el.getAnimations?.({ subtree: true }).forEach((a) => {
    // 떠오르기(transition)는 건드리지 않는다.
    if ('animationName' in a) a.currentTime = at;
});

/**
 * 그 화면을 보고 있을 때만 움직이게 한다(2026-12-24 오너 요청).
 * - 떠오르기(data-mo): 화면 아래쪽에 조금 들어온 뒤 시작한다(휴대폰은 아래 예약 줄에 가리지 않는 높이). 아래로 500px 넘게 벗어나면 되돌려 다시 내려올 때 또 보인다.
 * - 되풀이 움직임(LOOPS): 그 자리가 화면에 들어오면 처음부터 시작하고, 벗어나면 처음으로 되돌려 멈춘다.
 * 움직임을 끈 기기나 관찰 기능이 없는 브라우저에서는 처음부터 다 보인다(CSS는 data-motion이 있을 때만 숨기고 멈춘다).
 */
export function useReveal(ref: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const root = ref.current;
        if (!root || still() || !window.IntersectionObserver) return;
        const enter = new IntersectionObserver((entries) => {
            const now = entries.filter((e) => e.isIntersecting || e.boundingClientRect.bottom < 0).map((e) => e.target as HTMLElement);
            // 함께 들어온 것끼리만 차례를 둔다. 혼자 들어온 것은 기다리지 않는다.
            const first = Math.min(...now.map((el) => Number(el.dataset.d) || 0));
            now.forEach((el) => {
                el.style.setProperty('--mo-delay', `${(Number(el.dataset.d) || 0) - first}ms`);
                el.dataset.in = '';
            });
        }, { rootMargin: '0px 0px -18% 0px' });
        const leave = new IntersectionObserver((entries) => entries.forEach((e) => {
            if (!e.isIntersecting && e.boundingClientRect.top > window.innerHeight) delete (e.target as HTMLElement).dataset.in;
        }), { rootMargin: '0px 0px 500px 0px' });

        const timers = new Map<HTMLElement, number>();
        const start = new IntersectionObserver((entries) => {
            const now = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement).filter((el) => el.dataset.run === undefined && !timers.has(el));
            const first = Math.min(...now.map((el) => Number(el.dataset.seq) || 0));
            now.forEach((el) => timers.set(el, window.setTimeout(() => {
                timers.delete(el);
                rewind(el, el.dataset.seq ? first * SEQ_STEP : 0);
                el.dataset.run = '';
            }, AFTER_REVEAL)));
        }, { rootMargin: '-10% 0px -25% 0px' });
        const stop = new IntersectionObserver((entries) => entries.forEach((e) => {
            if (e.isIntersecting) return;
            const el = e.target as HTMLElement;
            window.clearTimeout(timers.get(el));
            timers.delete(el);
            if (el.dataset.run === undefined) return;
            delete el.dataset.run;
            rewind(el);
        }));

        const seen = new WeakSet<Element>();
        const watch = () => {
            root.querySelectorAll<HTMLElement>('[data-mo]').forEach((el) => {
                if (seen.has(el)) return;
                seen.add(el);
                enter.observe(el);
                leave.observe(el);
            });
            root.querySelectorAll<HTMLElement>(LOOPS).forEach((el) => {
                const group = el.closest<HTMLElement>('[data-live],.flow') ?? el;
                if (group.dataset.loop !== undefined) return;
                group.dataset.loop = '';
                start.observe(group);
                stop.observe(group);
            });
        };
        root.dataset.motion = '';
        watch();
        const added = new MutationObserver(watch);
        added.observe(root, { childList: true, subtree: true });
        return () => {
            added.disconnect();
            [enter, leave, start, stop].forEach((o) => o.disconnect());
            timers.forEach((t) => window.clearTimeout(t));
            root.querySelectorAll<HTMLElement>('[data-loop]').forEach((el) => { delete el.dataset.loop; delete el.dataset.run; });
            delete root.dataset.motion;
        };
    }, [ref]);
}

/** 옆으로 넘기는 사진: 화면에 보이기 시작한 때부터 시간을 재어 저절로 넘어가고, 손을 대면 멈춘다. */
export function useSlider(count: number, every: number) {
    const ref = useRef<HTMLDivElement>(null);
    const [at, setAt] = useState(0);
    const held = useRef(false);

    const show = useCallback((index: number) => {
        const track = ref.current;
        const slide = track?.firstElementChild as HTMLElement | null;
        if (track && slide) track.scrollTo({ left: slide.offsetWidth * index, behavior: still() ? 'auto' : 'smooth' });
    }, []);
    const place = useCallback(() => {
        const track = ref.current;
        const slide = track?.firstElementChild as HTMLElement | null;
        return track && slide?.offsetWidth ? Math.min(count - 1, Math.round(track.scrollLeft / slide.offsetWidth)) : 0;
    }, [count]);

    useEffect(() => {
        const track = ref.current;
        if (!track) return;
        let visible = false;
        let hover = false;
        let timer = 0;
        const stop = () => { held.current = true; };
        const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); };
        const over = () => { hover = true; };
        const out = () => { hover = false; };
        const scroll = () => setAt(place());
        track.addEventListener('scroll', scroll, { passive: true });
        track.addEventListener('pointerdown', stop, { passive: true });
        track.addEventListener('wheel', wheel, { passive: true });
        track.addEventListener('mouseenter', over);
        track.addEventListener('mouseleave', out);
        const watcher = window.IntersectionObserver ? new IntersectionObserver((entries) => {
            const seen = entries[entries.length - 1].isIntersecting;
            if (seen === visible) return;
            visible = seen;
            window.clearInterval(timer);
            if (visible && !still() && count > 1) timer = window.setInterval(next, every);
        }, { threshold: 0.4 }) : null;
        const next = () => {
            if (!hover && !held.current && !document.hidden && getComputedStyle(track).visibility !== 'hidden') show((place() + 1) % count);
        };
        watcher?.observe(track);
        return () => {
            window.clearInterval(timer);
            watcher?.disconnect();
            track.removeEventListener('scroll', scroll);
            track.removeEventListener('pointerdown', stop);
            track.removeEventListener('wheel', wheel);
            track.removeEventListener('mouseenter', over);
            track.removeEventListener('mouseleave', out);
        };
    }, [count, every, place, show]);

    const go = useCallback((index: number) => { held.current = true; show(index); }, [show]);
    const step = useCallback((by: number) => go((place() + by + count) % count), [go, place, count]);
    return { ref, at, go, step };
}

/** 저절로 흐르는 줄: 한 벌의 너비만큼 옮기고 처음으로 돌아온다. */
export const useFlowStyle = (width: number) => ({ '--flow': `-${width}px` }) as CSSProperties;
