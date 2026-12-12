import { SD } from '../site-seed/seed';
import { moonShadow } from './milkyCalendar';

/** 달 모양 그림(노란 원 위에 어두운 원을 밀어 그린다) */
export function MoonDot({ phase, size, shade = SD.gray700, light = "#F2C94C" }: { phase: number; size: number; shade?: string; light?: string }) {
    return (
        <span aria-hidden="true" style={{ position: 'relative', width: size, height: size, borderRadius: 9999, overflow: 'hidden', background: light, flex: 'none', boxShadow: 'inset 0 0 0 1px rgba(28,35,66,.2)', display: 'block' }}>
            <span style={{ position: 'absolute', inset: 0, borderRadius: 9999, background: shade, transform: `translateX(${moonShadow(phase, size)}px)` }} />
        </span>
    );
}

/** 동그란 흰 재생 표시 */
export function PlayBadge({ size }: { size: number }) {
    return (
        <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: size, height: size, margin: `${-size / 2}px 0 0 ${-size / 2}px`, borderRadius: 9999,
            background: 'rgba(255,255,255,0.94)', boxShadow: '0 4px 16px rgba(0,0,0,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: SD.gray900 }}>
            <svg width={size * 0.4} height={size * 0.4} viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
        </span>
    );
}
