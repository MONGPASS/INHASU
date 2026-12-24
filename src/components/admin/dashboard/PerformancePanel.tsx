import React, { useCallback, useEffect, useState } from 'react';
import { AdminButton, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr, IconPencil } from '../ui';
import { api } from '../../../lib/api';
import type { AdminPerformanceData, PerformanceYear } from '../../../types/adminPerformance';
import { PERFORMANCE_MONTHS, performanceChange, performanceChangeText, performanceSlot, performanceSum, type PerformanceMetric } from '../../../utils/adminPerformance';
import { dashboardNumber } from '../../../utils/adminDashboard';
import { PerformanceDialog } from './PerformanceDialog';
import styles from './PerformancePanel.module.css';

export interface AdminPerformance {
    data: AdminPerformanceData | null;
    loading: boolean;
    error: string;
    refresh: () => Promise<void>;
    setData: (data: AdminPerformanceData) => void;
}
export function useAdminPerformance(): AdminPerformance {
    const [data, setData] = useState<AdminPerformanceData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const refresh = useCallback(async () => {
        setLoading(true);
        try { setData(await api.adminPerformance.get()); setError(''); }
        catch (e) { setError(e instanceof Error ? e.message : '실적을 불러오지 못했습니다.'); }
        finally { setLoading(false); }
    }, []);
    useEffect(() => { void refresh(); }, [refresh]);
    return { data, loading, error, refresh, setData };
}

/** 진행 중인 해는 이번 달까지만 전년과 비교한다(0 = 11월). */
export const performanceUntil = (data: AdminPerformanceData, year: number) =>
    year === data.currentYear ? performanceSlot(data.today)?.month ?? 11 : 11;

const METRICS: { key: PerformanceMetric; label: string }[] = [
    { key: 'inquiries', label: '상담건수' }, { key: 'bookings', label: '예약확정 건수' }, { key: 'sales', label: '달성액' },
];
const Change = ({ value }: { value: number | null }) =>
    <span className={value !== null && value > 0 ? styles.up : value !== null && value < 0 ? styles.down : undefined}>{performanceChangeText(value)}</span>;

function MonthlyTable({ data, year }: { data: AdminPerformanceData; year: number }) {
    const shown = [year, year - 1, year - 2];
    const find = (y: number) => data.years.find(item => item.year === y);
    // 이번 달 칸은 어느 해를 보든 머리글부터 맨 아래까지 한 줄로 강조한다.
    const thisMonth = performanceSlot(data.today)?.month ?? 0;
    const now = (i: number) => i === thisMonth ? styles.now : undefined;
    return <AdminTable label={`${year}년 월별 실적 비교`} cardOff className={styles.table}>
        <AdminThead><AdminTr>
            <AdminTh className={styles.stick}>구분</AdminTh>
            {PERFORMANCE_MONTHS.map((month, i) => <AdminTh key={month} align="right" className={now(i)} aria-current={i === thisMonth ? 'date' : undefined}>{month}월</AdminTh>)}
            <AdminTh align="right">합계</AdminTh><AdminTh align="right">전년 대비</AdminTh>
        </AdminTr></AdminThead>
        <AdminTbody>
            {METRICS.map(metric => <React.Fragment key={metric.key}>
                <AdminTr className={styles.group}>
                    <AdminTd colSpan={thisMonth + 1} nowrap><span className={styles.groupName}>{metric.label}{metric.key === 'sales' && ' (원)'}</span></AdminTd>
                    <AdminTd className={styles.now} /><AdminTd colSpan={13 - thisMonth} />
                </AdminTr>
                {shown.map(y => {
                    const item = find(y), until = performanceUntil(data, y);
                    return <AdminTr key={y} className={y === year ? styles.current : undefined}>
                        <AdminTd nowrap className={styles.stick}>{y}년</AdminTd>
                        {PERFORMANCE_MONTHS.map((month, i) => <AdminTd key={month} align="right" nowrap className={now(i)}>{dashboardNumber(item?.months[i][metric.key])}</AdminTd>)}
                        <AdminTd align="right" nowrap className={styles.total}>{dashboardNumber(performanceSum(item, metric.key))}</AdminTd>
                        <AdminTd align="right" nowrap><Change value={performanceChange(performanceSum(item, metric.key), performanceSum(find(y - 1), metric.key, until))} /></AdminTd>
                    </AdminTr>;
                })}
            </React.Fragment>)}
        </AdminTbody>
    </AdminTable>;
}

