import { useMemo } from 'react';
import type { TourProduct } from '../../../types/product';
import { SD } from '../../site-seed/seed';
import { priceIncludes } from './priceIncludes';
import './priceIncludes.css';

/** 체크 표시 — 이 안내에서 강조색은 여기에만 쓴다 */
function Check({ size }: { size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={SD.mint500} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
    );
}

/** 숫자만 Montserrat로(공통 디자인과 같은 글꼴 규칙) */
function Digits({ text }: { text: string }) {
    return <>{text.split(/(\d+)/).map((part, i) => (i % 2 ? <span key={i} className="pinc-num">{part}</span> : part))}</>;
}

/** PC 예약 상자의 1인 가격 아래 한 줄 요약 */
export function PriceIncludesLine({ product }: { product: TourProduct }) {
    const { summary } = useMemo(() => priceIncludes(product), [product]);
    if (!summary) return null;
    return (
        <p style={{ margin: '-14px 0 0', display: 'flex', alignItems: 'flex-start', gap: 4, fontSize: 12, lineHeight: '18px', color: SD.gray700, wordBreak: 'keep-all' }}>
            <span style={{ height: 18, display: 'flex', alignItems: 'center' }}><Check size={14} /></span>{summary}
        </p>
    );
}

/**
 * ‘투어 가격’ 표 바로 아래의 전체 안내(2026-12-30 오너 요청). 한 줄에 한 항목이라 항목이 몇 개여도 빈칸이 없다.
 * PC는 제목 · 설명 두 칸, 휴대폰(`compact`)은 제목 아래 설명.
 */
export function PriceIncludesNote({ product, compact = false }: { product: TourProduct; compact?: boolean }) {
    const { rows } = useMemo(() => priceIncludes(product), [product]);
    return (
        <section aria-label="이 금액에 모두 들어 있어요" style={{ marginTop: compact ? 12 : 16, padding: compact ? '18px 16px 8px' : '22px 24px 10px', borderRadius: compact ? 14 : 16, background: SD.gray50, wordBreak: 'keep-all' }}>
            <h3 style={{ margin: 0, fontSize: compact ? 15 : 16, fontWeight: 700, lineHeight: 1.4, color: SD.gray900 }}>이 금액에 모두 들어 있어요</h3>
            <ul style={{ margin: compact ? '6px 0 0' : '8px 0 0', padding: 0, listStyle: 'none' }}>
                {rows.map((row, i) => (
                    <li key={row.title} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: compact ? '10px 0' : '12px 0', borderTop: i === 0 ? 'none' : `1px solid ${SD.gray200}` }}>
                        <span style={{ height: compact ? 20 : 22, display: 'flex', alignItems: 'center' }}><Check size={compact ? 16 : 18} /></span>
                        <span style={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: compact ? '1fr' : '236px 1fr', gap: compact ? 2 : 16 }}>
                            <strong style={{ fontSize: 14, lineHeight: compact ? '20px' : '22px', fontWeight: 700, color: SD.gray900 }}>{row.title}</strong>
                            <span style={{ fontSize: compact ? 13 : 14, lineHeight: compact ? '20px' : '22px', whiteSpace: 'pre-line', color: SD.gray700 }}><Digits text={row.text} /></span>
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}
