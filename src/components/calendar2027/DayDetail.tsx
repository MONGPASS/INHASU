import type { CSSProperties } from 'react';
import { MoonIcon } from './MoonIcon';
import { hm, phaseName, recommended, toMin, type Night } from './calendarData';

const BASE = 16 * 60, SPAN = 16 * 60; // 16:00 → 다음 날 08:00
const pos = (t: string) => Math.max(0, Math.min(100, (toMin(t, BASE) - BASE) / SPAN * 100));

/** 고른 날 밤의 하늘 밝기 띠, 일몰~일출 시각, 달·어둠·은하수 중심부. */
export function DayDetail({ night: n }: { night: Night }) {
    const segs: CSSProperties[] = [
        { left: 0, width: `${pos(n.set)}%`, background: '#3b6a6a' },
        { left: `${pos(n.set)}%`, width: `${pos(n.dusk) - pos(n.set)}%`, background: 'linear-gradient(90deg,#2b5457,#0b1d22)' },
        { left: `${pos(n.dusk)}%`, width: `${pos(n.dawn) - pos(n.dusk)}%`, background: '#061318' },
        { left: `${pos(n.dawn)}%`, width: `${pos(n.rise) - pos(n.dawn)}%`, background: 'linear-gradient(90deg,#0b1d22,#2b5457)' },
        { left: `${pos(n.rise)}%`, right: 0, background: '#3b6a6a' },
    ];
    if (n.cs && n.ce) segs.push({ left: `${pos(n.cs)}%`, width: `${Math.max(0.8, pos(n.ce) - pos(n.cs))}%`, top: 8, bottom: 8, borderRadius: 6, background: 'var(--mint)' });
    const [mo, da] = n.md.split('-').map(Number);
    const next = new Date(2027, mo - 1, da + 1);
    return (
        <div className="detail">
            <h5>{mo}월 {da}일 밤 → {next.getMonth() + 1}월 {next.getDate()}일 새벽 {recommended(n) && <span className="date-rec">★ 관측 추천일</span>}</h5>
            <div className="timeline" role="img" aria-label="일몰부터 일출까지 하늘 밝기와 은하수 중심부 시간">
                {segs.map((s, k) => <span key={k} style={s} />)}
            </div>
            <div className="tl-ticks"><span>16:00</span><span>20:00</span><span>00:00</span><span>04:00</span><span>08:00</span></div>
            <div className="night-steps">
                <div className="st"><span>일몰</span><b>{n.set}</b></div>
                <div className="st deep"><span>밤이 깊어지는 시간</span><b>{n.dusk}</b></div>
                <div className="st deep"><span>새벽 밝아짐</span><b>{n.dawn}</b></div>
                <div className="st"><span>일출</span><b>{n.rise}</b></div>
            </div>
            <div className="facts">
                <div className="fact"><span>달 상태</span><div className="fv"><MoonIcon k={n.illum} age={n.age} size={26} /><div><b>{phaseName(n.age, n.illum)}</b><small>밝기 {n.illum}%</small></div></div></div>
                <div className="fact"><span>달 없는 완전한 어둠</span><div className="fv"><div><b>{n.dark ? hm(n.dark) : '없음'}</b><small>달이 지고 하늘이 가장 어두운 시간</small></div></div></div>
                <div className={n.cs ? 'fact core' : 'fact'}><span>은하수 중심부</span><div className="fv"><div><b>{n.cs ? `${n.cs} – ${n.ce}` : '보이지 않음'}</b><small>{n.cs ? `${hm(n.core)} 동안 관측 가능` : '이날 계산 기준으로 관측 시간 없음'}</small></div></div></div>
            </div>
        </div>
    );
}
