import React, { useState } from 'react';
import { AdminSegmented, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr } from '../ui';
import type { AdminPerformanceData, PerformanceYear } from '../../../types/adminPerformance';
import { PERFORMANCE_MONTHS, performanceChange, performanceGap, performanceSlot, performanceSpan, performanceSum, type PerformanceMetric } from '../../../utils/adminPerformance';
import { dashboardNumber } from '../../../utils/adminDashboard';
import styles from './MonthlyPerformance.module.css';

const METRICS: { key: PerformanceMetric; label: string; unit: string }[] = [
    { key: 'inquiries', label: '상담 건수', unit: '건' }, { key: 'bookings', label: '확정 건수', unit: '건' },
    { key: 'people', label: '확정 인원', unit: '명' }, { key: 'sales', label: '확정 매출', unit: '원' },
];
/** 막대 위와 차이에 적는 짧은 수. 매출은 만원 단위다. */
const short = (value: number, metric: PerformanceMetric) => dashboardNumber(metric === 'sales' ? Math.round(value / 10000) : value);
const gapText = (gap: number, metric: PerformanceMetric) =>
    gap === 0 ? '같음' : `${gap > 0 ? '▲' : '▼'} ${short(Math.abs(gap), metric)}${metric === 'sales' ? '만' : ''}`;

function Gap({ now, before, metric }: { now: number | null; before: number | null; metric: PerformanceMetric }) {
    const gap = performanceGap(now, before);
    return gap === null ? null : <span className={`${gap > 0 ? styles.up : styles.gap} ${metric === 'sales' ? styles.money : ''}`}><span className={styles.srOnly}>전년도보다 </span>{gapText(gap, metric)}</span>;
}

function Bar({ value, max, metric, now }: { value: number | null; max: number; metric: PerformanceMetric; now?: boolean }) {
    return <span className={now ? styles.barNow : styles.bar}>
        {value !== null && <><b>{short(value, metric)}</b><svg width="100%" height={`${value / max * 100}%`} /></>}
    </span>;
}

/** 월별 실적: 올해와 전년도 두 해만 같은 달끼리 견준다(2026-12-29 오너 요청). 고른 지표는 막대로, 네 지표는 아래 표로 함께 본다. */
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
    const max = Math.max(1, ...PERFORMANCE_MONTHS.flatMap((_, i) => [at(year, metric, i) ?? 0, at(last, metric, i) ?? 0]));
    // 휴대폰에서는 고른 지표의 두 칸만 남긴다.
    const only = (key: PerformanceMetric, extra?: string) => [extra, key === metric ? '' : styles.other].filter(Boolean).join(' ') || undefined;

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
        <ol className={`${styles.chart} ${metric === 'sales' ? styles.wide : ''}`} aria-hidden="true">
            {PERFORMANCE_MONTHS.map((month, i) => <li key={month} className={i === thisMonth ? styles.nowMonth : undefined}>
                <span className={styles.plot}><Bar value={at(last, metric, i)} max={max} metric={metric} /><Bar value={at(year, metric, i)} max={max} metric={metric} now /></span>
                <span className={styles.month}>{month}월</span>
            </li>)}
        </ol>
        <AdminTable label={`${year}년과 ${last}년 월별 실적`} cardOff className={styles.table}>
            <AdminThead>
                <AdminTr>
                    <AdminTh rowSpan={2}>월</AdminTh>
                    {METRICS.map(m => <AdminTh key={m.key} colSpan={2} align="center" className={only(m.key, styles.first)}>{m.label}{m.key === 'sales' && ' (원)'}</AdminTh>)}
                </AdminTr>
                <AdminTr>
                    {METRICS.map(m => <React.Fragment key={m.key}>
                        <AdminTh align="right" className={only(m.key, styles.first)}>{last}년</AdminTh><AdminTh align="right" className={only(m.key, styles.ink)}>{year}년</AdminTh>
                    </React.Fragment>)}
                </AdminTr>
            </AdminThead>
            <AdminTbody>
                {PERFORMANCE_MONTHS.map((month, i) => <AdminTr key={month} className={i === thisMonth ? styles.current : undefined}>
                    <AdminTd nowrap className={styles.name} aria-current={i === thisMonth ? 'date' : undefined}>{month}월{i === thisMonth && <span>이번 달</span>}</AdminTd>
                    {METRICS.map(m => <React.Fragment key={m.key}>
                        <AdminTd align="right" nowrap className={only(m.key, styles.first)}>{dashboardNumber(at(last, m.key, i))}</AdminTd>
                        <AdminTd align="right" nowrap className={only(m.key, styles.value)}>{i <= thisMonth && <><b>{dashboardNumber(at(year, m.key, i))}</b><Gap now={at(year, m.key, i)} before={at(last, m.key, i)} metric={m.key} /></>}</AdminTd>
                    </React.Fragment>)}
                </AdminTr>)}
                <AdminTr className={styles.sum}>
                    <AdminTd nowrap className={styles.name}>{span} 합계</AdminTd>
                    {METRICS.map(m => <React.Fragment key={m.key}>
                        <AdminTd align="right" nowrap className={only(m.key, styles.first)}>{dashboardNumber(performanceSum(find(last), m.key, thisMonth))}</AdminTd>
                        <AdminTd align="right" nowrap className={only(m.key, styles.value)}><b>{dashboardNumber(performanceSum(find(year), m.key))}</b><Gap now={performanceSum(find(year), m.key)} before={performanceSum(find(last), m.key, thisMonth)} metric={m.key} /></AdminTd>
                    </React.Fragment>)}
                </AdminTr>
                {thisMonth < 11 && <AdminTr>
                    <AdminTd nowrap className={styles.name}>한 해 합계</AdminTd>
                    {METRICS.map(m => <React.Fragment key={m.key}>
                        <AdminTd align="right" nowrap className={only(m.key, styles.first)}>{dashboardNumber(performanceSum(find(last), m.key) ?? (m.key === 'people' ? find(last)?.people : null))}</AdminTd>
                        <AdminTd align="right" nowrap className={only(m.key, styles.value)}><span className={styles.gap}>진행 중</span></AdminTd>
                    </React.Fragment>)}
                </AdminTr>}
            </AdminTbody>
        </AdminTable>
    </>;
}
