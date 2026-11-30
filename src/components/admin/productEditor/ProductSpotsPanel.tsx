import React, { useEffect, useMemo, useState } from 'react';
import type { RepresentativeSpotSnapshot } from '../../../types/product';
import { loadQuoteSpots, loadQuoteSpotCategories } from '../quoteLibrary';
import { toggleRepresentativeSpot } from '../QuoteSpotSelector';
import { AdminLoading, AdminMessage, AdminSearch, AdminTextButton } from '../ui';
import './ProductEditorAside.css';

/* 상품 수정 ‘대표 명소’ — 디자인 ‘관리자 — 상품 수정 · 대표 명소’(2026-11-30) 그대로:
   왼쪽 흰 카드(지역 칩 · 명소 검색 · 지역별 3열 카드, 고르면 검정 테두리 + 순서 번호) +
   오른쪽 ‘선택한 명소’ 목록(번호 · 이름 · 지역, 끌어서 순서 변경, 선택 해제, 모두 해제).
   자료는 견적서와 같은 명소 목록(/api/data/spots · spot_cats)이고, 고를 때 사진·설명을 스냅샷으로 남긴다(toggleRepresentativeSpot). */

interface SpotValue { region?: string; short?: string; desc?: string; nameMn?: string; img?: string; subImgs?: string[] }
interface Library { spots: Record<string, SpotValue>; categories: string[] }

const regionOf = (v?: SpotValue) => (typeof v?.region === 'string' ? v.region.trim() : '');

interface Props {
    value: RepresentativeSpotSnapshot[];
    onChange: (value: RepresentativeSpotSnapshot[]) => void;
    disabled?: boolean;
}

