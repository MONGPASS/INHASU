import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LineIcon, type LineIconName } from '../ui';
import guideSvg from '../../../assets/dashboard-guide.svg?raw';
import { performanceSpan } from '../../../utils/adminPerformance';
import { dashboardNumber, dashboardWon } from '../../../utils/adminDashboard';
import { Delta } from './DashParts';
import { performanceUntil, yearFigure, type AdminPerformance } from './useAdminPerformance';

const seoulHour = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', hourCycle: 'h23' });
const seoulNow = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** 인사말은 한국시간 지금 시각으로 고른다. */
function greeting(now: Date): string {
    const hour = Number(seoulHour.format(now));
    return hour < 5 ? '늦은 밤이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '좋은 오후예요' : '좋은 저녁이에요';
}
function useMinute() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 30_000); return () => window.clearInterval(timer); }, []);
    return now;
}

export interface UrgentCounts { all: number; soon: number; deposit: number; late: number }
/** 급한 일을 적은 피켓을 든 캐릭터. 피켓의 줄마다 그 업무로 가는 링크를 얹는다. 급한 일이 없으면 피켓을 내린다. */
function Guide({ urgent, onUrgent }: { urgent: UrgentCounts | null; onUrgent: () => void }) {
    const shown = !!urgent?.all;
    // 저장소에 든 고정 그림에 건수(숫자)만 끼운다 — 고객 글자는 넣지 않는다
    const drawing = useMemo(() => ({ __html: guideSvg.replace('%ALL%', `${urgent?.all ?? 0}건`).replace('%SOON%', `${urgent?.soon ?? 0}건`).replace('%PAID%', `${urgent?.deposit ?? 0}건`).replace('%LATE%', `${urgent?.late ?? 0}건`) }), [urgent?.all, urgent?.soon, urgent?.deposit, urgent?.late]);
    return <div className={`adm-dash-guide-man ${shown ? '' : 'is-free'}`}>
        <div dangerouslySetInnerHTML={drawing} />
        {shown && <>
            <button type="button" className="adm-dash-sign is-all" title="아래 급한 일 목록 보기" aria-label={`급한 일 ${urgent.all}건 목록 보기`} onClick={onUrgent} />
            <Link className="adm-dash-sign is-soon" to="/admin/calendar" title="투어 캘린더 열기" aria-label={`곧 출발하는 투어 ${urgent.soon}건, 투어 캘린더 열기`} />
            <Link className="adm-dash-sign is-paid" to="/admin/reservations" title="통합 예약 목록 열기" aria-label={`입금 확인할 예약 ${urgent.deposit}건, 통합 예약 목록 열기`} />
            <Link className="adm-dash-sign is-late" to="/admin/quote-desk/inbox" title="견적 문의 열기" aria-label={`답변이 늦은 문의 ${urgent.late}건, 견적 문의 열기`} />
        </>}
    </div>;
}

function Tile({ label, value, icon, to, main, children }: { label: string; value: string; icon: LineIconName; to: string; main?: boolean; children: React.ReactNode }) {
    return <Link to={to} className={`adm-dash-tile ${main ? 'is-main' : ''}`}>
        <span className="adm-dash-tile-top"><span className="adm-dash-tile-icon"><LineIcon name={icon} /></span><LineIcon name="right" /></span>
        <span className="adm-dash-tile-label">{label}</span>
        <b className="adm-dash-num adm-dash-tile-value">{value}</b>
        <span className="adm-dash-tile-foot">{children}</span>
    </Link>;
}

export function DashboardHero({ performance, year, urgent, onUrgent }: { performance: AdminPerformance; year: number; urgent: UrgentCounts | null; onUrgent: () => void }) {
    const now = useMinute(), { data, loading } = performance;
    const running = !!data && year === data.currentYear;
    const figure = (metric: 'inquiries' | 'bookings' | 'sales') => yearFigure(data, year, metric);
    const asks = figure('inquiries'), booked = figure('bookings'), sales = figure('sales');
    const count = (value: number | null | undefined) => value == null ? '—' : `${dashboardNumber(value)}건`;
    const before = (value: number | null, unit = '건') => !data ? loading ? '불러오는 중' : '조회 실패' : value === null ? '전년 자료 없음'
        : `${running ? '작년' : '전년'} ${unit === '원' ? dashboardWon(value) : `${dashboardNumber(value)}${unit}`}`;
    return <section className="adm-dash-hero" aria-label="실적 한눈에 보기">
        <Guide urgent={urgent} onUrgent={onUrgent} />
        <div className="adm-dash-hero-body">
            <div className="adm-dash-hello">
                <div><p>{seoulNow.format(now)}</p><h1>{greeting(now)}, 관리자님</h1></div>
                {data && <span className="adm-dash-num">{running ? `${year}년 ${performanceSpan(performanceUntil(data, year))} 실적` : `${year}년 한 해 실적`}</span>}
            </div>
            <div className="adm-dash-tiles" aria-busy={loading && !data}>
                <Tile label="상담 건수" value={count(asks.now)} icon="speech" to="/admin/quote-desk/inbox"><Delta value={asks.change} /><span>{before(asks.before)}</span></Tile>
                <Tile label="투어 확정 건수" value={count(booked.now)} icon="tick" to="/admin/reservations">
                    {!!asks.now && booked.now !== null && <b className="adm-dash-delta adm-dash-num is-up">상담 대비 {Math.round(booked.now / asks.now * 100)}%</b>}<span>{before(booked.before)}</span></Tile>
                <Tile label="확정 대기" value={count(data?.pending)} icon="clockFace" to="/admin/quote-desk/inbox"><span>오늘 기준 · 예약금 확인 전</span></Tile>
                <Tile label="확정 매출" value={dashboardWon(sales.now)} icon="wonCoin" to="/admin/reservations" main><Delta value={sales.change} /><span>{before(sales.before, '원')}</span></Tile>
            </div>
        </div>
    </section>;
}
