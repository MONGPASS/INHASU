import { priceScope, priceScopeTitle } from '../../../../public/quote-inclusions.js';
import { SD, SIcon } from '../../site-seed/seed';

/** 투어 가격 표 아래의 포함 범위 안내. 문구는 견적서와 함께 쓰는 public/quote-inclusions.js 한 곳에 둔다. 인원 단계가 여러 개일 때만 인원별 공개를 말한다. */
export function PriceScope({ tiers, compact = false }: { tiers: number; compact?: boolean }) {
    const items = priceScope.filter(([short]) => tiers > 1 || !short.startsWith('2~6인'));
    return (
        <section aria-label={priceScopeTitle} style={{ marginTop: compact ? 20 : 24, padding: compact ? '20px 18px' : '24px 28px', borderRadius: compact ? 14 : 16, background: SD.gray50 }}>
            <h3 style={{ margin: 0, fontSize: compact ? 16 : 18, fontWeight: 700, lineHeight: 1.4, color: SD.gray900 }}>{priceScopeTitle}</h3>
            <ul style={{ margin: compact ? '14px 0 0' : '18px 0 0', padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: compact ? '1fr' : '1fr 1fr', gap: compact ? 14 : '18px 28px' }}>
                {items.map(([short, title, text]) => (
                    <li key={short} style={{ display: 'flex', gap: 10 }}>
                        <SIcon name="checkMark" size={18} stroke={2.2} style={{ marginTop: 2, color: SD.mint700 }} />
                        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <strong style={{ fontSize: compact ? 14 : 15, fontWeight: 700, lineHeight: 1.5, color: SD.gray900 }}>{title}</strong>
                            <span style={{ fontSize: compact ? 13 : 14, lineHeight: 1.6, color: SD.gray700 }}>{text}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}
