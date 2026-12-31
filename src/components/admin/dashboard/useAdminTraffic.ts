import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminTrafficData, AdminTrafficPeriod } from '../../../types/adminTraffic';

export type TrafficReady = Extract<AdminTrafficData, { configured: true }>;
export type AdminTrafficLoad = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: AdminTrafficData };

/** 유입 경로 기간(서버 /api/admin/traffic의 period). 비교(+%)는 바로 앞의 같은 길이 기간과 한다. */
export const TRAFFIC_PERIODS: { key: AdminTrafficPeriod; label: string; note: string }[] = [
    { key: 'today', label: '오늘', note: '오늘 하루 · 어제와 비교' },
    { key: 'yesterday', label: '어제', note: '지난 하루 · 그 전날과 비교' },
    { key: '7d', label: '최근 7일', note: '오늘 포함 7일 · 그 전 7일과 비교' },
    { key: '30d', label: '최근 30일', note: '오늘 포함 30일 · 그 전 30일과 비교' },
    { key: '90d', label: '최근 90일', note: '오늘 포함 90일 · 그 전 90일과 비교' },
];
export const trafficPeriodLabel = (period: AdminTrafficPeriod) => TRAFFIC_PERIODS.find(item => item.key === period)?.label || '';

/** 대시보드를 열어 둔 동안 방문 숫자를 다시 읽는 간격(오너 요청: 매시간). */
export const TRAFFIC_REFRESH_MS = 60 * 60_000;

export interface AdminTraffic { load: AdminTrafficLoad; retry: () => void; reload: () => void; period: AdminTrafficPeriod; setPeriod: (period: AdminTrafficPeriod) => void }
/**
 * GA4 aggregates from /api/admin/traffic for the chosen period (처음은 최근 7일). The dashboard reads it once and
 * shares it between the 홈페이지별 방문 card and the 유입 경로 card. A missing setup or failed read is reported as such, never as zero.
 */
export function useAdminTraffic(): AdminTraffic {
    const [period, choose] = useState<AdminTrafficPeriod>('7d');
    const [load, setLoad] = useState<AdminTrafficLoad>({ status: 'loading' });
    const [attempt, setAttempt] = useState(0);
    const readAt = useRef(0);
    // 다시 읽는 동안 보던 숫자는 그대로 둔다
    const reload = useCallback(() => setAttempt(n => n + 1), []);
    const retry = useCallback(() => { setLoad({ status: 'loading' }); reload(); }, [reload]);
    const setPeriod = useCallback((next: AdminTrafficPeriod) => { choose(current => { if (current !== next) setLoad({ status: 'loading' }); return next; }); }, []);
    useEffect(() => {
        const controller = new AbortController();
        readAt.current = Date.now();
        fetch(`/api/admin/traffic?period=${period}`, { credentials: 'same-origin', signal: controller.signal })
            .then(async res => {
                const body = await res.json().catch(() => null);
                if (!res.ok || !body || typeof body.configured !== 'boolean') throw new Error(body?.error || '유입 통계를 불러오지 못했습니다. 다시 시도해 주세요.');
                setLoad({ status: 'ready', data: body as AdminTrafficData });
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setLoad(current => current.status === 'ready' ? current : { status: 'error', message: error instanceof Error ? error.message : String(error) });
            });
        return () => controller.abort();
    }, [period, attempt]);
    // 1분마다 시각만 보고 한 시간이 지났으면 다시 읽는다. 가려진 탭은 다시 볼 때 읽는다.
    useEffect(() => {
        const check = () => { if (!document.hidden && Date.now() - readAt.current >= TRAFFIC_REFRESH_MS) reload(); };
        const timer = window.setInterval(check, 60_000);
        document.addEventListener('visibilitychange', check);
        return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', check); };
    }, [reload]);
    return { load, retry, reload, period, setPeriod };
}

export const trafficReady = (load: AdminTrafficLoad): TrafficReady | null => load.status === 'ready' && load.data.configured ? load.data : null;
