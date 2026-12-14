import React, { useState } from 'react';
import { AdminButton, AdminFileButton, AdminIconButton, AdminSelect, AdminTextInput, IconArrowDown, IconArrowUp, IconPlus, IconTrash, IconUpload } from '../ui';
import { THEME_WORDS, inTheme } from '../../home/homeContent';
import { PICK_MAX, ROW_FALLBACK, findCategory, pickFallback, rowFallback, type HomePickTab, type HomeThemeRow } from '../../home/homeSettings';
import type { ThemeKey } from '../../home/homeContent';
import { SlotProductPicker } from './SlotProductPicker';

/** 카테고리 고르기에 쓰는 최소 정보. */
export interface SlotCategory { id: string; name: string }
/** 상품 수를 세는 데 쓰는 최소 정보(판매 중 상품만 넘긴다). */
/** packageType: 상품 수정의 상품 구분(풀패키지·실속). 고르는 목록에 꼬리표로 보여 준다(2026-12-14 오너 요청). */
export interface SlotProduct { id: string; name: string; category: string; tags: string[]; packageType?: 'full' | 'value' | null; duration?: string }

interface Props {
    categories: SlotCategory[];
    products: SlotProduct[];
    rows: HomeThemeRow[];
    tabs: HomePickTab[];
    /** 편집판에 보여 줄 자리: 0 ~ rows.length-1 = 테마 줄, rows.length = 이달의 추천 PICK 탭 */
    selected: number;
    onRow: (index: number, field: 'title' | 'sub' | 'categoryId', value: string) => void;
    onRowIds: (index: number, ids: string[]) => void;
    onTab: (index: number, field: 'label' | 'categoryId', value: string) => void;
    onTabIds: (index: number, ids: string[]) => void;
    onAddTab: () => void;
    onRemoveTab: (index: number) => void;
    onMoveTab: (index: number, step: number) => void;
    onRowImage: (file: File | undefined, index: number) => void;
}

const countIn = (products: SlotProduct[], category: SlotCategory) => products.filter((p) => p.category === category.name || p.category === category.id).length;

/** 고른 자리에 지금 무엇이 보이는지 한 줄로(목록 줄과 편집판이 함께 쓴다). */
export function slotStatus(categories: SlotCategory[], products: SlotProduct[], categoryId: string, fallback: ThemeKey | undefined, productIds: string[] = []) {
    if (productIds.length) {
        const n = productIds.filter((id) => products.some((p) => p.id === id)).length;
        if (n > 0) return { warn: n < productIds.length, name: '직접 고름', text: n < productIds.length ? `직접 고른 투어 ${n}개가 보여요 (${productIds.length - n}개는 판매 중이 아니라 빠져요)` : `직접 고른 투어 ${n}개가 고른 순서대로 보여요` };
    }
    const category = findCategory(categories, categoryId);
    if (categoryId && !category) return { warn: true, name: '자동', text: '고른 카테고리가 없어져 자동으로 보여요' };
    if (category) {
        const n = countIn(products, category);
        return n > 0 ? { warn: false, name: category.name, text: `${category.name} 상품 ${n}개가 보여요` }
            : { warn: true, name: category.name, text: `${category.name}에 판매 중 상품이 없어 맞춤 견적 안내가 보여요` };
    }
    if (!fallback) return { warn: true, name: '고르기 전', text: '투어나 카테고리를 고르지 않아 맞춤 견적 안내가 보여요' };
    const n = products.filter((p) => inTheme(p, fallback)).length;
    return { warn: false, name: '자동', text: `이름·태그에 ‘${THEME_WORDS[fallback].join(' · ')}’가 든 상품 ${n}개가 보여요` };
}
export const rowPosition = (index: number) => (index % 2 === 0 ? 'PC 왼쪽' : 'PC 오른쪽');
export { ROW_FALLBACK };

const Info = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16v.5" /></svg>;

/**
 * 홈 화면 관리 ‘테마 줄 · PICK’ 편집판(2026-11-30 디자인 ‘관리자 — 홈 화면 관리’, 2026-12-14 투어 직접 고르기·PICK 탭 추가/삭제).
 * 자리마다 투어를 직접 고르거나(고른 순서대로) 카테고리 하나를 고른다. 둘 다 비면 처음 자리만 낱말로 묶는다(home/homeSettings.ts의 slotProducts).
 */