function YearlyTable({ data }: { data: AdminPerformanceData }) {
    const rows: { label: string; value: (year: PerformanceYear) => number | null; unit: string }[] = [
        { label: '인원수', value: y => y.people, unit: '명' },
        { label: '건수', value: y => performanceSum(y, 'bookings'), unit: '건' },
        { label: '총액', value: y => performanceSum(y, 'sales'), unit: '원' },
    ];
    // 끝나지 않은 해를 지난해 전체와 비교하면 늘 크게 줄어 보이므로 증감 대신 ‘진행 중’으로 적는다.
    return <AdminTable label="연도별 매출 비교" cardOff className={styles.table}>
        <AdminThead><AdminTr>
            <AdminTh className={styles.stick}>연도</AdminTh>
            {data.years.map((y, i) => <React.Fragment key={y.year}>
                <AdminTh align="right">{y.year}년</AdminTh>
                {i > 0 && <AdminTh align="right">{y.year === data.currentYear ? '' : '전년 대비'}</AdminTh>}
            </React.Fragment>)}
        </AdminTr></AdminThead>
        <AdminTbody>
            {rows.map(row => <AdminTr key={row.label}>
                <AdminTd nowrap className={styles.stick}>{row.label}</AdminTd>
                {data.years.map((y, i) => {
                    const value = row.value(y);
                    return <React.Fragment key={y.year}>
                        <AdminTd align="right" nowrap className={styles.total}>{dashboardNumber(value)}{value !== null && row.unit}</AdminTd>
                        {i > 0 && <AdminTd align="right" nowrap>{y.year === data.currentYear ? <span className={styles.note}>진행 중</span>
                            : <Change value={performanceChange(value, row.value(data.years[i - 1]))} />}</AdminTd>}
                    </React.Fragment>;
                })}
            </AdminTr>)}
        </AdminTbody>
    </AdminTable>;
}

/** children은 월별 표와 연도별 표 사이에 들어간다. */
export function PerformancePanel({ performance, year, children }: { performance: AdminPerformance; year: number; children?: React.ReactNode }) {
    const { data, loading, error } = performance;
    const [editing, setEditing] = useState(false);
    const state = !data && <p className={styles.state} role={loading ? 'status' : 'alert'}>{loading ? '실적을 불러오고 있습니다.' : error}</p>;
    return <>
        <section className={styles.card} id="dashboard-performance" aria-labelledby="dashboard-performance-title">
            <div className={styles.head}>
                <div>
                    <h2 id="dashboard-performance-title">월별 실적 비교</h2>
                    <p>전년도·전전년도와 같은 달끼리 비교해요. —는 자료 없음이에요.</p>
                </div>
                <AdminButton size="sm" variant="secondary" leading={<IconPencil />} disabled={!data} onClick={() => setEditing(true)}>지난 실적 입력</AdminButton>
            </div>
            {data ? <MonthlyTable data={data} year={year} /> : state}
        </section>
        {children}
        <section className={styles.card} aria-labelledby="dashboard-years-title">
            <div className={styles.head}><div>
                <h2 id="dashboard-years-title">연도별 매출 비교</h2>
                <p>한 해는 전년 11월부터 그해 10월까지예요.</p>
            </div></div>
            {data ? <YearlyTable data={data} /> : state}
        </section>
        {data && editing && <PerformanceDialog data={data} onClose={() => setEditing(false)} onSaved={next => { performance.setData(next); setEditing(false); }} />}
    </>;
}
