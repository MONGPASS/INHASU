import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../components/admin/AdminLayout';
import {
    AdminButton, AdminIconButton, AdminSegmented, AdminTextButton, IconChat, IconCheck, IconChevronRight, IconClock, IconCoins, IconCoupon,
    IconDocumentText, IconFlight, IconHome, IconPencil, IconRefresh,
} from '../components/admin/ui';
import { useAdminWorkspace } from '../components/admin/AdminWorkspaceContext';
import { TrafficSources, useAdminTraffic, type AdminTraffic } from '../components/admin/dashboard/TrafficSources';
import { PerformancePanel, performanceUntil, useAdminPerformance, type AdminPerformance } from '../components/admin/dashboard/PerformancePanel';
import { performanceSum } from '../utils/adminPerformance';
import type { AdminWorkBooking, AdminWorkspaceData } from '../types/adminWorkspace';
import {
    dashboardAvailability, dashboardBookingGroup, dashboardBookingSplit, dashboardDate, dashboardDepartures,
    dashboardNumber, dashboardPeriod, dashboardSeoulDate, dashboardWon, type DashboardDeparture,
} from '../utils/adminDashboard';
import styles from './AdminDashboard.module.css';

interface DashboardState {
    data: AdminWorkspaceData | null;
    loading: boolean;
    error: string;
    refresh: () => Promise<void>;
}

const metricLabel = (label: string, value: number | null | undefined, unit: string) =>
    `${label}: ${dashboardNumber(value)}${value != null ? unit : ''}`;

const seoulClock = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
const seoulHour = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', hourCycle: 'h23' });
/** 인사말은 한국시간 지금 시각으로 고른다. */
function greeting(now = new Date()): string {
    const hour = Number(seoulHour.format(now));
    return hour < 5 ? '늦은 밤이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '좋은 오후예요' : '좋은 저녁이에요';
}
/** "15:49": the time the workspace data was read, Korean time. */
function readTime(value: string): string {
    const time = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(value) ? `${value.replace(' ', 'T')}Z` : value;
    const date = new Date(time);
    return Number.isFinite(date.getTime()) ? seoulClock.format(date) : '';
}
const shortDay = (key: string) => /^\d{4}-\d{2}-\d{2}$/.test(key) ? key.slice(2).replaceAll('-', '.') : '일정 미정';

function SectionState({ loading, complete, error, empty }: { loading: boolean; complete: boolean; error: string; empty: string }) {
    return <div className={styles.empty} role={loading ? 'status' : undefined}>
        <p>{loading ? '자료를 불러오고 있습니다.' : complete ? empty : error || '일부 자료를 불러오지 못했습니다. 다시 조회해 주세요.'}</p>
    </div>;
}

function CardHead({ id, title, count, countLabel, to, note }: { id: string; title: string; count?: string; countLabel?: string; to?: string; note?: string }) {
    return <div className={styles.cardHead}>
        <div className={styles.cardHeadText}>
            <h2 id={id} className={styles.cardTitle}>{title}{count != null && <span className={styles.titleCount} aria-label={countLabel}> {count}</span>}</h2>
            {note && <span className={styles.cardNote}>{note}</span>}
        </div>
        {to && <AdminTextButton to={to} size="sm">전체 보기</AdminTextButton>}
    </div>;
}

interface KpiCard { label: string; value: string; aria: string; icon: React.ReactNode; to: string; main?: boolean; pill?: string; sub: string }

function Kpi({ card }: { card: KpiCard }) {
    const body = <>
        <span className={styles.kpiTop}>
            <span className={`${styles.kpiIcon} ${card.main ? styles.toneAccent : styles.toneGray}`} aria-hidden="true">{card.icon}</span>
            <IconChevronRight className={styles.kpiChevron} aria-hidden="true" />
        </span>
        <span className={styles.kpiText}>
            <span className={styles.kpiLabel}>{card.label}</span>
            <span className={styles.kpiValue} aria-label={card.aria}>{card.value}</span>
        </span>
        <span className={styles.kpiFoot}>
            {card.pill && <span className={`${styles.pill} ${styles.toneAccent}`}>{card.pill}</span>}
            <span className={styles.kpiSub}>{card.sub}</span>
        </span>
    </>;
    return <Link to={card.to} className={styles.kpi}>{body}</Link>;
}