export const ProductSpotsPanel: React.FC<Props> = ({ value, onChange, disabled }) => {
    const [library, setLibrary] = useState<Library | null>(null);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        setError('');
        Promise.all([loadQuoteSpots(controller.signal), loadQuoteSpotCategories(controller.signal)]).then(([spots, categories]) => {
            if (!controller.signal.aborted) setLibrary({ spots: spots as Record<string, SpotValue>, categories: categories as string[] });
        }).catch((reason) => { if (!controller.signal.aborted) setError(reason?.message || '명소 자료를 불러오지 못했어요.'); });
        return () => controller.abort();
    }, [attempt]);

    // 지역 순서: 저장된 지역 목록 → 자료에만 있는 지역 → 미분류. 목록에서 없어진 선택은 ‘저장된 명소’로 따로 보여 해제할 수 있게 한다
    const groups = useMemo(() => {
        if (!library) return [];
        const entries = Object.entries(library.spots || {});
        const order = [...new Set((library.categories || []).map((c) => String(c).trim()).filter(Boolean))];
        entries.forEach(([, v]) => { const r = regionOf(v); if (r && !order.includes(r)) order.push(r); });
        const list = [...order.map((name) => ({ name, items: entries.filter(([, v]) => regionOf(v) === name) })),
            { name: '미분류', items: entries.filter(([, v]) => !regionOf(v)) }].filter((g) => g.items.length);
        const known = new Set(entries.map(([n]) => n));
        const missing = value.filter((s) => !known.has(s.name));
        if (missing.length) list.push({ name: '저장된 명소', items: missing.map((s) => [s.name, { short: '목록에 없는 명소 · 눌러서 선택 해제' } as SpotValue]) });
        return list;
    }, [library, value]);

    const selectedNames = value.map((s) => s.name);
    const toggle = (name: string, spot?: SpotValue) => {
        if (disabled) return;
        onChange(toggleRepresentativeSpot(value, name, spot ?? null));
    };
    const total = groups.reduce((n, g) => n + (g.name === '저장된 명소' ? 0 : g.items.length), 0);
    const q = query.trim();
    const shownGroups = groups
        .filter((g) => tab === 'all' || g.name === tab)
        .map((g) => ({ ...g, items: g.items.filter(([n, v]) => !q || n.includes(q) || (v.short || '').includes(q)) }))
        .filter((g) => g.items.length);

    return (
        <div className="pspot">
            <section className="pspot-card" aria-label="대표 명소">
                <h2>대표 명소</h2>
                <p className="pspot-desc">견적서와 같은 목록이에요. 누르는 순서대로 번호가 붙고, 그 순서·사진·설명이 예약 일정표에 이어져요.</p>
                {error ? <AdminMessage tone="negative" actions={<AdminTextButton size="sm" onClick={() => setAttempt((n) => n + 1)}>다시 시도</AdminTextButton>}>{error}</AdminMessage>
                    : !library ? <AdminLoading inline label="등록된 명소를 불러오고 있어요." />
                    : <>
                        <div className="pspot-tools">
                            <div className="pspot-tabs" role="tablist" aria-label="지역">
                                {[{ name: 'all', label: '전체', count: total }, ...groups.filter((g) => g.name !== '저장된 명소').map((g) => ({ name: g.name, label: g.name, count: g.items.length }))].map((t) => (
                                    <button key={t.name} type="button" role="tab" aria-selected={tab === t.name} className="adm-pspot-tab" onClick={() => setTab(t.name)}>{t.label} <span>{t.count}</span></button>
                                ))}
                            </div>
                            <AdminSearch className="pspot-search" aria-label="명소 검색" placeholder="명소 검색" value={query} onChange={setQuery} />
                        </div>
                        {shownGroups.map((g) => {
                            const picked = g.items.filter(([n]) => selectedNames.includes(n)).length;
                            return (
                                <div key={g.name} className="pspot-group">
                                    <div className="pspot-group-head"><h3>{g.name}</h3><span>{picked ? `${picked}개 선택 · ` : ''}{g.items.length}곳</span></div>
                                    <div className="pspot-grid">
                                        {g.items.map(([name, v]) => {
                                            const i = selectedNames.indexOf(name);
                                            return (
                                                <button key={name} type="button" className="adm-pspot-item" aria-pressed={i >= 0} disabled={disabled} onClick={() => toggle(name, v)}>
                                                    <span className="pspot-dot">{i >= 0 ? i + 1 : ''}</span>
                                                    <span className="pspot-text"><b>{name}</b><span>{v.short || ''}</span></span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                        {!shownGroups.length && <p className="pspot-empty">검색 결과가 없어요.</p>}
                    </>}
            </section>
        </div>
    );
};

/** 오른쪽 ‘선택한 명소’ 판 — 끌어서 순서 변경, 하나씩·모두 해제 */
export const ProductSpotsAside: React.FC<Props> = ({ value, onChange, disabled }) => {
    const [dragFrom, setDragFrom] = useState<number | null>(null);
    const [dragOver, setDragOver] = useState<number | null>(null);
    const reorder = (from: number, to: number) => {
        if (from === to) return;
        const next = [...value];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        onChange(next);
    };
    return (
        <aside className="pspot-aside" aria-label="선택한 명소">
            <div className="pspot-aside-head">
                <div><h2>선택한 명소 <span>{value.length}</span></h2>{value.length > 0 && <button type="button" className="adm-pspot-clear" disabled={disabled} onClick={() => onChange([])}>모두 해제</button>}</div>
                <p>이 순서대로 일정표에 들어가요. 끌어서 바꿀 수 있어요.</p>
            </div>
            {value.length ? (
                <ol className="pspot-list">
                    {value.map((s, i) => (
                        <li key={`${s.name}-${i}`} draggable={!disabled}
                            className={`${dragFrom === i ? 'is-dragging' : ''}${dragOver === i && dragFrom !== null && dragFrom !== i ? ' is-drop' : ''}`}
                            onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); setDragFrom(i); }}
                            onDragOver={(e) => { if (dragFrom === null) return; e.preventDefault(); if (dragOver !== i) setDragOver(i); }}
                            onDrop={(e) => { e.preventDefault(); if (dragFrom !== null) reorder(dragFrom, i); setDragFrom(null); setDragOver(null); }}
                            onDragEnd={() => { setDragFrom(null); setDragOver(null); }}>
                            <span className="pspot-grip" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg></span>
                            <span className="pspot-no">{i + 1}</span>
                            <span className="pspot-sel"><b>{s.name}</b><span>{s.region || ''}</span></span>
                            <button type="button" className="adm-pspot-x" aria-label={`${s.name} 선택 해제`} disabled={disabled} onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                            </button>
                        </li>
                    ))}
                </ol>
            ) : <p className="pspot-aside-empty">왼쪽 목록에서 명소를 누르면 순서대로 들어가요.</p>}
        </aside>
    );
};
