import type { CSSProperties, ReactNode } from 'react';
import { SD } from '../site-seed/seed';
import { REVIEW_MINT, REVIEW_MINT_TEXT, REVIEW_MINT_SOFT } from './reviewSeed';

/**
 * 여행 후기 새 디자인(Claude Design ‘여행 후기’ · 상세 · 작성, PC·모바일) 공용 그림 부품.
 * 동물 얼굴 다섯(양·말·낙타·야크·마멋)은 후기 목록 순서대로 돌아가며 붙는다(디자인 그대로).
 */
const STAR_PATH = 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z';

const EYES = (
    <>
        <circle cx="16.5" cy="21" r="1.6" fill="#2B2B2B" />
        <circle cx="23.5" cy="21" r="1.6" fill="#2B2B2B" />
        <circle cx="17" cy="20.4" r="0.5" fill="#fff" />
        <circle cx="24" cy="20.4" r="0.5" fill="#fff" />
    </>
);
const CHEEKS = (
    <>
        <ellipse cx="13.5" cy="24.5" rx="2" ry="1.2" fill="#F4A6A6" opacity="0.7" />
        <ellipse cx="26.5" cy="24.5" rx="2" ry="1.2" fill="#F4A6A6" opacity="0.7" />
    </>
);

const FACES: { bg: string; body: ReactNode }[] = [
    {
        bg: '#E3F6F0',
        body: (
            <>
                <g fill="#ffffff" stroke="#D9DEE3" strokeWidth="1">
                    <circle cx="13" cy="13" r="5" />
                    <circle cx="20" cy="10.5" r="5.5" />
                    <circle cx="27" cy="13" r="5" />
                    <circle cx="11" cy="19" r="4.5" />
                    <circle cx="29" cy="19" r="4.5" />
                </g>
                <ellipse cx="9.5" cy="21" rx="3" ry="1.8" fill="#E8D3BC" />
                <ellipse cx="30.5" cy="21" rx="3" ry="1.8" fill="#E8D3BC" />
                <ellipse cx="20" cy="23" rx="8" ry="8.5" fill="#F3E3CF" />
                {EYES}
                {CHEEKS}
                <path d="M18.5 27.2q1.5 1.2 3 0" stroke="#7A5C45" strokeWidth="1.1" fill="none" strokeLinecap="round" />
            </>
        ),
    },
    {
        bg: '#FDF1E4',
        body: (
            <>
                <path d="M13 9l2.5 6M27 9l-2.5 6" stroke="#8B5A3C" strokeWidth="3.2" strokeLinecap="round" />
                <ellipse cx="20" cy="22" rx="9" ry="11" fill="#B9774E" />
                <path d="M15 11q5-4 10 0l-2 5q-3-2-6 0z" fill="#4A3426" />
                <ellipse cx="20" cy="28" rx="6.5" ry="5" fill="#E2B48F" />
                <circle cx="17.8" cy="28.5" r="0.9" fill="#6B4430" />
                <circle cx="22.2" cy="28.5" r="0.9" fill="#6B4430" />
                {EYES}
            </>
        ),
    },
    {
        bg: '#FFF6DD',
        body: (
            <>
                <ellipse cx="11.5" cy="15" rx="2.4" ry="3" fill="#C99A5B" />
                <ellipse cx="28.5" cy="15" rx="2.4" ry="3" fill="#C99A5B" />
                <ellipse cx="20" cy="22" rx="9.5" ry="10" fill="#E0B878" />
                <path d="M14 13q6-5 12 0" stroke="#B7864A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <ellipse cx="20" cy="27.5" rx="5.5" ry="3.8" fill="#F2D6A6" />
                <path d="M18.5 27.5q1.5 1 3 0" stroke="#8A6236" strokeWidth="1.1" fill="none" strokeLinecap="round" />
                {EYES}
                {CHEEKS}
            </>
        ),
    },
    {
        bg: '#EEF1F4',
        body: (
            <>
                <path d="M11 15q-5-1-5-6 3 3 7 3M29 15q5-1 5-6-3 3-7 3" fill="#F3E9D6" stroke="#CDBE9F" strokeWidth="0.8" />
                <ellipse cx="20" cy="22" rx="10" ry="10" fill="#4B3A33" />
                <path d="M13 14q7-6 14 0q-3 3-7 2-4 1-7-2z" fill="#2F2420" />
                <ellipse cx="20" cy="27.5" rx="5.5" ry="3.8" fill="#8C7367" />
                <circle cx="18" cy="27.5" r="0.8" fill="#3A2C26" />
                <circle cx="22" cy="27.5" r="0.8" fill="#3A2C26" />
                <circle cx="16.5" cy="21" r="1.6" fill="#fff" />
                <circle cx="23.5" cy="21" r="1.6" fill="#fff" />
                <circle cx="16.8" cy="21.2" r="0.9" fill="#1E1E1E" />
                <circle cx="23.8" cy="21.2" r="0.9" fill="#1E1E1E" />
            </>
        ),
    },
    {
        bg: '#F3EFE7',
        body: (
            <>
                <circle cx="12.5" cy="13.5" r="3" fill="#A97E57" />
                <circle cx="27.5" cy="13.5" r="3" fill="#A97E57" />
                <ellipse cx="20" cy="22" rx="10" ry="9.5" fill="#C69A6D" />
                <ellipse cx="20" cy="26" rx="6" ry="4.5" fill="#EBD5B8" />
                <ellipse cx="20" cy="24" rx="1.6" ry="1.1" fill="#5A3E2B" />
                <rect x="18.8" y="25.6" width="2.4" height="2.6" rx="0.6" fill="#ffffff" stroke="#D8C3A5" strokeWidth="0.5" />
                {EYES}
                {CHEEKS}
            </>
        ),
    },
];

