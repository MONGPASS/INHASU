import { useState } from 'react';
import { REGIONS } from './calendarData';

const W = 900, H = 340, L = 44, RR = 12, T = 16, B = 64, MIN = -35, MAX = 35;
const CW = (W - L - RR) / 12;
const y = (v: number) => T + (MAX - v) / (MAX - MIN) * (H - T - B);
const NUM = 'Pretendard,-apple-system,BlinkMacSystemFont,sans-serif';
const GRID = [-30, -20, -10, 0, 10, 20, 30];

/** 지역별 월별 평년 기온(막대: 최저~최고)과 강수량. 처음에는 달력 기준 지역인 남고비를 보여 준다. */
export function WeatherChart() {
    const [cur, setCur] = useState(1);
    const r = REGIONS[cur];
    return <>
        <div className="wx-tabs" role="tablist">
            {REGIONS.map((reg, k) => (
                <button key={reg.k} type="button" className="wx-tab" role="tab" aria-selected={k === cur ? 'true' : 'false'} onClick={() => setCur(k)}>{reg.name}</button>
            ))}
        </div>
        <div className="wxchart" tabIndex={0} role="region" aria-labelledby="wx-title">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${r.name} 월별 평년 최저·최고 기온과 강수량`}>
                <defs><linearGradient id="mwc27-temp" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#7fb0ff" /><stop offset="1" stopColor="#ffc27a" /></linearGradient></defs>
                {GRID.map(v => <g key={v}>
                    <line x1={L} x2={W - RR} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#adb1ba' : '#eaebee'} strokeWidth="1" />
                    <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#868b94" fontFamily={NUM}>{v}°</text>
                </g>)}
                {r.t.map(([lo, hi], m) => {
                    const x = L + CW * m + CW / 2;
                    return <g key={m}>
                        <rect x={x - 9} y={y(hi)} width="18" height={y(lo) - y(hi)} rx="9" fill="url(#mwc27-temp)" />
                        <text x={x} y={y(hi) - 6} textAnchor="middle" fontSize="12" fill="#d93a2b" fontFamily={NUM}>{hi}</text>
                        <text x={x} y={y(lo) + 15} textAnchor="middle" fontSize="12" fill="#3b7be0" fontFamily={NUM}>{lo}</text>
                        <text x={x} y={H - B + 22} textAnchor="middle" fontSize="13" fill="#4d5159" fontFamily={NUM}>{m + 1}월</text>
                        <text x={x} y={H - B + 42} textAnchor="middle" fontSize="12" fill="#868b94" fontFamily={NUM}>{r.p[m]}mm</text>
                    </g>;
                })}
            </svg>
        </div>
        <p className="wxnote">{`${r.st} 기준. ${r.note}`}</p>
    </>;
}
