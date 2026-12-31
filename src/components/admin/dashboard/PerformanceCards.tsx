import { useState } from 'react';
import { AdminButton, AdminSegmented, AdminTable, AdminTabs, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr, LineIcon } from '../ui';
import type { AdminPerformanceData } from '../../../types/adminPerformance';
import { PERFORMANCE_MONTHS, performanceChange, performanceSpan, performanceTotal, type PerformanceMetric } from '../../../utils/adminPerformance';
import { dashboardNumber, dashboardWon } from '../../../utils/adminDashboard';
import { chartStep, ringArc } from '../../../utils/dashboardChart';
import { CardHead, cssVars, Delta, Facts } from './DashParts';
import { LineChart } from './LineChart';
import { METRICS, performanceUntil, yearFigure } from './useAdminPerformance';

const metricOf = (key: PerformanceMetric) => METRICS.find(m => m.key === key)!;
/** 매출은 만원으로 줄여 적는다 */
const small = (value: number, metric: PerformanceMetric) => dashboardNumber(metric === 'sales' ? Math.round(value / 10000) : value);
const smallUnit = (metric: PerformanceMetric) => metric === 'sales' ? '만원' : metricOf(metric).unit;
const whole = (value: number | null, metric: PerformanceMetric) => value === null ? '—' : metric === 'sales' ? dashboardWon(value) : `${dashboardNumber(value)}${metricOf(metric).unit}`;

/** 실적: 고른 해와 전년을 같은 달끼리 견준다. */
export function YearPerformance({ data, year, onYear, onInput }: { data: AdminPerformanceData; year: number; onYear: (year: number) => void; onInput: () => void }) {
    const [metric, setMetric] = useState<PerformanceMetric>('bookings');
    const [hover, setHover] = useState<number | null>(null);
    const { label, unit } = metricOf(metric), running = year === data.currentYear, until = performanceUntil(data, year);
    const values = (y: number) => PERFORMANCE_MONTHS.map((_, i) => data.years.find(item => item.year === y)?.months[i][metric] ?? null);
    const now = values(year), before = values(year - 1), total = yearFigure(data, year, metric);
    const peak = (list: (number | null)[]) => list.reduce<number>((best, v, i) => (v ?? 0) > (list[best] ?? 0) ? i : best, 0);
    const picked = hover ?? (running ? until : peak(now)), bestOf = running ? before : now, best = peak(bestOf);
    const filled = now.filter(v => v !== null).length, lastTotal = performanceTotal(data.years.find(item => item.year === year - 1), metric);
    const month = (list: (number | null)[], i: number, y: number) => list[i] === null ? `${y}년 자료 없음` : `${y}년 ${small(list[i]!, metric)}${smallUnit(metric)}`;
    return <section className="adm-dash-card is-wide" aria-labelledby="dashboard-performance-title">
        <CardHead id="dashboard-performance-title" icon="rising" tone="mint" title={`${year}년 ${running ? `${performanceSpan(until)} ` : ''}${label}`}>
            <div className="adm-dash-tools">
                <AdminSegmented label="연도" size="md" className="adm-dash-seg" value={String(year)} onChange={value => { setHover(null); onYear(Number(value)); }}
                    items={[data.currentYear - 1, data.currentYear].map(y => ({ value: String(y), label: `${y}년` }))} />
                <AdminButton variant="weak" leading={<LineIcon name="pencilLine" />} onClick={onInput}>지난 실적 입력</AdminButton>
            </div>
        </CardHead>
        <p className="adm-dash-total"><b className="adm-dash-num">{total.now === null ? '—' : `${dashboardNumber(total.now)}${unit}`}</b><Delta value={total.change} />
            <span>{total.before === null ? `${year - 1}년 자료 없음` : `${year - 1}년${running ? ' 같은 기간' : ''} ${dashboardNumber(total.before)}${unit}`}</span></p>
        <div className="adm-dash-tabline">
            <AdminTabs label="실적 종류" className="adm-dash-tabs" value={metric} onChange={value => { setHover(null); setMetric(value); }} items={METRICS.map(m => ({ value: m.key, label: m.label }))} />
            <p className="adm-dash-legend">{metric === 'sales' && <span>단위: 만원</span>}<span><i className="is-before" />{year - 1}년</span><span><i className="is-now" />{year}년</span></p>
        </div>
        <LineChart step={chartStep(Math.max(1, ...now.map(v => v ?? 0), ...before.map(v => v ?? 0)), metric !== 'sales')} format={value => small(value, metric)}
            lines={[{ tone: 'before', values: before }, { tone: 'now', values: now }]} picked={picked} onPick={setHover}
            labels={PERFORMANCE_MONTHS.map((m, i) => ({ text: `${m}월`, name: `${m}월 ${running && i > until ? `${year}년 아직 없음` : month(now, i, year)}, ${month(before, i, year - 1)}` }))}
            tip={<><span>{PERFORMANCE_MONTHS[picked]}월</span><b className="adm-dash-num">{now[picked] === null ? running && picked > until ? '아직 없음' : '자료 없음' : `${small(now[picked]!, metric)}${smallUnit(metric)}`}</b><span className="adm-dash-num">{month(before, picked, year - 1)}</span></>} />
        {before.every(v => v === null) && <p className="adm-dash-sub">{year - 1}년은 달마다 적은 자료가 없어요</p>}
        <Facts items={[
            [bestOf.some(v => v) ? `${PERFORMANCE_MONTHS[best]}월 ${small(bestOf[best]!, metric)}${smallUnit(metric)}` : '—', `${running ? `${year - 1}년에 ` : ''}가장 많은 달`],
            [total.now === null || !filled ? '—' : `${(Math.round(total.now / filled / (metric === 'sales' ? 10000 : 1) * (metric === 'sales' ? 1 : 10)) / (metric === 'sales' ? 1 : 10)).toLocaleString('ko-KR')}${smallUnit(metric)}`, '한 달 평균'],
            [lastTotal === null ? '—' : `${small(lastTotal, metric)}${smallUnit(metric)}`, `${year - 1}년 전체`],
        ]} />
    </section>;
}

