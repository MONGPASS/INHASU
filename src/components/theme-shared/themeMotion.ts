import { useEffect, useRef } from 'react';

/** ‘동작 줄이기’ 설정을 켠 고객인지 */
export const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 화면 아래쪽 묶음([data-kv])은 스크롤해 보일 때 하나씩 올라온다. ‘동작 줄이기’ 설정이면 처음부터 보인다. */
export function useReveal() {
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = root.current;
        if (!el || calm() || !('IntersectionObserver' in window)) return;
        const groups = [...el.querySelectorAll<HTMLElement>('[data-kv]')].filter((g) => g.getBoundingClientRect().top > window.innerHeight * 0.9);
        const io = new IntersectionObserver((entries) => entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.replace('kv-wait', 'kv-show');
            io.unobserve(e.target);
        }), { threshold: 0.08 });
        groups.forEach((g) => { g.classList.add('kv-wait'); io.observe(g); });
        return () => { io.disconnect(); groups.forEach((g) => g.classList.remove('kv-wait', 'kv-show')); };
    }, []);
    return root;
}
