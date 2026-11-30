import { useState } from 'react';
import { AdminTextInput, IconPlus } from './ui';
import './CourseImportModal.css';

/* 상품 수정 ‘포함/불포함’ — 디자인 ‘관리자 — 상품 수정 · 포함/불포함’(2026-11-30):
   흰 카드(아이콘 · 제목 · 노출 수/전체) → ‘항목 입력 후 Enter’ → 한 줄 목록(끌기 · 노출 체크 · 이름 · 삭제).
   저장 값은 예전 그대로 노출 중인 항목 목록(included / excluded, 순서 = 고객 화면 순서)이다.
   열면 그 상품의 항목이 모두 체크된 채로 나온다(새 상품은 견적서 기본 항목 전체). 체크를 끄면 그 자리에서 꺼진 줄로 남았다가
   저장하면 목록에서 빠진다. 견적서 기본 항목을 다시 넣을 때는 입력칸에 적는다. */

interface Props {
    kind: 'included' | 'excluded';
    selected: string[];
    onChange: (items: string[]) => void;
}

const DragGrip = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>;

export function ProductTermsChecklist({ kind, selected, onChange }: Props) {
    const included = kind === 'included';
    const title = included ? '포함 사항' : '불포함 사항';
    // 이 화면에서 체크를 끈 항목 — 다시 켤 수 있게 꺼진 줄로 남겨 둔다(저장하면 목록에서 빠진다)
    const [offCustom, setOffCustom] = useState<string[]>([]);
    const [input, setInput] = useState('');
    const [dragFrom, setDragFrom] = useState<number | null>(null);
    const [dragOver, setDragOver] = useState<number | null>(null);
    const off = [...new Set(offCustom)].filter((item) => !selected.includes(item));
    const rows = [...selected.map((t) => ({ t, on: true })), ...off.map((t) => ({ t, on: false }))];

    const add = () => {
        const label = input.trim();
        if (!label) return;
        if (!selected.includes(label)) onChange([...selected, label]);
        setOffCustom((items) => items.filter((x) => x !== label));
        setInput('');
    };
    const toggle = (t: string, on: boolean) => {
        if (on) { onChange(selected.filter((x) => x !== t)); setOffCustom((items) => [...items, t]); }
        else { onChange([...selected, t]); setOffCustom((items) => items.filter((x) => x !== t)); }
    };
    const remove = (t: string) => {
        onChange(selected.filter((x) => x !== t));
        setOffCustom((items) => items.filter((x) => x !== t));
    };
    const reorder = (from: number, to: number) => {
        if (from === to || from >= selected.length || to >= selected.length) return;
        const next = [...selected];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        onChange(next);
    };

    return <section className="pterm" aria-label={title}>
        <div className="pterm-head">
            <h2><span className="pterm-ico" aria-hidden="true">{included
                ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>}</span>{title}</h2>
            <span className="pterm-count"><b>{selected.length}</b> / {rows.length}</span>
        </div>
        <p className="pterm-desc">{included ? '상품 가격에 포함되는 항목이에요.' : '고객이 따로 준비하거나 현지에서 내는 항목이에요.'}</p>
        <AdminTextInput className="pterm-input" leading={<IconPlus />} aria-label={`${title} 항목 추가`} placeholder="항목 입력 후 Enter"
            value={input} onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    if (!event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) add();
                }
            }} />
        <ul className="pterm-list">
            {rows.map((row, i) => (
                <li key={row.t} className={`${row.on ? '' : 'is-off'}${dragFrom === i ? ' is-dragging' : ''}${dragOver === i && dragFrom !== null && dragFrom !== i ? ' is-drop' : ''}`}
                    draggable={row.on}
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); setDragFrom(i); }}
                    onDragOver={(e) => { if (dragFrom === null || !row.on) return; e.preventDefault(); if (dragOver !== i) setDragOver(i); }}
                    onDrop={(e) => { e.preventDefault(); if (dragFrom !== null) reorder(dragFrom, i); setDragFrom(null); setDragOver(null); }}
                    onDragEnd={() => { setDragFrom(null); setDragOver(null); }}>
                    <span className="pterm-grip"><DragGrip /></span>
                    <button type="button" className="adm-pterm-check" aria-pressed={row.on} aria-label={`${row.t} 고객 화면에 보이기`} onClick={() => toggle(row.t, row.on)}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </button>
                    <span className="pterm-text">{row.t}</span>
                    {(
                        <button type="button" className="adm-pterm-del" aria-label={`${row.t} 삭제`} onClick={() => remove(row.t)}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                        </button>
                    )}
                </li>
            ))}
        </ul>
        <p className="pterm-note">체크를 끄면 고객 화면에서 숨겨져요 · 끌어서 순서 변경</p>
    </section>;
}
