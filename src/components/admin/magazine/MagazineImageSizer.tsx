import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MAX, PRESETS, clamp, imageWidthPercent } from './imageSize';

interface QuillLike {
    root: HTMLElement;
    on: (event: string, handler: () => void) => void;
    off: (event: string, handler: () => void) => void;
}
interface Props {
    /** 지금 편집기(Quill) */
    getQuill: () => QuillLike | null | undefined;
    /** Quill 클래스(정적 find로 사진 블롯을 찾는다) */
    find: (node: Node) => { format: (name: string, value: string | null) => void } | null;
    /** 편집기를 감싼 칸(사진 위 표시를 이 칸 기준으로 놓는다) */
    hostRef: React.RefObject<HTMLDivElement | null>;
    disabled?: boolean;
}

/**
 * 매거진 글쓰기에서 본문 사진의 크기를 바꾼다(2026-12-01 오너 요청).
 * 사진을 누르면 위에 크기 막대(25·50·75·100% · 원래대로)가 뜨고, 오른쪽 아래 손잡이를 끌거나 ←/→ 키로 5%씩 바꾼다.
 * 크기는 사진의 width 속성(본문 폭 대비 %)으로 저장된다 — Quill 2 사진 형식이 그대로 보관하고, 고객 화면에서도 같은 비율로 보인다.
 */
export const MagazineImageSizer: React.FC<Props> = ({ getQuill, find, hostRef, disabled }) => {
    const [img, setImg] = useState<HTMLImageElement | null>(null);
    const [pct, setPct] = useState(MAX);
    const boxRef = useRef<HTMLDivElement>(null);
    const drag = useRef<{ x: number; w: number; pct: number } | null>(null);

    const contentWidth = useCallback(() => {
        const root = getQuill()?.root;
        if (!root) return 0;
        const cs = getComputedStyle(root);
        return root.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
    }, [getQuill]);

    /** 표시 상자를 사진 위에 맞춘다(스크롤·글 바뀜·창 크기 때마다) */
    const place = useCallback(() => {
        const box = boxRef.current, host = hostRef.current;
        if (!box || !host || !img) return;
        if (!img.isConnected) { setImg(null); return; }
        const h = host.getBoundingClientRect(), r = img.getBoundingClientRect();
        box.style.setProperty('--sz-top', `${r.top - h.top}px`);
        box.style.setProperty('--sz-left', `${r.left - h.left}px`);
        box.style.setProperty('--sz-w', `${r.width}px`);
        box.style.setProperty('--sz-h', `${r.height}px`);
        if (!drag.current) setPct(imageWidthPercent(img.getAttribute('width'), r.width, contentWidth()));
    }, [img, hostRef, contentWidth]);

    // 사진을 누르면 고르고, 다른 곳을 누르면 놓는다(편집기 안 미리보기 블록의 사진은 제외)
    useEffect(() => {
        const quill = getQuill();
        if (!quill) return;
        const onClick = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            setImg(target instanceof HTMLImageElement && !target.closest('.mg-blot') ? target : null);
        };
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setImg(null); };
        quill.root.addEventListener('click', onClick);
        quill.root.addEventListener('keydown', onKey);
        return () => { quill.root.removeEventListener('click', onClick); quill.root.removeEventListener('keydown', onKey); };
    }, [getQuill]);

    useLayoutEffect(() => {
        if (!img) return;
        place();
        const quill = getQuill();
        const onChange = () => place();
        quill?.on('editor-change', onChange);
        window.addEventListener('scroll', onChange, true);
        window.addEventListener('resize', onChange);
        // 사진이 늦게 불러와지면 크기가 바뀐다
        img.addEventListener('load', onChange);
        return () => {
            quill?.off('editor-change', onChange);
            window.removeEventListener('scroll', onChange, true);
            window.removeEventListener('resize', onChange);
            img.removeEventListener('load', onChange);
        };
    }, [img, place, getQuill]);

    useEffect(() => { if (disabled) setImg(null); }, [disabled]);

    /** 크기를 편집기 문서에 저장(되돌리기·자동 보관·저장에 들어간다) */
    const apply = (value: number | null) => {
        if (!img) return;
        const blot = find(img);
        if (!blot) return;
        blot.format('width', value === null ? null : `${clamp(value)}%`);
        if (value !== null) setPct(clamp(value));
        requestAnimationFrame(place);
    };

    const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
        if (!img) return;
        event.preventDefault();
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* 이미 놓인 포인터 — 끌기만 이어 간다 */ }
        drag.current = { x: event.clientX, w: img.getBoundingClientRect().width, pct };
    };
    const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
        if (!drag.current || !img) return;
        const next = clamp(((drag.current.w + event.clientX - drag.current.x) / Math.max(1, contentWidth())) * 100);
        img.setAttribute('width', `${next}%`);
        drag.current.pct = next;
        setPct(next);
        place();
    };
    const onPointerUp = () => {
        if (!drag.current) return;
        const last = drag.current.pct;
        drag.current = null;
        apply(last);
    };
    const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); apply(pct - 5); }
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); apply(pct + 5); }
    };

    if (!img || disabled) return null;
    const hasWidth = !!img.getAttribute('width');
    return (
        <div ref={boxRef} className="mgx-sizer">
            <div className="mgx-sizer-bar" role="group" aria-label="사진 크기">
                {PRESETS.map((p) => (
                    <button key={p} type="button" className="adm-mgx-size" aria-pressed={hasWidth && pct === p} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(p)}>{p}%</button>
                ))}
                <button type="button" className="adm-mgx-size" aria-pressed={!hasWidth} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(null)}>원래대로</button>
                <span className="mgx-sizer-now">{pct}%</span>
            </div>
            <button type="button" className="adm-mgx-handle" aria-label={`사진 크기 ${pct}% — 끌거나 화살표 키로 바꾸기`}
                onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown} />
        </div>
    );
};
