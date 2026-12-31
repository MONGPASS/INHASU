import { useState } from 'react';
import { AdminButton, AdminMenu, AdminSegmented, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr, LineIcon } from '../ui';
import type { AdminTrafficSite } from '../../../types/adminTraffic';
import { trafficRows } from '../../../utils/adminTraffic';
import { chartStep, ringSlices } from '../../../utils/dashboardChart';
import { dashboardNumber } from '../../../utils/adminDashboard';
import { performanceChange } from '../../../utils/adminPerformance';
import { CardHead, CardState, Delta, Facts } from './DashParts';
import { LineChart } from './LineChart';
import { TRAFFIC_PERIODS, trafficPeriodLabel, trafficReady, type AdminTraffic, type AdminTrafficLoad } from './useAdminTraffic';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const weekday = (date: string) => WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
const day = (date: string) => date.slice(5).replace('-', '.');
const clock = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** 많이 온 곳 넷, 나머지는 ‘그 밖’으로 묶는다 */
function sourceText(site: AdminTrafficSite): string {
    const rest = site.sources.slice(4).reduce((sum, source) => sum + source.visitors, 0);
    return [...site.sources.slice(0, 4).map(source => `${source.name} ${dashboardNumber(source.visitors)}`), ...(rest ? [`그 밖 ${dashboardNumber(rest)}`] : [])].join(', ') || '방문자 없음';
}

function LoadState({ load, retry }: { load: AdminTrafficLoad; retry: () => void }) {
    if (load.status === 'loading') return <CardState loading>유입 통계를 불러오고 있습니다.</CardState>;
    if (load.status === 'error') return <CardState><p role="alert">{load.message}</p><AdminButton variant="weak" size="sm" onClick={retry}>다시 시도</AdminButton></CardState>;
    return <CardState><b>방문 통계 연결 설정이 필요합니다.</b><p>Cloudflare에 GA4_PROPERTY_ID와 GA4_SERVICE_ACCOUNT_JSON(비밀)을 등록하면 여기에 방문 숫자가 나와요.</p></CardState>;
}

/** 홈페이지별 방문: 새 홈페이지의 날짜별 방문 그래프와, 새·구 홈페이지를 나란히 적은 표 */
export function SiteVisits({ load, retry }: Pick<AdminTraffic, 'load' | 'retry'>) {
    const [span, setSpan] = useState<'7' | '14'>('7');
    const [hover, setHover] = useState<string | null>(null);
    const data = trafficReady(load), all = data?.sites, days = all?.slice(-Number(span)) ?? [];
    const visits = days.map(d => d.newSite.visitors), max = Math.max(0, ...visits), top = days[visits.indexOf(max)];
    const at = days.findIndex(d => d.date === hover), picked = at >= 0 ? at : Math.max(0, visits.indexOf(max));
    const week = all?.slice(-7) ?? [], weekMax = Math.max(0, ...week.map(d => d.newSite.visitors)), yesterday = all?.[all.length - 2];
    const measured = !!all?.some(d => d.oldSite);
    return <section className="adm-dash-card is-wide" aria-labelledby="dashboard-sites-title" aria-busy={load.status === 'loading'}>
        <CardHead id="dashboard-sites-title" icon="worldGlobe" tone="yellow" title="홈페이지별 방문"
            note={data && all && <>{weekMax ? `최근 7일 중 ${week.filter(d => d.newSite.visitors === weekMax).map(d => `${weekday(d.date)}요일`).join('·')}이 가장 많아요` : '최근 7일 방문자가 없어요'} · {clock.format(new Date(data.generatedAt))} 기준, 매시간 새로 고침</>}>
            <AdminSegmented label="날짜 수" size="md" className="adm-dash-seg" value={span} onChange={setSpan} items={[{ value: '7', label: '7일' }, { value: '14', label: '14일' }]} />
        </CardHead>
        {!data ? <LoadState load={load} retry={retry} /> : !days.length ? <CardState><p>날짜별 방문을 읽지 못했습니다.</p><AdminButton variant="weak" size="sm" onClick={retry}>다시 시도</AdminButton></CardState> : <>
            <LineChart lines={[{ tone: 'visits', values: visits }]} step={chartStep(max)} format={dashboardNumber} picked={picked} onPick={i => setHover(days[i].date)}
                labels={days.map(d => ({ text: span === '14' ? day(d.date).slice(3) : weekday(d.date), name: `${day(d.date)} ${weekday(d.date)}요일 ${dashboardNumber(d.newSite.visitors)}명` }))}
                tip={<><span className="adm-dash-num">{day(days[picked].date)} ({weekday(days[picked].date)})</span><b className="adm-dash-num">{dashboardNumber(visits[picked])}명</b></>} />
            <Facts items={[[`${(Math.round(visits.reduce((a, b) => a + b, 0) / days.length * 10) / 10).toLocaleString('ko-KR')}명`, '하루 평균'],
                [yesterday ? `${dashboardNumber(yesterday.newSite.visitors)}명` : '—', '어제'], [max && top ? `${day(top.date)} ${dashboardNumber(max)}명` : '—', '가장 많은 날']]} />
            <AdminTable label="새 홈페이지와 구 홈페이지의 날짜별 방문" cardOff className="adm-dash-table is-visits">
                <AdminThead><AdminTr><AdminTh>날짜</AdminTh><AdminTh align="right">새 홈페이지</AdminTh><AdminTh>어디에서 왔나</AdminTh><AdminTh align="right">구 홈페이지</AdminTh></AdminTr></AdminThead>
                <AdminTbody>{[...days].reverse().map((d, i) => <AdminTr key={d.date} className={d.date === days[picked].date ? 'is-hover' : undefined} onMouseEnter={() => setHover(d.date)}>
                    <AdminTd nowrap><span className="adm-dash-num">{day(d.date)}</span> ({weekday(d.date)}){i === 0 && ' 오늘'}</AdminTd>
                    <AdminTd align="right" nowrap><b className="adm-dash-num">{dashboardNumber(d.newSite.visitors)}명</b></AdminTd>
                    <AdminTd>{sourceText(d.newSite)}</AdminTd>
                    <AdminTd align="right">{d.oldSite ? <><b className="adm-dash-num">{dashboardNumber(d.oldSite.visitors)}명</b><small>{sourceText(d.oldSite)}</small></> : <small>측정 전</small>}</AdminTd>
                </AdminTr>)}</AdminTbody>
            </AdminTable>
            {!measured && <p className="adm-dash-sub is-foot">구 홈페이지는 방문 측정을 연결한 날부터 나와요</p>}
        </>}
    </section>;
}

