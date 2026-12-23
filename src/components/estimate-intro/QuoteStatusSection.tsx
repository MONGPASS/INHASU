import { useState } from 'react';
import { SD, SD_CONTAINER, SIcon } from '../site-seed/seed';
import { QUOTE_STAGE_LIST, useQuoteStatus, type QuoteStageKey, type QuoteStatusFeed, type QuoteStatusRow } from './useQuoteStatus';

const FIRST = 5;
const MORE = 10;
const COLUMNS = 'minmax(0, 1fr) 420px';

/**
 * 견적 진행 현황: 사이트로 들어온 견적 요청을 한 목록(최신순)으로 보여 주고, 줄마다 견적접수 → 견적 발송완료 → 투어상담중 가운데 어디인지 표시한다.
 * 이름 자리의 ‘*** 님’은 모든 줄이 똑같은 고정 글자다(이름은 서버가 보내지 않는다). 요청이 없거나 읽지 못하면 구역을 그리지 않는다.
 */
export function QuoteStatusSection({ compact = false }: { compact?: boolean }) {
    const { data, isPending } = useQuoteStatus();
    const [shown, setShown] = useState(FIRST);
    if (!isPending && !data?.items.length) return null;
    const items = data?.items ?? [];
    const visible = items.slice(0, shown);
    const id = compact ? 'qim-status' : 'qi-status';

    return (
        <section aria-labelledby={id} style={compact ? { padding: '4px 16px 40px' } : { ...SD_CONTAINER, paddingBottom: 96 }}>
            <div style={{ textAlign: 'center' }}>
                <h2 id={id} style={{ margin: 0, fontSize: compact ? 21 : 32, fontWeight: 700, color: SD.gray900 }}>견적 진행 현황</h2>
                <p style={{ margin: compact ? '6px 0 18px' : '8px 0 32px', fontSize: compact ? 14 : 16, lineHeight: 1.6, color: SD.gray600 }}>
                    지금 준비 중인 맞춤 여행이에요
                </p>
            </div>

            {data?.sample && (
                <p style={{ margin: '0 0 12px', padding: '10px 14px', borderRadius: 10, background: SD.gray100, fontSize: 13, color: SD.gray700, textAlign: 'center' }}>
                    미리보기용 예시예요. 실제 고객의 요청이 아니에요.
                </p>
            )}

            <div style={{ border: `1px solid ${SD.gray200}`, borderRadius: compact ? 16 : 20, overflow: 'hidden', background: SD.white }}>
                {compact ? <StageStrip feed={data} /> : (
                    <div style={{ display: 'grid', gridTemplateColumns: COLUMNS, alignItems: 'center', padding: '18px 28px', background: SD.gray50, borderBottom: `1px solid ${SD.gray200}` }}>
                        <span style={{ fontSize: 14, color: SD.gray700 }}>요청 내용</span>
                        <StageHead feed={data} />
                    </div>
                )}
                {isPending
                    ? <div aria-hidden="true" style={{ height: FIRST * (compact ? 101 : 89) }} />
                    : (
                        <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                            {visible.map((row, i) => <Row key={i} row={row} compact={compact} first={i === 0} />)}
                        </ul>
                    )}
                {items.length > shown && (
                    <button type="button" onClick={() => setShown(shown + MORE)}
                        style={{ width: '100%', height: compact ? 48 : 56, border: 'none', borderTop: `1px solid ${SD.gray200}`, background: SD.white, fontFamily: 'inherit', fontSize: compact ? 14 : 15, fontWeight: 700, color: SD.gray700, cursor: 'pointer' }}>
                        더 보기 ({visible.length}/{items.length})
                    </button>
                )}
            </div>

            <p style={{ margin: compact ? '12px 0 0' : '16px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: compact ? 12 : 14, color: SD.gray600 }}>
                <SIcon name="padlock" size={compact ? 14 : 16} />이름·연락처 같은 고객 정보는 공개하지 않아요
            </p>
        </section>
    );
}

/** PC 표 머리: 세 단계 이름과 건수(아래 줄의 점과 같은 자리) */
function StageHead({ feed }: { feed?: QuoteStatusFeed }) {
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center' }}>
            {QUOTE_STAGE_LIST.map((s) => (
                <span key={s.key} style={{ fontSize: 14, fontWeight: 700, color: SD.gray900, whiteSpace: 'nowrap' }}>
                    {s.label} <span style={{ fontWeight: 400, color: SD.gray600 }}>{feed?.counts[s.key] ?? ''}</span>
                </span>
            ))}
        </div>
    );
}

/** 휴대폰 목록 위: 단계 순서와 건수 */
function StageStrip({ feed }: { feed?: QuoteStatusFeed }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: SD.gray50, borderBottom: `1px solid ${SD.gray200}`, color: SD.gray500 }}>
            {QUOTE_STAGE_LIST.map((s, i) => (
                <span key={s.key} style={{ display: 'contents' }}>
                    {i > 0 && <SIcon name="chevronRight" size={14} stroke={2} />}
                    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: SD.gray900, whiteSpace: 'nowrap' }}>{s.label}</span>
                        <span style={{ fontSize: 12, color: SD.gray600 }}>{feed ? `${feed.counts[s.key]}건` : '\u00a0'}</span>
                    </span>
                </span>
            ))}
        </div>
    );
}

