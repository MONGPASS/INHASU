import React, { useEffect, useState } from 'react';
import { AdminField, AdminTextInput, AdminTextArea } from '../ui';
import { man } from './quoteCalc';

export const comma = (value: number) => Math.round(value).toLocaleString('ko-KR');
/** 큰 투그릭 금액은 만 단위로 짧게 */
export const tugrik = (value: number) => (value >= 10000 ? `${(value / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만₮` : `${comma(value)}₮`);

interface NumberInputProps { value: number; onCommit: (value: number) => void; label: string; unit?: string; decimal?: boolean; min?: number; max?: number; changed?: boolean; className?: string; /** 값이 0일 때 보여 줄 말 */ placeholder?: string }
/** 숫자 칸 — 쓰는 동안은 그대로 두고 칸을 나가거나 Enter를 누르면 반영한다. 잘못 적으면 원래 값으로 돌아간다. */
export const NumberInput: React.FC<NumberInputProps> = ({ value, onCommit, label, unit, decimal, min = 0, max = Infinity, changed, className, placeholder }) => {
    const shown = !value && placeholder ? '' : decimal ? String(value) : comma(value);
    const [text, setText] = useState(shown);
    useEffect(() => setText(shown), [shown]);
    const commit = () => {
        const next = Number(text.replace(/,/g, ''));
        if (!text.trim() || !Number.isFinite(next) || next < min || next > max) { setText(shown); return; }
        if (next !== value) onCommit(next); else setText(shown);
    };
    return (
        <AdminTextInput
            className={['qc-num', changed ? 'is-changed' : '', className || ''].join(' ')} inputMode={decimal ? 'decimal' : 'numeric'} aria-label={label} value={text} trailing={unit} placeholder={placeholder}
            onChange={(event) => setText(event.target.value.replace(decimal ? /[^\d.]/g : /[^\d,]/g, ''))}
            onFocus={(event) => event.target.select()} onBlur={commit}
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
        />
    );
};

/** 하루에 지나는 곳 — 쉼표로 나눠 적고 칸을 나가면 반영한다 */
export const RouteInput: React.FC<{ label: string; value: string[]; onCommit: (stops: string[]) => void }> = ({ label, value, onCommit }) => {
    const shown = value.join(', ');
    const [text, setText] = useState(shown);
    useEffect(() => setText(shown), [shown]);
    const commit = () => { const stops = text.split(/[,>→|]/).map((stop) => stop.trim()).filter(Boolean); if (stops.join(', ') !== shown) onCommit(stops); else setText(shown); };
    return <AdminTextInput aria-label={label} value={text} placeholder="머무는 날" onChange={(event) => setText(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />;
};

/** 팝업에서 남기는 의견 */
export const FeedbackField: React.FC<{ value: string; onChange: (text: string) => void }> = ({ value, onChange }) => (
    <AdminField label="의견" hint="위에서 고르고 함께 적어도 되고, 의견만 남겨도 돼요.">
        {(id: string, hintId?: string) => <AdminTextArea id={id} aria-describedby={hintId} minRows={2} value={value} placeholder="고칠 점이나 맞는 금액" onChange={(event) => onChange(event.target.value)} />}
    </AdminField>
);

/** 새 금액 한 칸: 위에 새 금액, 아래에 지금 금액과의 차이(만원) */
export const PriceCell: React.FC<{ now: number | null; next: number | null }> = ({ now, next }) => {
    if (next === null) return <span className="qc-price is-empty">{now ? <b>{man(now)}</b> : <b>·</b>}</span>;
    const diff = next - (now ?? 0);
    return (
        <span className={`qc-price${diff ? ' is-changed' : ''}`}>
            <b>{man(next)}</b>
            {diff !== 0 && <small>{now ? `${diff > 0 ? '▲' : '▼'} ${man(Math.abs(diff))}` : '새 금액'}</small>}
        </span>
    );
};
