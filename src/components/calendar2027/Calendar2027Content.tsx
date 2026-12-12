import { useRef, useState } from 'react';
import { KAKAO_CHANNEL_CHAT_URL } from '../../constants/company';
import { MonthSheet } from './MonthSheet';
import { WeatherChart } from './WeatherChart';
import { MN, TEMP, fmtMD, monthInfo } from './calendarData';
import './Calendar2027.css';

const MONTHS = Array.from({ length: 12 }, (_, i) => i);

/** 2027 은하수 달력 본문(/calendar-2027). 사이트 머리·바닥은 페이지가 그린다. */
export function Calendar2027Content() {
    const [month, setMonth] = useState<number | null>(null);
    const opener = useRef<HTMLButtonElement | null>(null);
    const close = () => {
        setMonth(null);
        opener.current?.focus();
    };
    return (
        <div className="mwc27" data-calendar-2027="">
            <header className="hero">
                <div className="wrap">
                    <div className="brand">MILKYWAY MONGOLIA</div>
                    <h1 className="hero-title"><span className="eyebrow">Milky Way Calendar 2027</span>2027년 몽골리아<br /><em>은하수 달력</em></h1>
                    <p className="lede">달이 없는 밤, 하늘이 완전히 어두워지는 시간과, 그날 밤의 기온까지.<br />계절마다 다른 은하수와 별을 만나보세요. 몽골리아 은하수 투어는 연중 예약할 수 있어요.</p>
                    <div className="basis">
                        <span>관측 기준 <b>남고비 달란자드가드 43.6°N</b></span>
                        <span>시간 <b>몽골 표준시 UTC+8</b></span>
                    </div>
                </div>
            </header>

            <div className="wrap calendar-main">
                <div className="head-row">
                    <div><div className="eyebrow">Month by month</div><h2>월별 은하수 관측 조건</h2><p className="month-guide">월별 카드를 눌러 은하수 관측일과 해당 월의 날씨·준비물을 확인해 보세요.</p></div>
                </div>
                <div className="grid">
                    {MONTHS.map(i => {
                        const m = monthInfo(i);
                        return <button key={i} type="button" className="month" aria-label={`${MN[i]} 자세히 보기`} onClick={e => { opener.current = e.currentTarget; setMonth(i); }}>
                            <div className="m-top"><span className="m-name">{MN[i]}</span></div>
                            <dl className="kv">
                                <dt>그믐</dt><dd>{m.nm.map(x => fmtMD(x.d.slice(5))).join(' · ')}</dd>
                                <dt>밤이 깊어짐</dt><dd>{m.nmNight.dusk}</dd>
                                <dt>밤 최저</dt><dd>{TEMP[i][0]}°C</dd>
                            </dl>
                            <div className="m-foot">날짜별 관측일 보기 <span aria-hidden="true">›</span></div>
                        </button>;
                    })}
                </div>

                <section className="wx" aria-labelledby="wx-title">
                    <div className="eyebrow">Weather by region</div>
                    <h2 id="wx-title">지역별 월별 날씨</h2>
                    <p>같은 달이라도 지역마다 기온이 크게 달라요. 막대는 하루 중 최저부터 최고 기온까지, 아래 숫자는 월 강수량이에요.</p>
                    <WeatherChart />
                </section>

                <section className="best" aria-labelledby="best-title">
                    <div className="best-card">
                        <span className="best-tag">1월부터 12월까지</span>
                        <h2 id="best-title">계절마다 다른 몽골의 은하수</h2>
                        <p>도시 불빛이 없는 맑은 밤에는 계절마다 다른 은하수 띠를 볼 수 있어요. 밝은 중심부가 보이는 시간은 날짜와 장소에 따라 달라요. 여행할 달의 달력에서 별표가 붙은 날을 확인해 보세요.</p>
                    </div>
                </section>

                <section className="cta">
                    <div><h3>은하수 일정에 맞춘 프라이빗 투어</h3><p>100% 단독 차량, 한국어 전용 가이드. 견적은 24시간 안에 보내드려요.</p></div>
                    <a className="btn" href={KAKAO_CHANNEL_CHAT_URL} target="_blank" rel="noopener">맞춤 견적 받기</a>
                </section>
            </div>

            <footer className="wrap">
                <h4>자료 출처와 계산 기준</h4>
                <ul>
                    <li>그믐(신월) 날짜: 미국 해군천문대(USNO) Astronomical Applications, <a href="https://aa.usno.navy.mil/calculated/moon/phases?year=2027" target="_blank" rel="noopener">Dates of Primary Phases of the Moon 2027</a>. 세계시(UT)를 몽골 표준시(UTC+8)로 환산.</li>
                    <li>일몰·밤이 깊어지는 시간(천문박명 종료, 태양 고도 −18°)·달 밝기·은하수 중심부 시간: 달란자드가드(43.57°N, 104.42°E, 해발 1,460m) 기준 PyEphem 천문 계산. 중심부는 달이 진 완전한 어둠 속에서 은하 중심 고도 10° 이상인 시간.</li>
                    <li>기온: 1991–2020 평년값(NOAA 전 세계 관측망 일별 자료 기반), climate-zone.com의 <a href="https://www.climate-zone.com/climate/mn/ulan-bator" target="_blank" rel="noopener">울란바토르</a>·<a href="https://www.climate-zone.com/climate/mn/dalandzadgad" target="_blank" rel="noopener">달란자드가드</a>·<a href="https://www.climate-zone.com/climate/mn/moron" target="_blank" rel="noopener">므릉</a>. 화씨를 섭씨로 환산. 실제 날씨는 해마다 달라요.</li>
                    <li>강수량·하트갈 평균기온: 일본 기상청(JMA) 평년값, <a href="https://www.data.jma.go.jp/cpd/monitor/nrmlist/NrmMonth.php?stn=44292" target="_blank" rel="noopener">울란바토르</a>·<a href="https://www.data.jma.go.jp/cpd/monitor/nrmlist/NrmMonth.php?stn=44373" target="_blank" rel="noopener">달란자드가드</a>·<a href="https://www.data.jma.go.jp/cpd/monitor/nrmlist/NrmMonth.php?stn=44231" target="_blank" rel="noopener">므릉</a>·<a href="https://www.data.jma.go.jp/cpd/monitor/nrmlist/NrmMonth.php?stn=44207" target="_blank" rel="noopener">하트갈</a>.</li>
                    <li>준비물: 미 국무부·영국 외무부·호주 Smartraveller·캐나다 정부 여행정보, WHO, CDC Yellow Book, 세계은행, 브리태니커, Lonely Planet, Eternal Landscapes·Tour2Mongolia·Wendy Wu Tours 준비물 목록. 항목별 출처는 각 달 팝업에 표시했어요.</li>
                    <li>옷차림: 평년 기온에 맞춘 몽골리아 은하수 자체 추천이에요.</li>
                </ul>
            </footer>

            {month !== null && <MonthSheet month={month} onMonth={setMonth} onClose={close} />}
        </div>
    );
}
