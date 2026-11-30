import { useCallback, useEffect, useState } from 'react';

/** 혜택 띠 같은 넘기는 영역이 다음 장으로 자동으로 넘어가는 간격(ms) */
export const AUTO_ADVANCE_MS = 4500;

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * n장을 `ms`마다 다음 장으로 자동으로 넘긴다(2026-11-30 오너 요청 — 홈 혜택 안내 띠).
 * 마우스를 올리거나 안의 단추·링크에 초점이 있으면 멈추고, 화면이 안 보일 때(다른 탭)와 ‘동작 줄이기’ 설정이면 넘기지 않는다.
 * 손으로 넘기면(index가 바뀌면) 시간을 처음부터 다시 잰다. `pauseProps`를 넘기는 영역에 펼쳐 붙인다.
 */
export function useAutoAdvance(n: number, index: number, setIndex: (next: (i: number) => number) => void, ms = AUTO_ADVANCE_MS) {
    const [hover, setHover] = useState(false);
    const [focus, setFocus] = useState(false);
    const paused = hover || focus;

    useEffect(() => {
        if (n < 2 || paused || prefersReducedMotion()) return;
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'hidden') return;
            setIndex((i) => (i + 1) % n);
        }, ms);
        return () => window.clearInterval(timer);
    }, [n, index, paused, ms, setIndex]);

    const onBlur = useCallback((e: React.FocusEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false);
    }, []);

    return {
        paused,
        pauseProps: {
            onMouseEnter: () => setHover(true),
            onMouseLeave: () => setHover(false),
            onFocus: () => setFocus(true),
            onBlur,
        },
    };
}