/** 유입 경로: 고른 기간의 방문자를 온 곳별로 나눈 고리와 목록(어제와 그 전날 비교 포함) */
export function TrafficRing({ load, retry, period, setPeriod }: AdminTraffic) {
    const data = trafficReady(load), rows = data ? trafficRows(data).filter(row => row.visitors) : [], shown = rows.slice(0, 7), rest = rows.slice(7);
    const slices = ringSlices(shown.map(row => row.share)), daily = data?.daily;
    return <section className="adm-dash-card is-narrow" id="dashboard-traffic" aria-labelledby="dashboard-traffic-title" aria-busy={load.status === 'loading'}>
        <CardHead id="dashboard-traffic-title" icon="pie" tone="mint" title="유입 경로">
            <AdminMenu label="유입 경로 기간" trigger={<AdminButton variant="weak" trailing={<LineIcon name="down" />}>{trafficPeriodLabel(period)}</AdminButton>}
                items={TRAFFIC_PERIODS.map(option => ({ key: option.key, description: option.note, onSelect: () => setPeriod(option.key),
                    label: <span className={`adm-dash-option ${period === option.key ? 'is-on' : ''}`}>{option.label}{period === option.key && <LineIcon name="tick" aria-hidden={undefined} aria-label="선택됨" role="img" />}</span> }))} />
        </CardHead>
        {!data ? <LoadState load={load} retry={retry} /> : <>
            <div className="adm-dash-ring is-traffic">
                <svg viewBox="0 0 160 160" role="img" aria-label={shown.map(row => `${row.name} ${Math.round(row.share)}%`).join(', ') || '방문자 없음'}>
                    {shown.length ? slices.map((path, i) => <path key={shown[i].name} className={`is-tone${i}`} d={path} />) : <circle cx="80" cy="80" r="66" />}</svg>
                <p><b className="adm-dash-num">{dashboardNumber(data.current.visitors)}명</b><span>방문자 · 문의 {dashboardNumber(data.current.leads)}건</span><Delta value={performanceChange(data.current.visitors, data.previous.visitors)} /></p>
            </div>
            {shown.length ? <>
                <p className="adm-dash-sources-head" aria-hidden="true"><span>방문자</span><span>비율</span>{daily && <span>어제</span>}</p>
                <ul className="adm-dash-sources">{shown.map((row, i) => { const [now, before] = daily?.channels[row.name] ?? [0, 0]; return <li key={row.name}>
                    <i className={`is-tone${i}`} aria-hidden="true" /><span>{row.name}</span><b className="adm-dash-num">{dashboardNumber(row.visitors)}명</b><span className="adm-dash-num">{Math.round(row.share)}%</span>
                    {daily && <span className="adm-dash-num">{dashboardNumber(now)}명 {now !== before && <Delta plain value={now - before} unit="" />}</span>}
                </li>; })}</ul>
                {!!rest.length && <p className="adm-dash-sub">그 밖 {rest.length}곳 {dashboardNumber(rest.reduce((sum, row) => sum + row.visitors, 0))}명</p>}
            </> : <CardState>{trafficPeriodLabel(period)}에 수집된 방문이 없습니다.</CardState>}
            {daily && <p className="adm-dash-sub is-foot is-last">어제 <b className="adm-dash-num">{dashboardNumber(daily.visitors[0])}명</b> · 그제 <span className="adm-dash-num">{dashboardNumber(daily.visitors[1])}명</span> · 전날보다 {daily.visitors[0] === daily.visitors[1] ? '같아요' : <Delta plain value={daily.visitors[0] - daily.visitors[1]} unit="명" />}</p>}
        </>}
    </section>;
}
