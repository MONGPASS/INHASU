import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

const still = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * 화면에 들어올 때 떠오르는 움직임(data-mo). 아래로 500px 넘게 벗어나면 되돌려 두어 다시 내려올 때 또 보인다.
 * 움직임을 끈 기기나 관찰 기능이 없는 브라우저에서는 처음부터 다 보인다(CSS는 data-motion이 있을 때만 숨긴다).
 */
export function useReveal(ref: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const root = ref.current;
        if (!root || still() || !window.IntersectionObserver) return;
        const enter = new IntersectionObserver((entries) => entries.forEach((e) => {
            if (e.isIntersecting || e.boundingClientRect.bottom < 0) (e.target as HTMLElement).dataset.in = '';
        }));
        const leave = new IntersectionObserver((entries) => entries.forEach((e) => {
            if (!e.isIntersecting && e.boundingClientRect.top > window.innerHeight) delete (e.target as HTMLElement).dataset.in;
        }), { rootMargin: '0px 0px 500px 0px' });
        const seen = new WeakSet<Element>();
        const watch = () => root.querySelectorAll<HTMLElement>('[data-mo]').forEach((el) => {
            if (seen.has(el)) return;
            seen.add(el);
            el.style.setProperty('--mo-delay', `${el.dataset.d || 0}ms`);
            enter.observe(el);
            leave.observe(el);
        });
        root.dataset.motion = '';
        watch();
        const added = new MutationObserver(watch);
        added.observe(root, { childList: true, subtree: true });
        return () => { added.disconnect(); enter.disconnect(); leave.disconnect(); delete root.dataset.motion; };
    }, [ref]);
}

/** 옆으로 넘기는 사진: 화면에 보일 때 저절로 넘어가고, 손을 대면 멈춘다. */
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
        const watcher = window.IntersectionObserver ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.4 }) : null;
        watcher?.observe(track);
        const timer = still() || count < 2 ? 0 : window.setInterval(() => {
            if (visible && !hover && !held.current && !document.hidden && getComputedStyle(track).visibility !== 'hidden') show((place() + 1) % count);
        }, every);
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