/** 상담에서 확정까지: 상담 가운데 확정된 비율과 전년 비교 */
export function Conversion({ data, year }: { data: AdminPerformanceData; year: number }) {
    const running = year === data.currentYear, asks = yearFigure(data, year, 'inquiries'), booked = yearFigure(data, year, 'bookings'), people = yearFigure(data, year, 'people'), sales = yearFigure(data, year, 'sales');
    const rate = (a: number | null, b: number | null) => a !== null && b ? a / b : null;
    const now = rate(booked.now, asks.now), before = rate(booked.before, asks.before), last = running ? '작년 같은 기간' : '전년';
    const each = rate(sales.now, booked.now), eachBefore = rate(sales.before, booked.before);
    const rows: { label: string; metric: PerformanceMetric; now: number | null; before: number | null; change: number | null }[] = [
        { label: '상담', metric: 'inquiries', ...asks }, { label: '투어 확정', metric: 'bookings', ...booked }, { label: '확정 인원', metric: 'people', ...people },
        { label: '확정 1건당 매출', metric: 'sales', now: each, before: eachBefore, change: performanceChange(each, eachBefore) },
    ];
    return <section className="adm-dash-card is-narrow is-conversion" aria-labelledby="dashboard-conversion-title">
        <CardHead id="dashboard-conversion-title" icon="pie" tone="yellow" title="상담에서 확정까지" note={`${year - 1}년 11월 – ${year}년 10월`} />
        <div className="adm-dash-ring is-rate">
            <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="66" />{!!now && <path d={ringArc(0, Math.max(0.005, Math.min(1, now)))} />}</svg>
            <p><b className="adm-dash-num">{now === null ? '—' : `${Math.round(now * 100)}%`}</b><span>확정</span></p>
        </div>
        <p className="adm-dash-sub is-center">{now === null ? '상담이나 확정 자료가 없어요' : `상담 ${dashboardNumber(asks.now)}건 중 ${dashboardNumber(booked.now)}건 확정`}{before !== null && ` · ${last} ${Math.round(before * 100)}%`}</p>
        <ul className="adm-dash-compare">
            {rows.map(row => <li key={row.label}>
                <span>{row.label}<small className="adm-dash-num">{row.before === null ? '전년 자료 없음' : `${last} ${whole(row.before, row.metric)}`}</small></span>
                <span><b className="adm-dash-num">{whole(row.now, row.metric)}</b><Delta value={row.change} /></span>
            </li>)}
        </ul>
    </section>;
}