/** 실적 카드 4개: 고른 해의 합계. 확정대기만 오늘 기준이다. */
function performanceCards({ data, loading }: AdminPerformance, year: number): KpiCard[] {
    const find = (y: number) => data?.years.find(item => item.year === y);
    const until = data ? performanceUntil(data, year) : 11;
    const total = (metric: 'inquiries' | 'bookings' | 'sales') => performanceSum(find(year), metric);
    const before = (metric: 'inquiries' | 'bookings' | 'sales', unit: string) => {
        const value = performanceSum(find(year - 1), metric, until);
        if (!data) return loading ? '실적을 불러오는 중' : '실적 조회 실패';
        return value === null ? '전년 자료 없음' : `${until < 11 ? '전년 같은 달' : '전년'} ${dashboardNumber(value)}${unit}`;
    };
    const inquiries = total('inquiries'), bookings = total('bookings'), sales = total('sales');
    const count = (value: number | null | undefined) => value == null ? '—' : `${dashboardNumber(value)}건`;
    return [
        { label: '상담건수', value: count(inquiries), aria: metricLabel('상담건수', inquiries, '건'), icon: <IconChat />, to: '/admin/quote-desk/inbox', sub: before('inquiries', '건') },
        { label: '투어확정건수', value: count(bookings), aria: metricLabel('투어확정건수', bookings, '건'), icon: <IconCheck />, to: '/admin/reservations',
            pill: inquiries && bookings !== null ? `상담 대비 ${Math.round(bookings / inquiries * 100)}%` : undefined, sub: before('bookings', '건') },
        { label: '확정대기', value: count(data?.pending), aria: metricLabel('확정대기', data?.pending, '건'), icon: <IconClock />, to: '/admin/quote-desk/inbox', sub: '오늘 기준 · 예약금 확인 전' },
        { label: '확정매출', value: dashboardWon(sales), aria: metricLabel('확정매출', sales, '원'), icon: <IconCoupon />, main: true, to: '/admin/reservations', sub: before('sales', '원') },
    ];
}

const DEPARTURE_ICON: Record<DashboardDeparture['next'], React.ReactNode> = {
    deposit: <IconCoins />, contract: <IconPencil />, confirm: <IconCheck />, depart: <IconFlight />,
};
const DEPARTURE_TONES = [styles.toneAccent, styles.toneBlue, styles.tonePurple];

function bookingLook(b: AdminWorkBooking): { icon: React.ReactNode; tone: string } {
    const group = dashboardBookingGroup(b.status);
    if (group === 'confirmed') return { icon: <IconCheck />, tone: styles.toneAccent };
    if (group === 'waiting' && b.depositPaid && !b.contractSigned) return { icon: <IconPencil />, tone: styles.toneBlue };
    return { icon: <IconClock />, tone: styles.toneGray };
}

