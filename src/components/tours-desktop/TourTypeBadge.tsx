import type { CSSProperties, ReactNode } from 'react';
import type { HomeProduct } from '../home-desktop/homeDesktopData';

// 색·크기·그림은 오너가 보낸 디자인(‘투어 상품 풀패키지 배지 · C. 상품 아래 안내’, 2026-12-24) 값 그대로다. 사이트 민트 토큰으로 바꾸지 말 것.
const LOOK: Record<'full' | 'value', { label: string; color: string; background: string; icon: ReactNode }> = {
    full: {
        label: '풀 패키지', color: '#00332E',
        background: 'radial-gradient(80% 170% at 100% 110%, #4FE5A8 0%, rgba(79,229,168,0) 100%), #F1F6F5',
        icon: <svg width="12.6" height="12.6" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}><path d="M12 1.800l3.100 6.500 7.100 1-5.200 4.900 1.300 7.100L12 17.900l-6.300 3.400L7 14.200 1.800 9.300l7.100-1z" fill="#00332E" /></svg>,
    },
    value: {
        label: '실속 패키지', color: '#ffffff',
        background: 'radial-gradient(75% 170% at 100% 110%, #7A7F86 0%, rgba(122,127,134,0) 100%), #0B0C0E',
        icon: (
            <svg width="12.54" height="8.938" viewBox="0 0 28 20" aria-hidden="true" style={{ flex: 'none' }}>
                <path d="M11.300 0h5.400v2.200h-5.400z" fill="#ffffff" />
                <path d="M11 3h6C21.500 4 25.200 6 27.300 8.600c.4.600 0 1.200-.7 1.200H1.400c-.7 0-1.100-.6-.7-1.200C2.800 6 6.500 4 11 3z" fill="#ffffff" />
                <path d="M2.800 11h22.400v8.200a.8.8 0 0 1-.8.800H3.600a.8.8 0 0 1-.8-.8z" fill="#ffffff" />
                <path d="M11.500 12.600h5V20h-5z" fill="#0B0C0E" />
            </svg>
        ),
    },
};

/** md = PC(94×24, 그림 + 13px), sm = 휴대폰·작은 카드(84×20, 그림 없이 11px) */
const SIZES: Record<'sm' | 'md', CSSProperties> = {
    md: { width: 94, height: 24, gap: 5, fontSize: 13, fontWeight: 700, lineHeight: '24px', letterSpacing: 0 },
    sm: { width: 84, height: 20, gap: 4, fontSize: 11, fontWeight: 800, lineHeight: '20px', letterSpacing: '-0.02em' },
};

/**
 * 투어 상품 구분 배지. 사진 왼쪽 위 모서리에 붙고 안쪽 모서리 하나만 둥글다(바깥 모서리는 사진 틀이 깎는다).
 * `corner="bottom"`: 왼쪽 위에 순위 번호가 있는 카드. `inline`: 사진이 아니라 글 줄에 놓는 상품 상세 제목 위.
 */
export function TourTypeBadge({ type, size = 'md', corner = 'top', inline = false }: { type?: HomeProduct['packageType']; size?: keyof typeof SIZES; corner?: 'top' | 'bottom'; inline?: boolean }) {
    if (!type) return null;
    const look = LOOK[type];
    const place: CSSProperties = inline ? { borderRadius: 6 }
        : { position: 'absolute', zIndex: 1, left: 0, pointerEvents: 'none', ...(corner === 'top' ? { top: 0, borderRadius: '0 0 8px 0' } : { bottom: 0, borderRadius: '0 8px 0 0' }) };
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none', boxSizing: 'border-box', whiteSpace: 'nowrap', background: look.background, color: look.color, ...SIZES[size], ...place }}>
            {size === 'md' && look.icon}
            {/* Pretendard 글자는 줄 가운데보다 조금 위에 앉아, 디자인처럼 눈으로 본 가운데로 내린다 */}
            <span style={{ transform: `translateY(${size === 'md' ? 0.62 : 1}px)` }}>{look.label}</span>
        </span>
    );
}
