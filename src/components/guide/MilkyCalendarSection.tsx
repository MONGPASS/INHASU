import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { SD, SD_CONTAINER, SIcon } from '../site-seed/seed';
import { MoonDot } from './GuideParts';
import { GUIDE_BEST_BG, GUIDE_MINT, GUIDE_MINT_TEXT, useMilkyCalendar } from './guideShared';

const STAR_BG = '#EEF1FA';
const STAR_TEXT = '#4A5A8C';

/**
 * 실시간 은하수 달력(여행 가이드 첫 화면). 계산은 milkyCalendar.ts(남고비 달란자드가드 기준 해·달·은하수 중심부 높이).
 * 칸: 은하수 최적(민트) · 별 보기 좋은 밤(연한 남색) · 오늘(검은 테두리) · 고른 날(민트 테두리). 날짜를 누르면 오른쪽(모바일은 아래)에 그 밤 정보가 나온다.
 */
export function MilkyCalendarSection({ mobile = false }: { mobile?: boolean }) {
    const navigate = useNavigate();
    const cal = useMilkyCalendar();
    const m = mobile;
    const btn: CSSProperties = { flex: 'none', height: 40, minWidth: 40, padding: '0 12px', borderRadius: 9999, border: `1px solid ${SD.gray300}`, background: SD.white, color: SD.gray900,
        fontFamily: 'inherit', fontSize: m ? 13 : 14, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
    const iconBtn: CSSProperties = { ...btn, width: 40, padding: 0 };
    const row = (label: string, value: string) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>{label}</span>
            <span style={{ fontSize: m ? 14 : 15, fontWeight: 700, lineHeight: 1.45 }}>{value}</span>
        </div>
    );

    const grid = (
        <div style={{ flex: m ? undefined : '1 1 600px', minWidth: 0, padding: m ? 16 : 28, borderRadius: m ? 20 : 24, border: `1px solid ${SD.gray200}`, background: SD.white, boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: m ? 8 : 10, marginBottom: m ? 12 : 20 }}>
                <strong aria-live="polite" style={{ flex: '1 1 auto', fontSize: m ? 18 : 22, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{cal.title}</strong>
                <button type="button" onClick={cal.today} style={btn}>오늘</button>
                <button type="button" aria-label="이전 달" onClick={cal.prev} style={iconBtn}><SIcon name="chevronLeft" size={18} stroke={2} /></button>
                <button type="button" aria-label="다음 달" onClick={cal.next} style={iconBtn}><SIcon name="chevronRight" size={18} stroke={2} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: m ? 4 : 6, marginBottom: m ? 4 : 6 }}>
                {cal.weekdays.map((w) => <span key={w} style={{ textAlign: 'center', fontSize: m ? 12 : 13, fontWeight: 700, color: SD.gray600, padding: m ? '4px 0' : '6px 0' }}>{w}</span>)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: m ? 4 : 6 }}>
                {cal.cells.map((c, i) => {
                    if (!c) return <span key={i} />;
                    const n = c.info;
                    const milky = n.kind === 'milky', stars = n.kind === 'stars';
                    const picked = cal.isPicked(n.day);
                    const bg = milky ? GUIDE_BEST_BG : stars ? STAR_BG : 'transparent';
                    const border = picked ? GUIDE_MINT : c.today ? SD.gray900 : milky ? GUIDE_BEST_BG : stars ? STAR_BG : SD.gray100;
                    return (
                        <button key={i} type="button" onClick={() => cal.pick(n.day)} aria-pressed={picked}
                            aria-label={`${n.m + 1}월 ${n.day}일${milky ? ' 은하수 최적' : stars ? ' 별 보기 좋은 밤' : ''}${c.today ? ' 오늘' : ''}`}
                            style={{ minHeight: m ? 50 : 72, padding: m ? 0 : 8, borderRadius: m ? 10 : 12, boxSizing: 'border-box', background: bg, border: `${picked ? 2 : 1.5}px solid ${border}`,
                                display: 'flex', flexDirection: 'column', alignItems: m ? 'center' : 'stretch', justifyContent: m ? 'center' : 'space-between', gap: 4, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
                            <span style={{ display: 'flex', alignItems: 'center', justifyContent: m ? 'center' : 'space-between', flexDirection: m ? 'column' : 'row', gap: 4 }}>
                                <span style={{ fontSize: m ? 14 : 15, fontWeight: milky || stars || c.today ? 700 : 500, color: milky ? SD.mint800 : stars ? STAR_TEXT : SD.gray900, fontVariantNumeric: 'tabular-nums' }}>{n.day}</span>
                                <MoonDot phase={n.phase} size={14} />
                            </span>
                            {!m && <span style={{ fontSize: 11, fontWeight: 700, color: milky ? GUIDE_MINT_TEXT : STAR_TEXT, whiteSpace: 'nowrap' }}>{milky ? '은하수' : stars ? '별' : ''}</span>}
                        </button>
                    );
                })}
            </div>
            <div style={{ marginTop: m ? 12 : 18, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: m ? '6px 14px' : '8px 20px', fontSize: m ? 12 : 13, color: SD.gray600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 4, background: GUIDE_BEST_BG }} />은하수 최적</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 4, background: STAR_BG }} />별 보기 좋은 밤</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 4, border: `1.5px solid ${SD.gray900}`, boxSizing: 'border-box' }} />오늘</span>
                {!m && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 9999, background: '#F2C94C' }} />달 모양</span>}
                <span>· 날짜를 누르면 그 밤을 볼 수 있어요</span>
            </div>
        </div>
    );

    const panel = (
        <aside aria-live="polite" style={{ flex: m ? undefined : '1 1 300px', minWidth: 0, marginTop: m ? 12 : 0, padding: m ? 20 : 28, borderRadius: m ? 20 : 24, background: SD.gray900, color: SD.white,
            display: 'flex', flexDirection: 'column', gap: m ? 16 : 20, boxSizing: 'border-box' }}>
            <div>
                <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>{cal.selLabel} · {cal.selText}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <MoonDot phase={cal.info.phase} size={40} shade="#3a3d44" />
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <strong style={{ fontSize: m ? 18 : 20, fontWeight: 700 }}>{cal.verdict}</strong>
                        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>달 밝기 {cal.illumPct}%</span>
                    </span>
                </div>
            </div>
            <div style={{ padding: m ? 14 : 18, borderRadius: 16, background: 'rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {row('완전히 어두운 시간', cal.darkText)}
                {row('은하수 중심부 보이는 시간', cal.milkyText)}
            </div>
            <button type="button" onClick={cal.goNext} disabled={!cal.nextD}
                style={{ padding: m ? 14 : 18, borderRadius: 16, border: 'none', background: 'rgba(255,255,255,0.08)', color: SD.white, textAlign: 'left', fontFamily: 'inherit', cursor: cal.nextD ? 'pointer' : 'default' }}>
                <span style={{ display: 'block', margin: '0 0 4px', fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>다음 은하수 최적일 (누르면 달력에서 보기)</span>
                <span style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: m ? 16 : 18, fontWeight: 700 }}>{cal.nextText}</strong>
                    <span style={{ fontSize: m ? 18 : 22, fontWeight: 700, color: '#5FD4B3', fontVariantNumeric: 'tabular-nums' }}>{cal.nextD}</span>
                </span>
            </button>
            <div>
                <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>{cal.rangesTitle}</p>
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {cal.ranges.map((r) => <li key={r} style={{ fontSize: m ? 15 : 16, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{r}</li>)}
                </ul>
                <p style={{ margin: '10px 0 0', fontSize: 13, lineHeight: 1.6, color: 'rgba(255,255,255,0.7)' }}>{cal.season}</p>
            </div>
            <a href="/products" onClick={(e) => { e.preventDefault(); navigate('/products'); }}
                style={{ marginTop: 'auto', height: 48, borderRadius: m ? 12 : 9999, background: GUIDE_MINT, color: SD.white, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                은하수 투어 보기
            </a>
            <p style={{ margin: '-8px 0 0', fontSize: 12, lineHeight: 1.5, color: 'rgba(255,255,255,0.55)' }}>
                {cal.site} 기준으로 해·달·은하수 위치를 계산했어요. 날씨와 구름은 반영하지 않아요.
            </p>
        </aside>
    );

    return (
        <section aria-labelledby="g-cal" style={m ? { padding: '64px 20px 0' } : { ...SD_CONTAINER, paddingTop: 104 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: m ? 16 : 24 }}>
                <div>
                    <h2 id="g-cal" style={{ margin: 0, fontSize: m ? 22 : 30, fontWeight: 700, letterSpacing: m ? '-0.3px' : '-0.4px', color: SD.gray900 }}>실시간 은하수 달력</h2>
                    <p style={{ margin: m ? '4px 0 0' : '6px 0 0', fontSize: m ? 14 : 15, lineHeight: 1.5, color: SD.gray600 }}>해·달·은하수 위치를 날마다 계산해 은하수 보기 좋은 밤을 알려 드려요.</p>
                </div>
            </div>
            {m ? <>{grid}{panel}</> : <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'stretch' }}>{grid}{panel}</div>}
        </section>
    );
}
