import React, { useMemo, useRef, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import { AdminButton, AdminIconButton, LineIcon } from '../components/admin/ui';
import { useAdminWorkspace } from '../components/admin/AdminWorkspaceContext';
import { CardState } from '../components/admin/dashboard/DashParts';
import { DashboardHero } from '../components/admin/dashboard/DashboardHero';
import { TodoCard } from '../components/admin/dashboard/TodoCard';
import { UpcomingTrips } from '../components/admin/dashboard/UpcomingTrips';
import { Conversion, YearCompare, YearPerformance } from '../components/admin/dashboard/PerformanceCards';
import { SiteVisits, TrafficRing } from '../components/admin/dashboard/VisitCards';
import { PerformanceDialog } from '../components/admin/dashboard/PerformanceDialog';
import { useAdminPerformance, type AdminPerformance } from '../components/admin/dashboard/useAdminPerformance';
import { useAdminTraffic, type AdminTraffic } from '../components/admin/dashboard/useAdminTraffic';
import type { AdminWorkspaceData } from '../types/adminWorkspace';
import { dashboardAvailability, dashboardDepartures, dashboardTodo, type TodoTab } from '../utils/adminDashboard';
import '../components/admin/dashboard/dashboard.css';

interface DashboardState {
    data: AdminWorkspaceData | null;
    loading: boolean;
    error: string;
    refresh: () => Promise<void>;
}
const NO_TRAFFIC: AdminTraffic = { load: { status: 'loading' }, retry: () => {}, reload: () => {}, period: '7d', setPeriod: () => {} };
const NO_PERFORMANCE: AdminPerformance = { data: null, loading: true, error: '', refresh: async () => {}, setData: () => {} };

/** 오너 디자인 ‘한국 대시보드’(2026-12-31). 숫자는 모두 받은 자료에서만 나온다 — 자료가 없으면 0이 아니라 —. */
export function AdminDashboardBody({ data, loading, error, traffic = NO_TRAFFIC, performance = NO_PERFORMANCE }: DashboardState & { traffic?: AdminTraffic; performance?: AdminPerformance }) {
    const availability = dashboardAvailability(data), firstLoad = loading && !data;
    const [picked, setPicked] = useState<number | null>(null);
    const [tab, setTab] = useState<TodoTab>('urgent');
    const [editing, setEditing] = useState(false);
    const todo = useRef<HTMLDivElement>(null);
    const results = performance.data, year = picked ?? results?.currentYear ?? 0;
    const lists = useMemo(() => dashboardTodo(data), [data]), trips = useMemo(() => dashboardDepartures(data), [data]);
    const count = (...groups: string[]) => lists.urgent.filter(row => groups.includes(row.group!)).length;

    const showUrgent = () => {
        setTab('urgent');
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        todo.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
        todo.current?.querySelector<HTMLElement>('#dashboard-todo')?.focus({ preventScroll: true });
    };
    return <div className="route-anim adm-dash" aria-busy={loading || performance.loading}>
        {error && <div className="adm-msg is-negative" role="alert"><p>{error}</p>{data && <p>마지막으로 불러온 자료를 표시하고 있습니다.</p>}</div>}
        {!!data?.warnings.length && <div className="adm-msg is-cautionary" role="status"><strong>일부 자료를 확인할 수 없습니다.</strong>{data.warnings.map((warning, i) => <p key={i}>{warning}</p>)}</div>}
        {results && performance.error && <div className="adm-msg is-negative" role="alert"><p>{performance.error}</p><p>마지막으로 불러온 실적을 표시하고 있습니다.</p></div>}
        {!!results?.skipped && <div className="adm-msg is-cautionary" role="status"><p>맞춤 견적 {results.skipped}건의 자료를 읽지 못해 실적에서 빠졌습니다.</p></div>}

        <DashboardHero performance={performance} year={year} onUrgent={showUrgent}
            urgent={data && { all: lists.urgent.length, soon: count('soon'), deposit: count('deposit', 'overdue'), late: count('late') }} />

        <div className="adm-dash-line" ref={todo}>
            <TodoCard lists={lists} tab={tab} onTab={setTab} complete={availability.tasks} loading={firstLoad} error={error} />
            <UpcomingTrips trips={trips} complete={availability.bookings} loading={firstLoad} error={error} />
        </div>
        {results ? <>
            <div className="adm-dash-line">
                <YearPerformance data={results} year={year} onYear={setPicked} onInput={() => setEditing(true)} />
                <Conversion data={results} year={year} />
            </div>
            <YearCompare data={results} year={year} />
        </> : <section className="adm-dash-card is-full" aria-label="실적"><CardState loading={performance.loading}>
            <p role={performance.loading ? undefined : 'alert'}>{performance.loading ? '실적을 불러오고 있습니다.' : performance.error}</p>
            {!performance.loading && <AdminButton variant="weak" size="sm" onClick={() => { void performance.refresh(); }}>다시 시도</AdminButton>}
        </CardState></section>}
        <div className="adm-dash-line">
            <SiteVisits load={traffic.load} retry={traffic.retry} />
            <TrafficRing {...traffic} />
        </div>
        {results && editing && <PerformanceDialog data={results} onClose={() => setEditing(false)} onSaved={performance.setData} />}
    </div>;
}

export const AdminDashboard: React.FC = () => {
    const workspace = useAdminWorkspace(), traffic = useAdminTraffic(), performance = useAdminPerformance();
    const busy = workspace.loading || performance.loading;
    return <AdminLayout activePage="dashboard" title="대시보드" headingInBody barActions={<>
        <AdminIconButton label={busy ? '불러오는 중' : '새로고침'} variant="outlined" className="at-bar-icon" disabled={busy} onClick={() => { void workspace.refresh(); void performance.refresh(); traffic.reload(); }}><LineIcon name="reload" /></AdminIconButton>
        <AdminButton variant="primary" to="/admin/quote-desk/builder" className="at-bar-main" leading={<LineIcon name="pencilLine" />}>견적서 작성</AdminButton>
    </>}>
        <AdminDashboardBody {...workspace} traffic={traffic} performance={performance} />
    </AdminLayout>;
};
