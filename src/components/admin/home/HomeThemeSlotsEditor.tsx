import React from 'react';
import { AdminFileButton, AdminSelect, AdminTextInput, IconUpload } from '../ui';
import { THEME_WORDS, inTheme } from '../../home/homeContent';
import { PICK_FALLBACK, ROW_FALLBACK, findCategory, type HomePickTab, type HomeThemeRow } from '../../home/homeSettings';
import type { ThemeKey } from '../../home/homeContent';

/** 카테고리 고르기에 쓰는 최소 정보. */
export interface SlotCategory { id: string; name: string }
/** 상품 수를 세는 데 쓰는 최소 정보(판매 중 상품만 넘긴다). */
export interface SlotProduct { id: string; name: string; category: string; tags: string[] }

interface Props {
    categories: SlotCategory[];
    products: SlotProduct[];
    rows: HomeThemeRow[];
    tabs: HomePickTab[];
    /** 편집판에 보여 줄 자리: 0·1 = 테마 줄, rows.length = 이달의 추천 PICK 탭 */
    selected: number;
    onRow: (index: number, field: keyof HomeThemeRow, value: string) => void;
    onTab: (index: number, field: keyof HomePickTab, value: string) => void;
    onRowImage: (file: File | undefined, index: number) => void;
}

const countIn = (products: SlotProduct[], category: SlotCategory) => products.filter((p) => p.category === category.name || p.category === category.id).length;

/** 고른 자리에 지금 무엇이 보이는지 한 줄로(목록 줄과 편집판이 함께 쓴다). */
export function slotStatus(categories: SlotCategory[], products: SlotProduct[], categoryId: string, fallback: ThemeKey) {
    const category = findCategory(categories, categoryId);
    if (categoryId && !category) return { warn: true, name: '자동', text: '고른 카테고리가 없어져 자동으로 보여요' };
    if (category) {
        const n = countIn(products, category);
        return n > 0 ? { warn: false, name: category.name, text: `${category.name} 상품 ${n}개가 보여요` }
            : { warn: true, name: category.name, text: `${category.name}에 판매 중 상품이 없어 맞춤 견적 안내가 보여요` };
    }
    const n = products.filter((p) => inTheme(p, fallback)).length;
    return { warn: false, name: '자동', text: `이름·태그에 ‘${THEME_WORDS[fallback].join(' · ')}’가 든 상품 ${n}개가 보여요` };
}
export const rowPosition = (index: number) => (index % 2 === 0 ? 'PC 왼쪽' : 'PC 오른쪽');
export { ROW_FALLBACK };

const Info = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16v.5" /></svg>;

/**
 * 홈 화면 관리 ‘테마 줄 · PICK’ 편집판(2026-11-30 디자인 ‘관리자 — 홈 화면 관리’): 자리마다 문구와 카테고리 하나만 고른다.
 * 그 카테고리의 판매 중 상품이 홈에 자동으로 나오고, 고르지 않은 자리는 상품 이름·분류·태그의 낱말로 묶는다(home/homeSettings.ts의 slotProducts).
 */
export const HomeThemeSlotsEditor: React.FC<Props> = ({ categories, products, rows, tabs, selected, onRow, onTab, onRowImage }) => {
    const options = [{ value: '', label: '자동 (낱말로 묶기)' }, ...categories.map((c) => ({ value: c.id, label: `${c.name} · 판매 중 ${countIn(products, c)}개` }))];

    if (selected < rows.length) {
        const i = selected, row = rows[i];
        const s = slotStatus(categories, products, row.categoryId, ROW_FALLBACK[i]);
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
                    <label className="hmx-field"><span className="hmx-label"><span>보여 줄 카테고리</span></span>
                        <AdminSelect className="hmx-select" value={row.categoryId} options={options} onChange={(v) => onRow(i, 'categoryId', v)} /></label>
                    <div className={`hmx-result${s.warn ? ' is-warn' : ''}`} role="status"><Info />{s.text}</div>
                </div>
            </div>
        );
    }

    return (
        <div className="hmx-pick">
            <p className="hmx-note">‘전체’ 탭은 추천·인기 상품이 먼저 나와요. 나머지 탭마다 이름과 카테고리를 정해요.</p>
            {tabs.map((tab, i) => {
                const s = slotStatus(categories, products, tab.categoryId, PICK_FALLBACK[i]);
                return (
                    <div className="hmx-pick-row" key={i}>
                        <span className="hmx-pick-no">{i + 1}</span>
                        <label className="hmx-field"><span className="hmx-label"><span>탭 이름</span></span>
                            <AdminTextInput className="hmx-input" aria-label={`탭 ${i + 1} 이름`} value={tab.label} maxLength={20} onChange={(e) => onTab(i, 'label', e.target.value)} /></label>
                        <label className="hmx-field"><span className="hmx-label"><span>카테고리</span></span>
                            <AdminSelect className="hmx-select" aria-label={`탭 ${i + 1} 카테고리`} value={tab.categoryId} options={options} onChange={(v) => onTab(i, 'categoryId', v)} />
                            <span className={`hmx-help${s.warn ? ' is-strong' : ''}`}>{s.text}</span></label>
                    </div>
                );
            })}
        </div>
    );
};
