import React, { useId } from 'react';
import { chartPaths, type ChartValue } from '../../../utils/dashboardChart';
import { cssVars } from './DashParts';

export interface ChartLine { tone: 'now' | 'before' | 'visits'; values: ChartValue[] }

/** 달·날짜마다 한 칸인 선 그래프. 칸에 마우스를 올리거나 초점·누르기로 고르면 그 값이 말풍선에 뜬다. */
export function LineChart({ lines, labels, step, format, picked, onPick, tip }: {
    /** 뒤에 있는 선부터 */
    lines: ChartLine[]; labels: { text: string; name: string }[]; step: number; format: (value: number) => string;
    picked: number; onPick: (index: number) => void; tip: React.ReactNode;
}) {
    const id = useId().replace(/:/g, ''), top = step * 3;
    const y = (value: number) => 100 - value / top * 100;
    const at = lines.map(line => line.values[picked] ?? null), main = at[at.length - 1] ?? at.find(v => v !== null) ?? 0;
    return <div className="adm-dash-chart" style={cssVars({ '--x': `${(picked + 0.5) / labels.length * 100}%`, '--tip-y': `${Math.min(84, Math.max(16, y(main)))}%` })}>
        <div className="adm-dash-plot">
            {[3, 2, 1, 0].map(i => <span key={i} className="adm-dash-grid" style={cssVars({ '--y': `${(3 - i) / 3 * 100}%` })}><i className="adm-dash-num">{format(step * i)}</i></span>)}
            <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
                <defs>{lines.map(line => <linearGradient key={line.tone} id={`${id}-${line.tone}`} x1="0" y1="0" x2="0" y2="1" className={`is-${line.tone}`}><stop offset="0" /><stop offset="1" /></linearGradient>)}</defs>
                {lines.map(line => { const path = chartPaths(line.values, top); return <g key={line.tone} className={`is-${line.tone}`}><path className="adm-dash-area" d={path.area} fill={`url(#${id}-${line.tone})`} /><path className="adm-dash-stroke" d={path.line} /></g>; })}
            </svg>
            {/* 앞뒤 자료가 없어 선이 되지 않는 값도 점으로 보인다 */}
            {lines.map(line => line.values.map((value, i) => value !== null && (line.values[i - 1] ?? null) === null && (line.values[i + 1] ?? null) === null
                && <span key={`${line.tone}${i}`} className={`adm-dash-dot is-small is-${line.tone}`} style={cssVars({ '--x': `${(i + 0.5) / labels.length * 100}%`, '--y': `${y(value)}%` })} />))}
            <span className="adm-dash-guide" aria-hidden="true" />
            {lines.map((line, i) => at[i] !== null && <span key={line.tone} className={`adm-dash-dot is-${line.tone}`} style={cssVars({ '--y': `${y(at[i]!)}%` })} />)}
            <div className={`adm-dash-tip ${picked > labels.length * 0.55 ? 'is-left' : ''}`}>{tip}</div>
            <div className="adm-dash-cols">
                {labels.map((label, i) => <button key={label.name} type="button" className={`adm-dash-col ${i === picked ? 'is-picked' : ''}`} aria-label={label.name}
                    onMouseEnter={() => onPick(i)} onFocus={() => onPick(i)} onClick={() => onPick(i)}>{label.text}</button>)}
            </div>
        </div>
    </div>;
}
