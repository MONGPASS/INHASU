import { Link } from 'react-router-dom';
import type { DashboardDeparture } from '../../../utils/adminDashboard';
import { CardHead, CardState, Meter } from './DashParts';

/** 다가오는 투어: 가까운 출발 셋. 올리거나 초점을 주면 남은 준비가 뜬다. */
export function UpcomingTrips({ trips, complete, loading, error }: { trips: DashboardDeparture[]; complete: boolean; loading: boolean; error: string }) {
    return <section className="adm-dash-card is-narrow" aria-labelledby="dashboard-trips-title">
        <CardHead id="dashboard-trips-title" icon="calendarGrid" tone="mint" title="다가오는 투어" note="출발이 가까운 순서예요" link={{ to: '/admin/calendar', label: '캘린더' }} />
        {trips.length ? <ul className="adm-dash-trips">
            {trips.map(trip => <li key={trip.key}>
                <Link to={trip.href} className={`adm-dash-trip ${trip.dday === 0 ? 'is-today' : ''}`}>
                    <span className="adm-dash-trip-date">
                        <b className="adm-dash-num">{trip.start.slice(5).replace('-', '.')}</b><span className="adm-dash-num">{trip.start.slice(0, 4)}</span>
                        <em className="adm-dash-num">{trip.dday === 0 ? '오늘 출발' : `D-${trip.dday}`}</em>
                    </span>
                    <span className="adm-dash-trip-card">
                        <b>{trip.name}</b><span className="adm-dash-sub">{trip.product} · {trip.done}</span>
                        <span className="adm-dash-trip-next"><span>다음 단계</span> <b>{trip.nextStep}</b></span>
                        <span className="adm-dash-trip-meter" role="img" aria-label={`준비 ${trip.percent}%`}><span>준비</span><Meter percent={trip.percent} /><b className="adm-dash-num">{trip.percent}%</b></span>
                        <span className="adm-dash-trip-tip"><span>부족한 준비 <b className="adm-dash-num">{100 - trip.percent}%</b></span>{trip.left.map(step => <b key={step}>{step}</b>)}</span>
                    </span>
                </Link>
            </li>)}
        </ul> : <CardState loading={loading}>{loading ? '자료를 불러오고 있습니다.' : complete ? '다가오는 출발이 없어요' : error || '일부 자료를 불러오지 못했습니다. 새로고침해 주세요.'}</CardState>}
    </section>;
}
