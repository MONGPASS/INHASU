import { AdminButton, AdminTabs } from '../ui';
import { dashboardNumber, dashboardWon, TODO_GROUPS, type TodoRow, type TodoTab } from '../../../utils/adminDashboard';
import { CardHead, CardState, DayChip, Meter } from './DashParts';

const TABS: Record<TodoTab, { label: string; note: string; empty: string; link?: { to: string; label: string } }> = {
    urgent: { label: '급한 일', note: '위에서부터 차례로 처리하면 돼요', empty: '지금 급한 일이 없어요' },
    trips: { label: '출발 준비', note: '막대는 준비가 끝난 정도예요', empty: '다가오는 출발이 없어요', link: { to: '/admin/calendar', label: '출발 준비 전체 보기' } },
    bookings: { label: '최근 예약', note: '최근에 들어온 예약 5건', empty: '접수된 예약이 없어요', link: { to: '/admin/reservations', label: '예약 전체 보기' } },
    inquiries: { label: '견적 문의', note: '아직 답하지 않은 문의', empty: '답을 기다리는 문의가 없어요', link: { to: '/admin/quote-desk/inbox', label: '문의 전체 보기' } },
    contracts: { label: '계약 동의', note: '동의를 확인해야 하는 계약', empty: '확인할 계약 동의가 없어요', link: { to: '/admin/reservations', label: '예약 전체 보기' } },
};

export interface TodoCardProps {
    lists: Record<TodoTab, TodoRow[]>; tab: TodoTab; onTab: (tab: TodoTab) => void;
    /** 자료를 모두 읽었는지. 아니면 숫자 뒤에 +를 붙이고 알린다. */
    complete: boolean; loading: boolean; error: string;
}
export function TodoCard({ lists, tab, onTab, complete, loading, error }: TodoCardProps) {
    const rows = lists[tab], { note, empty, link } = TABS[tab];
    const count = (key: TodoTab) => loading || (!complete && !lists[key].length) ? '—' : `${lists[key].length}${complete ? '' : '+'}`;
    return <section className="adm-dash-card is-wide is-todo" id="dashboard-todo" tabIndex={-1} aria-labelledby="dashboard-todo-title">
        <CardHead id="dashboard-todo-title" icon="flame" tone="orange" title="할 일" note={note} link={link} />
        <AdminTabs label="할 일 종류" className="adm-dash-tabs" value={tab} onChange={onTab}
            items={(Object.keys(TABS) as TodoTab[]).map(key => ({ value: key, label: TABS[key].label, count: count(key) }))} />
        {!loading && !complete && <p className="adm-dash-warn">불러온 자료만 표시합니다. 빠진 예약이나 문의가 있을 수 있어요.</p>}
        {rows.length ? <ul className="adm-dash-rows">
            {rows.map((row, i) => {
                const first = row.group && rows[i - 1]?.group !== row.group ? TODO_GROUPS[row.group] : null;
                return <li key={`${row.group || ''}${row.key}`}>
                    {first && <p className="adm-dash-group"><i className={`is-${first.tone}`} aria-hidden="true" /><span>{first.title} {rows.filter(r => r.group === row.group).length}건</span></p>}
                    <div className="adm-dash-row">
                        <DayChip {...row} />
                        <span className="adm-dash-row-text">
                            <b>{row.name}{tab === 'bookings' && row.tag && <span className={`adm-dash-tag is-${row.tone}`}>{row.tag}</span>}</b>
                            <span>{row.note}</span>
                        </span>
                        {row.percent !== undefined && <span className="adm-dash-row-meter" role="img" aria-label={`준비 ${row.percent}%`}><Meter percent={row.percent} /><b className="adm-dash-num">{row.percent}%</b></span>}
                        {row.amount !== undefined && <b className="adm-dash-num adm-dash-row-amount" aria-label={`팀 금액 ${dashboardNumber(row.amount)}${row.amount != null ? '원' : ''}`}>{dashboardWon(row.amount)}</b>}
                        <AdminButton to={row.href} variant={tab === 'urgent' && i === 0 ? 'primary' : 'weak'} aria-label={`${row.name} ${row.action}`}>{row.action}</AdminButton>
                    </div>
                </li>;
            })}
        </ul> : <CardState loading={loading}>{loading ? '자료를 불러오고 있습니다.' : complete ? empty : error || '일부 자료를 불러오지 못했습니다. 새로고침해 주세요.'}</CardState>}
    </section>;
}