/** Shared workspace data is presented as received; server counts are never recalculated here. */
const NO_TRAFFIC: AdminTraffic = { load: { status: 'loading' }, retry: () => {}, period: '30d', setPeriod: () => {} };
const NO_PERFORMANCE: AdminPerformance = { data: null, loading: true, error: '', refresh: async () => {}, setData: () => {} };
export function AdminDashboardBody({ data, loading, error, refresh, traffic = NO_TRAFFIC, performance = NO_PERFORMANCE }: DashboardState & { traffic?: AdminTraffic; performance?: AdminPerformance }) {
    const availability = dashboardAvailability(data);
    const initialLoading = loading && !data;
    const metrics = data?.metrics;
    const [picked, setPicked] = useState<number | null>(null);
    const currentYear = performance.data?.currentYear;
    const year = picked ?? currentYear ?? 0;
    const busy = loading || performance.loading;

    const split = dashboardBookingSplit(data);
    const pct = (n: number) => split.total ? n / split.total * 100 : 0;
    const other = split.total - split.confirmed.count - split.waiting.count;

    const departures = dashboardDepartures(data);
    const recent = (data?.bookings || []).slice(0, 5);
    const pendingInquiries = data?.inquiries.filter(inquiry => inquiry.pending) || [];

    const kpis = performanceCards(performance, year);

    const readAt = data ? readTime(data.generatedAt) : '';
    return <div className={`route-anim ${styles.dashboard}`}>
        <header className={styles.head}>
            <div className={styles.hello}>
                <span className={styles.helloIcon} aria-hidden="true"><IconHome /></span>
                <div className={styles.helloText}>
                    <h1>{greeting()}, 관리자님</h1>
                    <p>상담부터 확정매출까지 실적을 한눈에 확인하세요.</p>
                </div>
            </div>
            <div className={styles.headTools}>
                <span className={styles.clock} title={data ? '최근 조회 시각(한국시간)' : undefined}>
                    <IconClock aria-hidden="true" />
                    {data ? `${dashboardDate(data.today)}${readAt ? ` · ${readAt}` : ''}` : initialLoading ? '자료를 확인하고 있습니다' : '운영 자료를 다시 조회해 주세요'}
                </span>
                <AdminIconButton variant="outlined" label={busy ? '조회 중…' : '새로고침'} disabled={busy} onClick={() => { void refresh(); void performance.refresh(); }}><IconRefresh /></AdminIconButton>
                <AdminButton to="/admin/quote-desk/builder" variant="primary" leading={<IconDocumentText />}>견적서 작성</AdminButton>
            </div>
        </header>

        {error && <div className={styles.warning} role="alert">{error}{data && <span>마지막으로 불러온 자료를 표시하고 있습니다.</span>}</div>}
        {!!data?.warnings.length && <div className={styles.warning} role="status">
            <strong>일부 자료를 확인할 수 없습니다.</strong>
            <ul>{data.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
            <span>확인되지 않은 집계는 —로 표시합니다.</span>
        </div>}

        {performance.data && performance.error && <div className={styles.warning} role="alert">{performance.error}<span>마지막으로 불러온 실적을 표시하고 있습니다.</span></div>}
        {!!performance.data?.skipped && <div className={styles.warning} role="status">맞춤 견적 {performance.data.skipped}건의 자료를 읽지 못해 실적에서 빠졌습니다.</div>}

        {!!currentYear && <div className={styles.yearBar}>
            <AdminSegmented label="실적 연도" value={String(year)} onChange={value => setPicked(Number(value))}
                items={[currentYear - 2, currentYear - 1, currentYear].map(y => ({ value: String(y), label: `${y}년` }))} />
            <span>{year - 1}년 11월 – {year}년 10월</span>
        </div>}
        <section className={styles.kpis} aria-label="핵심 지표" aria-busy={performance.loading && !performance.data}>
            {kpis.map(card => <Kpi key={card.label} card={card} />)}
        </section>

        <PerformancePanel performance={performance} year={year}>
        <div className={styles.trio}>
            <section className={styles.card} aria-labelledby="dashboard-departures-title">
                <CardHead id="dashboard-departures-title" title="출발 준비 현황" to="/admin/calendar" />
                {!availability.bookings && data && <p className={styles.partialFlat}>불러온 예약만 표시합니다.</p>}
                <ul className={styles.plainList}>
                    {departures.map((d, index) => <li key={d.key}>
                        <Link to={d.href} className={styles.departure}>
                            <span className={`${styles.squareIcon} ${DEPARTURE_TONES[index % DEPARTURE_TONES.length]}`} aria-hidden="true">{DEPARTURE_ICON[d.next]}</span>
                            <span className={styles.departureBody}>
                                <span className={styles.departureTop}><b>{d.name}</b><span>{d.date}</span></span>
                                <span className={styles.departureStep}>{d.step}</span>
                                <span className={styles.progressRow}>
                                    {/* 진행 막대 길이만 실행 중 계산값이라 인라인 */}
                                    <span className={styles.progress} role="img" aria-label={`준비 ${d.percent}%`}>
                                        <span className={DEPARTURE_TONES[index % DEPARTURE_TONES.length]} style={{ width: `${d.percent}%` }} />
                                    </span>
                                    <span className={styles.progressPct} aria-hidden="true">{d.percent}%</span>
                                </span>
                            </span>
                        </Link>
                    </li>)}
                </ul>
                {!departures.length && <SectionState loading={initialLoading} complete={availability.bookings} error={error} empty="다가오는 출발이 없습니다." />}
            </section>
            <TrafficSources {...traffic} />
            <section className={styles.card} aria-labelledby="dashboard-mix-title">
                <CardHead id="dashboard-mix-title" title="예약 구성" />
                {/* 도넛 비율만 실행 중 계산값이라 인라인(CSS 변수) */}
                <div className={styles.donut} role="img"
                    aria-label={`${availability.bookings ? '전체' : '불러온'} 예약 ${split.total}건 중 확정 ${split.confirmed.count}건, 확정 대기 ${split.waiting.count}건`}
                    style={{ '--dash-confirmed': `${pct(split.confirmed.count)}%`, '--dash-waiting': `${pct(split.confirmed.count + split.waiting.count)}%` } as React.CSSProperties}>
                    <span className={styles.donutHole}>
                        <b>{data ? `${dashboardNumber(split.total)}건` : '—'}</b>
                        <span>{availability.bookings || !data ? '전체 예약' : '불러온 예약'}</span>
                    </span>
                </div>
                <ul className={styles.legend}>
                    <li><span className={`${styles.legendDot} ${styles.fillAccent}`} aria-hidden="true" /><span>예약 확정</span><span className={styles.legendPct}>{Math.round(pct(split.confirmed.count))}%</span><b>{split.confirmed.count}건</b></li>
                    <li><span className={`${styles.legendDot} ${styles.fillBlue}`} aria-hidden="true" /><span>확정 대기</span><span className={styles.legendPct}>{Math.round(pct(split.waiting.count))}%</span><b>{split.waiting.count}건</b></li>
                    {other > 0 && <li><span className={`${styles.legendDot} ${styles.fillGray}`} aria-hidden="true" /><span>그 밖</span><span className={styles.legendPct}>{Math.round(pct(other))}%</span><b>{other}건</b></li>}
                </ul>
            </section>
        </div>

        <div className={styles.pair}>
            <section className={styles.card} aria-labelledby="dashboard-recent-title">
                <CardHead id="dashboard-recent-title" title="최근 예약" to="/admin/reservations" />
                {!availability.bookings && data && <p className={styles.partialFlat}>불러온 예약만 표시합니다. 일부 예약 자료는 확인이 필요합니다.</p>}
                <ul className={styles.plainList}>
                    {recent.map(b => {
                        const look = bookingLook(b);
                        return <li key={b.key}>
                            <Link to={b.href} className={styles.personRow}>
                                <span className={`${styles.roundIcon} ${look.tone}`} aria-hidden="true">{look.icon}</span>
                                <span className={styles.personBody}>
                                    <b>{b.customerName || '이름 미정'}</b>
                                    <span>{b.type === 'quote_booking' ? '견적 예약' : '상품 예약'} · {b.productName || '상품 미정'} · <span aria-hidden="true">{shortDay(b.startDate)}</span>
                                        <span className={styles.srOnly}>여행 기간 {dashboardPeriod(b.startDate, b.endDate)}</span></span>
                                </span>
                                <span className={styles.personEnd}>
                                    <b aria-label={`팀 금액 ${dashboardNumber(b.totalAmount)}${b.totalAmount != null ? '원' : ''}`}>{dashboardWon(b.totalAmount)}</b>
                                    <span className={look.tone}>{b.statusLabel || b.status || '상태 미정'}</span>
                                </span>
                            </Link>
                        </li>;
                    })}
                </ul>
                {!recent.length && <SectionState loading={initialLoading} complete={availability.bookings} error={error} empty="접수된 예약이 없습니다." />}
            </section>

            <section className={styles.card} aria-labelledby="dashboard-inquiries-title">
                <CardHead id="dashboard-inquiries-title" title="견적 문의" to="/admin/quote-desk/inbox"
                    count={data ? dashboardNumber(metrics?.newQuotes) : undefined} countLabel={metricLabel('답변 대기 견적', metrics?.newQuotes, '건')} />
                {!availability.inquiries && data && <p className={styles.partialFlat}>불러온 문의만 표시합니다. 일부 문의 자료는 확인이 필요합니다.</p>}
                <ul className={styles.plainList}>
                    {pendingInquiries.slice(0, 4).map(inquiry => {
                        const received = dashboardSeoulDate(inquiry.createdAt);
                        const name = inquiry.name || '이름 미정';
                        return <li key={inquiry.key}>
                            <Link to={inquiry.href} className={styles.personRow}>
                                <span className={`${styles.roundIcon} ${styles.avatar}`} aria-hidden="true">{name.slice(0, 1)}</span>
                                <span className={styles.personBody}>
                                    <b>{name}</b>
                                    <span>{inquiry.destination || '희망 여행 미정'} · {inquiry.type === 'quote_request' ? '맞춤 견적' : '기존 견적'} · {received ? received.slice(5).replace('-', '.') : '접수일 미정'}</span>
                                </span>
                                <span className={`${styles.pill} ${inquiry.statusLabel === '신규' || inquiry.status === 'new' ? styles.toneBlue : styles.toneAccent}`}>{inquiry.statusLabel || inquiry.status || '답변 대기'}</span>
                            </Link>
                        </li>;
                    })}
                </ul>
                {!pendingInquiries.length && <SectionState loading={initialLoading} complete={availability.inquiries} error={error} empty="답변을 기다리는 문의가 없습니다." />}
            </section>
        </div>
        </PerformancePanel>
    </div>;
}

export const AdminDashboard: React.FC = () => {
    const workspace = useAdminWorkspace();
    const traffic = useAdminTraffic();
    const performance = useAdminPerformance();
    // 시안 A: 화면 제목 대신 본문 머리(인사말·조회 시각·견적서 작성)를 그린다. 위치 표시와 휴대폰 아래 메뉴는 그대로.
    return <AdminLayout activePage="dashboard" title="대시보드" description="상담·예약확정·매출 실적을 전년도와 비교합니다." headingInBody>
        <AdminDashboardBody {...workspace} traffic={traffic} performance={performance} />
    </AdminLayout>;
};