/** 동그란 동물 얼굴. index는 후기 목록 순서(다섯 마리를 돌아가며). */
export function ReviewAvatar({ index, size, ring = true }: { index: number; size: number; ring?: boolean }) {
    const face = FACES[((index % FACES.length) + FACES.length) % FACES.length];
    return (
        <span aria-hidden="true" style={{ flex: 'none', width: size, height: size, borderRadius: 9999, overflow: 'hidden', boxShadow: ring ? `0 0 0 1px ${SD.gray200}` : undefined, display: 'block' }}>
            <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', borderRadius: 9999, background: face.bg }}>
                {face.body}
            </svg>
        </span>
    );
}

/** 별점 — 채운 별은 민트, 나머지는 회색. */
export function ReviewStars({ rating, size, gap = 1 }: { rating: number; size: number; gap?: number }) {
    const n = Math.max(0, Math.min(5, Math.round(rating)));
    return (
        <span role="img" aria-label={`별점 ${n}점`} style={{ display: 'flex', gap }}>
            {[1, 2, 3, 4, 5].map((i) => (
                <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
                    <path d={STAR_PATH} fill={i <= n ? REVIEW_MINT : SD.gray200} />
                </svg>
            ))}
        </span>
    );
}

export function StarShape({ size, fill, stroke }: { size: number; fill: string; stroke?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <path d={STAR_PATH} fill={fill} stroke={stroke} strokeWidth={stroke ? 1 : undefined} />
        </svg>
    );
}

/** 선 아이콘(24 격자). */
const LINE: Record<string, ReactNode> = {
    penLine: <path d="M4 20h4L19 9l-4-4L4 16z" />,
    arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
    arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
    chevronRight: <path d="M9 5l7 7-7 7" />,
    chevronDown: <path d="M6 9l6 6 6-6" />,
    thumbUp: <path d="M7 10v10H4V10zM7 10l4-7c1.5 0 2.5 1 2.2 2.6L12.6 9H19a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 20H7" />,
    linkChain: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
    checkMark: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    crossMark: <path d="M6 6l12 12M18 6L6 18" />,
    cameraPlus: (
        <>
            <path d="M4 8h3l1.5-2h5L15 8h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 19H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 8z" />
            <circle cx="11" cy="13" r="3" />
            <path d="M20 3v4M18 5h4" />
        </>
    ),
};

export function RIcon({ name, size = 16, stroke = 2, style }: { name: keyof typeof LINE | string; size?: number; stroke?: number; style?: CSSProperties }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
            {LINE[name]}
        </svg>
    );
}

/** ‘도움이 돼요 N’ 알약 단추(목록 카드·상세 공용 모양, 크기만 다름). */
export function HelpfulButton({ on, count, onClick, busy, height, fontSize, iconSize, gap, padding = '0 12px', offColor = SD.gray700 }: {
    on: boolean; count: number; onClick: () => void; busy?: boolean; height: number; fontSize: number; iconSize: number; gap: number; padding?: string; offColor?: string;
}) {
    return (
        <button
            type="button"
            aria-pressed={on}
            aria-busy={busy || undefined}
            onClick={onClick}
            style={{
                height, padding, borderRadius: 9999, border: `1px solid ${on ? REVIEW_MINT : SD.gray300}`, background: on ? REVIEW_MINT_SOFT : SD.white,
                color: on ? REVIEW_MINT_TEXT : offColor, fontFamily: 'inherit', fontSize, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap, cursor: 'pointer',
            }}
        >
            <RIcon name="thumbUp" size={iconSize} stroke={1.8} />
            도움이 돼요 {count}
        </button>
    );
}
