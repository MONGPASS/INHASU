import { GEAR, GEAR_SOURCES, REGIONS, WEAR_NAME, gearImage, monthGear, outfit, wearImage, type WearKey } from './calendarData';

/** 그달 지역별 평년 날씨 카드(남고비가 달력 기준 지역). */
export function RegionWeather({ month: i }: { month: number }) {
    return <div className="wx-modal">
        {REGIONS.map(r => (
            <div key={r.k} className={r.k === 'g' ? 'wxc here' : 'wxc'}>
                <div className="rn">{r.name}<span>{r.st}</span></div>
                <div className="tt"><span className="lo">{r.t[i][0]}°</span> / <span className="hi">{r.t[i][1]}°</span></div>
                <div className="pp">강수 {r.p[i]}mm{r.k === 'g' ? ' · 달력 기준 지역' : ''}</div>
            </div>
        ))}
    </div>;
}

function WearItem({ k }: { k: WearKey }) {
    return <div className="it"><div className="ic"><img src={wearImage(k)} alt="" width={48} height={48} /></div>{WEAR_NAME[k]}</div>;
}

/** 그달 지역별 옷차림(평년 기온 기준 추천). */
export function RegionWear({ month: i }: { month: number }) {
    return <div className="wx-modal">
        {REGIONS.map(r => {
            const [lo, hi] = r.t[i];
            const o = outfit(lo, hi);
            return <div key={r.k} className={r.k === 'g' ? 'wxc wear here' : 'wxc wear'}>
                <div className="rn">{r.name}<span>{lo}° / {hi}°</span></div>
                <div className="row"><span className="rl">상의</span><div className="items">{o.top.map(k => <WearItem key={k} k={k} />)}</div></div>
                <div className="row"><span className="rl">하의</span><div className="items">{o.bot.map(k => <WearItem key={k} k={k} />)}</div></div>
                <p className="tip">{o.tip}</p>
            </div>;
        })}
    </div>;
}

/** 그달 준비물 10가지와 출처. 앞 두 개는 그달에 더하는 것이다. */
export function MonthGear({ month: i }: { month: number }) {
    const { keys, sources } = monthGear(i);
    return <>
        <div className="gear">
            {keys.map((k, n) => {
                const g = GEAR[k];
                return <div key={k} className={n < 2 ? 'gi season' : 'gi'}>
                    {n < 2 && <span className="tag">이달 추가</span>}
                    <img src={gearImage(k)} alt="" width={56} height={56} />
                    <b>{g.n}<sup>{[...g.s].sort((a, b) => a - b).join(',')}</sup></b>
                    <small>{g.r}</small>
                </div>;
            })}
        </div>
        <p className="src">출처: {sources.map((x, k) => <span key={x}>{k > 0 && ' · '}{x} <a href={GEAR_SOURCES[x - 1][1]} target="_blank" rel="noopener">{GEAR_SOURCES[x - 1][0]}</a></span>)}</p>
    </>;
}

/** 달 창 아래쪽: 지역별 평년 날씨 → 옷차림 → 준비물. */
export function MonthExtrasSections({ month }: { month: number }) {
    return <>
        <div className="cal-head"><h4>지역별 평년 날씨</h4><span className="legend legend-sm">밤 최저 / 낮 최고 · 월 강수량</span></div>
        <RegionWeather month={month} />
        <p className="src">출처: climate-zone.com 1991–2020 평년값(NOAA 관측 자료) · 강수량 일본 기상청(JMA) 평년값</p>
        <div className="cal-head"><h4>지역별 옷차림</h4><span className="legend legend-sm">평년 기온 기준 추천</span></div>
        <RegionWear month={month} />
        <p className="src">기준: 위 평년 기온에 맞춘 몽골리아 은하수 자체 추천이에요.</p>
        <div className="cal-head"><h4>월별 준비물</h4><span className="legend legend-sm">옷 외 필수품 10가지 · 전 지역 공통</span></div>
        <MonthGear month={month} />
    </>;
}