function Row({ row, compact, first }: { row: QuoteStatusRow; compact: boolean; first: boolean }) {
    const text = (
        <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: compact ? 15 : 17, lineHeight: 1.4, fontWeight: 700, color: SD.gray900 }}>
                <span aria-hidden="true" style={{ color: SD.gray600, fontWeight: 500 }}>*** 님 · </span>{row.region} 맞춤 여행
            </p>
            <p style={{ margin: '4px 0 0', fontSize: compact ? 13 : 14, lineHeight: 1.5, color: SD.gray600 }}>
                {[row.travel, row.people, row.received].filter(Boolean).join(' · ')}
            </p>
        </div>
    );
    return (
        <li style={{ padding: compact ? '14px 16px 16px' : '0 28px', borderTop: first ? 'none' : `1px solid ${SD.gray100}`,
            ...(compact ? {} : { display: 'grid', gridTemplateColumns: COLUMNS, alignItems: 'center', minHeight: 88 }) }}>
            {text}
            <Track stage={row.stage} compact={compact} />
        </li>
    );
}

/** 한 줄의 진행 표시: 지금 단계만 민트, 지난 단계는 진한 회색 */
function Track({ stage, compact }: { stage: QuoteStageKey; compact: boolean }) {
    const now = QUOTE_STAGE_LIST.findIndex((s) => s.key === stage);
    const label = QUOTE_STAGE_LIST[now]?.label ?? '';
    if (compact) {
        return (
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span aria-hidden="true" style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
                    {QUOTE_STAGE_LIST.map((s, i) => (
                        <span key={s.key} style={{ height: 4, borderRadius: 9999, background: i === now ? SD.mint500 : i < now ? SD.gray400 : SD.gray200 }} />
                    ))}
                </span>
                <span style={{ flex: '0 0 82px', textAlign: 'right', fontSize: 13, fontWeight: 700, color: SD.mint700, whiteSpace: 'nowrap' }}>{label}</span>
            </div>
        );
    }
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {QUOTE_STAGE_LIST.map((s, i) => (
                <span key={s.key} style={{ position: 'relative', height: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    {i > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 11, left: '-50%', width: '100%', height: 2, background: i <= now ? SD.gray400 : SD.gray200 }} />}
                    <span aria-hidden="true" style={{ position: 'relative', zIndex: 1, marginTop: i === now ? 5 : 7, width: i === now ? 14 : 10, height: i === now ? 14 : 10, borderRadius: 9999,
                        background: i === now ? SD.mint500 : i < now ? SD.gray400 : SD.gray200 }} />
                    {i === now && <span style={{ fontSize: 13, fontWeight: 700, color: SD.mint700, whiteSpace: 'nowrap' }}>{s.label}</span>}
                </span>
            ))}
        </div>
    );
}
