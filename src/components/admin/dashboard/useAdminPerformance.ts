import { useCallback, useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import type { AdminPerformanceData } from '../../../types/adminPerformance';
import { performanceChange, performanceSlot, performanceSum, performanceTotal, type PerformanceMetric } from '../../../utils/adminPerformance';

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

export const METRICS: { key: PerformanceMetric; label: string; unit: string }[] = [
    { key: 'inquiries', label: '상담 건수', unit: '건' }, { key: 'bookings', label: '확정 건수', unit: '건' },
    { key: 'people', label: '확정 인원', unit: '명' }, { key: 'sales', label: '확정 매출', unit: '원' },
];
/** 고른 해의 합계와, 견줄 전년 값(진행 중인 해는 작년 같은 기간) */
export function yearFigure(data: AdminPerformanceData | null, year: number, metric: PerformanceMetric) {
    const find = (y: number) => data?.years.find(item => item.year === y);
    const now = performanceTotal(find(year), metric);
    const before = data && year === data.currentYear ? performanceSum(find(year - 1), metric, performanceUntil(data, year)) : performanceTotal(find(year - 1), metric);
    return { now, before, change: performanceChange(now, before) };
}