export const HomeThemeSlotsEditor: React.FC<Props> = ({ categories, products, rows, tabs, selected, onRow, onRowIds, onTab, onTabIds, onAddTab, onRemoveTab, onMoveTab, onRowImage }) => {
    const [openTab, setOpenTab] = useState<number | null>(null);
    const optionsFor = (fallback: ThemeKey | undefined) => [{ value: '', label: fallback ? '자동 (낱말로 묶기)' : '고르지 않음' }, ...categories.map((c) => ({ value: c.id, label: `${c.name} · 판매 중 ${countIn(products, c)}개` }))];

    if (selected < rows.length) {
        const i = selected, row = rows[i];
        const s = slotStatus(categories, products, row.categoryId, rowFallback(i), row.productIds);
        return (
            <div className="hmx-theme">
                <div className="hmx-shot">
                    <span className="hmx-shot-label">큰 사진<em>{rowPosition(i)}</em></span>
                    <div className="hmx-img is-portrait">
                        {row.image && <img src={row.image} alt="" loading="lazy" />}
                        <span className="hmx-img-tools">
                            <AdminFileButton size="sm" accept="image/*" className="hmx-up" aria-label={`테마 줄 ${i + 1} 사진 변경`} leading={<IconUpload />} onFiles={(files) => onRowImage(files[0], i)}>바꾸기</AdminFileButton>
                        </span>
                    </div>
                </div>
                <div className="hmx-fields">
                    <label className="hmx-field"><span className="hmx-label"><span>제목 <em>(필수)</em></span></span>
                        <AdminTextInput className="hmx-input" value={row.title} maxLength={60} placeholder="예: #초원질주 #몽골 승마 투어" onChange={(e) => onRow(i, 'title', e.target.value)} /></label>
                    <label className="hmx-field"><span className="hmx-label"><span>설명</span></span>
                        <AdminTextInput className="hmx-input" value={row.sub} maxLength={120} placeholder="예: 대초원을 말로 달리는 가장 몽골다운 방법" onChange={(e) => onRow(i, 'sub', e.target.value)} /></label>
                    <div className="hmx-field"><span className="hmx-label"><span>보여 줄 투어</span><small>고른 순서대로 보여요</small></span>
                        <SlotProductPicker products={products} value={row.productIds} label={`테마 줄 ${i + 1}`} onChange={(ids) => onRowIds(i, ids)} /></div>
                    <label className="hmx-field"><span className="hmx-label"><span>보여 줄 카테고리</span>{row.productIds.length > 0 && <small>투어를 직접 고르면 쓰지 않아요</small>}</span>
                        <AdminSelect className="hmx-select" value={row.categoryId} options={optionsFor(rowFallback(i))} onChange={(v) => onRow(i, 'categoryId', v)} /></label>
                    <div className={`hmx-result${s.warn ? ' is-warn' : ''}`} role="status"><Info />{s.text}</div>
                </div>
            </div>
        );
    }

    return (
        <div className="hmx-pick">
            <p className="hmx-note">‘전체’ 탭은 추천·인기 상품이 먼저 나와요. 나머지 탭마다 이름과 투어(또는 카테고리)를 정해요.</p>
            {tabs.length === 0 && <p className="hmx-help is-strong">지금은 ‘전체’ 탭만 보여요.</p>}
            {tabs.map((tab, i) => {
                const s = slotStatus(categories, products, tab.categoryId, pickFallback(i), tab.productIds);
                const open = openTab === i;
                return (
                    <div className="hmx-pick-item" key={i}>
                        <div className="hmx-pick-row">
                            <span className="hmx-pick-no">{i + 1}</span>
                            <label className="hmx-field"><span className="hmx-label"><span>탭 이름</span></span>
                                <AdminTextInput className="hmx-input" aria-label={`탭 ${i + 1} 이름`} value={tab.label} maxLength={20} placeholder="예: 겨울 한정" onChange={(e) => onTab(i, 'label', e.target.value)} /></label>
                            <label className="hmx-field"><span className="hmx-label"><span>카테고리</span></span>
                                <AdminSelect className="hmx-select" aria-label={`탭 ${i + 1} 카테고리`} value={tab.categoryId} options={optionsFor(pickFallback(i))} onChange={(v) => onTab(i, 'categoryId', v)} />
                                <span className={`hmx-help${s.warn ? ' is-strong' : ''}`}>{s.text}</span></label>
                        </div>
                        <div className="hmx-pick-tools">
                            <AdminButton size="sm" variant="secondary" aria-expanded={open} onClick={() => setOpenTab(open ? null : i)}>{open ? '투어 고르기 닫기' : `투어 직접 고르기${tab.productIds.length ? ` (${tab.productIds.length}개)` : ''}`}</AdminButton>
                            <span className="hmx-pick-move">
                                <AdminIconButton size="sm" label={`탭 ${i + 1} 위로`} disabled={i === 0} onClick={() => { onMoveTab(i, -1); setOpenTab(null); }}><IconArrowUp /></AdminIconButton>
                                <AdminIconButton size="sm" label={`탭 ${i + 1} 아래로`} disabled={i === tabs.length - 1} onClick={() => { onMoveTab(i, 1); setOpenTab(null); }}><IconArrowDown /></AdminIconButton>
                                <AdminIconButton size="sm" label={`탭 ${i + 1} 삭제`} onClick={() => { onRemoveTab(i); setOpenTab(null); }}><IconTrash /></AdminIconButton>
                            </span>
                        </div>
                        {open && <SlotProductPicker products={products} value={tab.productIds} label={`탭 ${i + 1}`} onChange={(ids) => onTabIds(i, ids)} />}
                    </div>
                );
            })}
            {tabs.length < PICK_MAX && <AdminButton className="hmx-pick-add" variant="secondary" leading={<IconPlus />} onClick={() => { onAddTab(); setOpenTab(tabs.length); }}>PICK 탭 추가</AdminButton>}
        </div>
    );
};