/** 연도별 비교: 막대 다섯 해와 표. 진행 중인 해는 작년 같은 기간과 견준다. */
export function YearCompare({ data, year }: { data: AdminPerformanceData; year: number }) {
    const [metric, setMetric] = useState<PerformanceMetric>('sales');
    const totals = data.years.map(item => ({ year: item.year, value: performanceTotal(item, metric) })), max = Math.max(1, ...totals.map(t => t.value ?? 0));
    const last = data.currentYear - 1, change = yearFigure(data, last, metric).change;
    const short = (value: number | null) => value === null ? '—' : metric === 'sales' ? value >= 1e7 ? `${(value / 1e8).toFixed(1)}억` : `${small(value, metric)}만` : whole(value, metric);
    return <section className="adm-dash-card is-full" aria-labelledby="dashboard-years-title">
        <CardHead id="dashboard-years-title" icon="columns" tone="orange" title="연도별 비교" note={`한 해는 전년 11월부터 그해 10월까지 · ${data.currentYear}년은 작년 같은 기간과 비교해요`}>
            <AdminSegmented label="비교할 실적" size="md" className="adm-dash-seg" value={metric} onChange={setMetric} items={(['sales', 'inquiries', 'bookings', 'people'] as const).map(key => ({ value: key, label: key === 'inquiries' ? '상담' : metricOf(key).label }))} />
        </CardHead>
        <div className="adm-dash-years">
            <div className="adm-dash-year-bars">
                <p>{last}년 {metric === 'inquiries' ? '상담' : metricOf(metric).label}{metric === 'sales' || metric === 'people' || metric === 'inquiries' ? '은' : '는'}{' '}
                    {change === null ? '비교할 자료가 없어요' : change === 0 ? '전년과 비슷해요' : `전년보다 ${Math.abs(change)}% ${change < 0 ? '줄었어요' : '늘었어요'}`}</p>
                <ul>{totals.map(t => <li key={t.year} className={t.year === year ? 'is-picked' : undefined}>
                    <span className="adm-dash-bar"><b className="adm-dash-num">{short(t.value)}</b><i style={cssVars({ '--part': (t.value ?? 0) / max })} /></span>
                    <span className="adm-dash-num">{t.year}년</span><small>{t.value === null ? '자료 없음' : t.year === data.currentYear ? '진행 중' : ''}</small>
                </li>)}</ul>
            </div>
            <AdminTable label="연도별 실적" cardOff className="adm-dash-table">
                <AdminThead><AdminTr><AdminTh>연도</AdminTh>{['상담', '확정 건수', '확정 인원', '확정 매출'].map(name => <AdminTh key={name} align="right">{name}</AdminTh>)}</AdminTr></AdminThead>
                <AdminTbody>{[...data.years].reverse().map(item => <AdminTr key={item.year} className={item.year === year ? 'is-picked' : undefined}>
                    <AdminTd nowrap><span className="adm-dash-num">{item.year}년</span>{item.year === data.currentYear && <small> 진행 중</small>}</AdminTd>
                    {METRICS.map(m => { const figure = yearFigure(data, item.year, m.key); return <AdminTd key={m.key} align="right" nowrap><b className="adm-dash-num">{figure.now === null ? '—' : `${dashboardNumber(figure.now)}${m.unit}`}</b><Delta plain value={figure.change} /></AdminTd>; })}
                </AdminTr>)}</AdminTbody>
            </AdminTable>
        </div>
    </section>;
}
