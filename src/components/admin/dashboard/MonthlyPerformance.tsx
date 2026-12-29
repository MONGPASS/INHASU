import { useState } from 'react';
import { AdminSegmented } from '../ui';
import type { AdminPerformanceData, PerformanceYear } from '../../../types/adminPerformance';
import { PERFORMANCE_MONTHS, performanceChange, performanceSlot, performanceSpan, performanceSum, type PerformanceMetric } from '../../../utils/adminPerformance';
import { dashboardNumber } from '../../../utils/adminDashboard';
import styles from './MonthlyPerformance.module.css';

const METRICS: { key: PerformanceMetric; label: string; unit: string }[] = [
    { key: 'inquiries', label: '상담 건수', unit: '건' }, { key: 'bookings', label: '확정 건수', unit: '건' },
    { key: 'people', label: '확정 인원', unit: '명' }, { key: 'sales', label: '확정 매출', unit: '원' },
];
/** 막대에 적는 짧은 수. 매출은 만원 단위다. */
const short = (value: number, metric: PerformanceMetric) => dashboardNumber(metric === 'sales' ? Math.round(value / 10000) : value);

function Bar({ value, max, metric, now }: { value: number | null; max: number; metric: PerformanceMetric; now?: boolean }) {
    return <span className={now ? styles.barNow : styles.bar}>
        {value !== null && <><b>{short(value, metric)}</b><svg width="100%" height={`${value / max * 100}%`} /></>}
    </span>;
}

/** 월별 실적: 올해와 전년도 두 해만 같은 달끼리 견준다(2026-12-29 오너 요청). 지표 하나를 골라 막대로 본다. */
export function MonthlyPerformance({ data }: { data: AdminPerformanceData }) {
    const [metric, setMetric] = useState<PerformanceMetric>('bookings');
    const year = data.currentYear, last = year - 1;
    const find = (y: number): PerformanceYear | undefined => data.years.find(item => item.year === y);
    const at = (y: number, key: PerformanceMetric, i: number) => find(y)?.months[i][key] ?? null;
    const thisMonth = performanceSlot(data.today)?.month ?? 11;
    const span = performanceSpan(thisMonth);
    const { label, unit } = METRICS.find(m => m.key === metric)!;
    const total = performanceSum(find(year), metric), before = performanceSum(find(last), metric, thisMonth);
    const change = performanceChange(total, before);
    const figure = (value: number | null) => value === null ? '—' : <>{short(value, metric)}<i>{metric === 'sales' ? '만원' : unit}</i></>;
    const max = Math.max(1, ...PERFORMANCE_MONTHS.flatMap((_, i) => [at(year, metric, i) ?? 0, at(last, metric, i) ?? 0]));

    return <>
        <AdminSegmented label="막대로 볼 실적" className={styles.tabs} value={metric} onChange={setMetric} items={METRICS.map(m => ({ value: m.key, label: m.label }))} />
        <div className={styles.summary}>
            <p>
                <span>{year}년 {span} {label}</span>
                <strong>{dashboardNumber(total)}{total !== null && unit}</strong>
            </p>
            <p>
                <span>{last}년 같은 기간</span>
                <b>{dashboardNumber(before)}{before !== null && unit}</b>
                {change !== null && <em className={change > 0 ? styles.up : undefined}>{change === 0 ? '같음' : `${change > 0 ? '▲' : '▼'} ${Math.abs(change)}%`}</em>}
            </p>
            <p className={styles.legend}>
                <span><i className={styles.keyNow} />{year}년</span><span><i className={styles.key} />{last}년</span>
                {metric === 'sales' && <span>단위: 만원</span>}
            </p>
        </div>
        <ol className={`${styles.chart} ${metric === 'sales' ? styles.wide : ''}`}>
            {PERFORMANCE_MONTHS.map((month, i) => <li key={month} className={i === thisMonth ? styles.nowMonth : undefined} aria-current={i === thisMonth ? 'date' : undefined}>
                <span className={styles.plot} aria-hidden="true"><Bar value={at(last, metric, i)} max={max} metric={metric} /><Bar value={at(year, metric, i)} max={max} metric={metric} now /></span>
                <span className={styles.month}>{month}월</span>
                <span className={styles.figures}>
                    <span><i>{last}년 </i>{figure(at(last, metric, i))}</span>
                    {i <= thisMonth && <b><i>{year}년 </i>{figure(at(year, metric, i))}</b>}
                </span>
            </li>)}
        </ol>
    </>;
}
