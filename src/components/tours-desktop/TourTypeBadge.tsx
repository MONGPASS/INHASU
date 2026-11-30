import type { CSSProperties } from 'react';
import type { HomeProduct } from '../home-desktop/homeDesktopData';
import { SD, SStar } from '../site-seed/seed';

const SIZES = {
    sm: { height: 24, padding: '0 9px', radius: 10, font: 11, star: 10 },
    md: { height: 28, padding: '0 11px', radius: 12, font: 13, star: 11 },
    lg: { height: 34, padding: '0 14px', radius: 14, font: 15, star: 13 },
} as const;

/** 풀패키지는 민트 그라데이션 + 별, 실속 패키지는 진한 회색 그라데이션 */
const LOOK = {
    full: { label: '풀패키지', background: `linear-gradient(135deg, ${SD.mint400} 0%, ${SD.mint500} 45%, ${SD.mint700} 100%)` },
    value: { label: '실속 패키지', background: `linear-gradient(135deg, ${SD.gray700} 0%, ${SD.gray900} 100%)` },
} as const;

/**
 * 투어 사진 위 상품 구분 꼬리표(2026-11-30 오너 요청 디자인): 사진 모서리에 딱 붙고, 사진 안쪽을 향한 모서리 하나만 크게 둥글다.
 * 바깥 모서리는 사진 틀(overflow hidden + 둥근 모서리)이 깎는다. 풀패키지는 민트 그라데이션 + 별, 실속 패키지는 진한 회색 그라데이션.
 * `corner`: 'top'(왼쪽 위, 기본) · 'bottom'(왼쪽 아래 — 순위 번호가 왼쪽 위에 있는 BEST 카드). `style`로 크기를 조금 고칠 수 있다.
 */
export function TourTypeBadge({ type, size = 'lg', corner = 'top', style }: { type: HomeProduct['packageType']; size?: keyof typeof SIZES; corner?: 'top' | 'bottom'; style?: CSSProperties }) {
    if (!type) return null;
    const look = LOOK[type === 'full' ? 'full' : 'value'];
    const s = SIZES[size];
    const place: CSSProperties = corner === 'top'
        ? { left: 0, top: 0, borderRadius: `0 0 ${s.radius}px 0` }
        : { left: 0, bottom: 0, borderRadius: `0 ${s.radius}px 0 0` };
    return (
        <span style={{ position: 'absolute', zIndex: 1, height: s.height, padding: s.padding, display: 'inline-flex', alignItems: 'center', gap: 5, boxSizing: 'border-box', ...place,
            background: look.background, color: SD.white, fontSize: s.font, fontWeight: 700, letterSpacing: '-0.01em',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), 0 3px 8px rgba(0,0,0,0.2)', pointerEvents: 'none', whiteSpace: 'nowrap', ...style }}>
            {type === 'full' && <SStar size={s.star} />}
            {look.label}
        </span>
    );
}
