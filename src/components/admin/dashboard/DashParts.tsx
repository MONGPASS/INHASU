import React from 'react';
import { Link } from 'react-router-dom';
import { LineIcon, type LineIconName } from '../ui';
import type { DashboardTone } from '../../../utils/adminDashboard';

/** 자료에서 계산한 자리·길이는 CSS 변수로만 넘긴다(모양은 dashboard.css). */
export const cssVars = (values: Record<`--${string}`, string | number>) => values as React.CSSProperties;

/** 전년·전날보다 늘고 준 정도. 견줄 자료가 없으면 그리지 않는다. */
export function Delta({ value, unit = '%', plain }: { value: number | null; unit?: string; plain?: boolean }) {
    if (value === null) return null;
    return <b className={`adm-dash-delta adm-dash-num ${plain ? 'is-plain' : ''} ${value > 0 ? 'is-up' : value < 0 ? 'is-down' : ''}`}>
        {value > 0 ? '▲ ' : value < 0 ? '▼ ' : ''}{Math.abs(value).toLocaleString('ko-KR')}{unit}</b>;
}

export function CardHead({ id, icon, tone, title, note, link, children }: { id: string; icon: LineIconName; tone: 'mint' | 'orange' | 'yellow'; title: string; note?: React.ReactNode; link?: { to: string; label: string }; children?: React.ReactNode }) {
    return <div className="adm-dash-head">
        <div className="adm-dash-head-title">
            <span className={`adm-dash-head-icon is-${tone}`}><LineIcon name={icon} /></span>
            <div><h2 id={id}>{title}</h2>{note && <p>{note}</p>}</div>
        </div>
        {link && <Link className="adm-dash-link" to={link.to}>{link.label}</Link>}
        {children}
    </div>;
}

export const DayChip = ({ tone, top, bottom }: { tone: DashboardTone; top: string; bottom: string }) =>
    <span className={`adm-dash-chip is-${tone}`}><b className="adm-dash-num">{top}</b><span>{bottom}</span></span>;

export const Meter = ({ percent }: { percent: number }) => <span className="adm-dash-meter" aria-hidden="true"><i style={cssVars({ '--part': `${percent}%` })} /></span>;

/** 카드 안의 세 숫자 줄 */
export const Facts = ({ items }: { items: [value: string, label: string][] }) =>
    <dl className="adm-dash-facts">{items.map(([value, label]) => <div key={label}><dt>{label}</dt><dd className="adm-dash-num">{value}</dd></div>)}</dl>;

export const CardState = ({ loading, children }: { loading?: boolean; children: React.ReactNode }) =>
    <div className="adm-dash-state" role={loading ? 'status' : undefined}>{children}</div>;
