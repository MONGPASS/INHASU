import React, { useEffect, useRef, useState } from 'react';
import { uploadImage } from '../../../utils/upload';
import type { Category } from '../../../types/category';
import { AdminTextInput, AdminMessage, IconImage, IconListCategory } from '../ui';
import './CategoryQuickPanel.css';

/* 상품 카테고리 오른쪽 열 — 디자인 ‘관리자 — 상품 카테고리’(2026-11-30)를 그대로 옮김:
   사이트 미리보기(노출 중 카테고리 동그라미, 고른 카테고리에 검정 테두리) + 고른 카테고리 편집
   (둥근 사진·이미지 변경 · 이름 10자 · 설명 · 회색 상자 안 사이트 노출/연결된 상품 · 삭제 / 변경사항 저장).
   카테고리 소개 페이지(랜딩) 꾸미기는 회색 상자의 마지막 줄에서 예전 편집 창(CategoryModal)으로 연다. */

const isImageIcon = (icon?: string) => !!icon && (icon.startsWith('data:') || icon.startsWith('http') || icon.startsWith('/'));

/** 사진이 아니면(Material 아이콘 이름) renderIcon으로 그린다 — 고객 화면과 같은 MaterialIcon은 화면 파일이 넘긴다 */
export type CategoryIconRenderer = (icon: string) => React.ReactNode;

/** 둥근 카테고리 사진. ‘전체’ 기본 줄은 격자 아이콘 */
export const CategoryThumb: React.FC<{ icon?: string; size: 48 | 56 | 72; isAll?: boolean; muted?: boolean; renderIcon?: CategoryIconRenderer }> = ({ icon, size, isAll, muted, renderIcon }) => (
    isAll ? <span className={`cqp-thumb is-${size}`} aria-hidden="true"><IconListCategory /></span>
        : isImageIcon(icon) ? <img src={icon} alt="" className={`cqp-thumb is-${size}${muted ? ' is-muted' : ''}`} />
            : <span className={`cqp-thumb is-${size}${muted ? ' is-muted' : ''}`} aria-hidden="true">{icon && renderIcon ? renderIcon(icon) : <IconImage />}</span>
);

/** 디자인의 작은 스위치(42 × 24) */
export const CategorySwitch: React.FC<{ on: boolean; disabled?: boolean; label: string; onToggle: () => void }> = ({ on, disabled, label, onToggle }) => (
    <button type="button" className="adm-cq-switch" aria-pressed={on} aria-label={label} disabled={disabled} onClick={(e) => { e.stopPropagation(); onToggle(); }}><span /></button>
);

export interface CategoryRowView { id: string; name: string; icon?: string; isActive: boolean; isAll: boolean }

export const CategorySitePreview: React.FC<{ rows: CategoryRowView[]; selectedId?: string; renderIcon?: CategoryIconRenderer }> = ({ rows, selectedId, renderIcon }) => (
    <section className="cqp-card is-preview" aria-label="사이트 미리보기">
        <div className="cqp-head"><h2>사이트 미리보기</h2><a className="cqp-site-link" href="/products" target="_blank" rel="noopener noreferrer">사이트에서 보기<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg></a></div>
        <div className="cqp-preview">
            {rows.filter((r) => r.isActive || r.isAll).map((r) => (
                <span key={r.id} className={`cqp-circle${r.id === selectedId ? ' is-selected' : ''}`}>
                    <CategoryThumb icon={r.icon} size={56} isAll={r.isAll} renderIcon={renderIcon} />
                    <span>{r.name}</span>
                </span>
            ))}
        </div>
    </section>
);

export interface CategoryQuickPatch { name: string; description: string; icon: string; isActive: boolean }

interface PanelProps {
    category: Category | null;
    isAll: boolean;
    order: number;
    productCount: number | '—';
    disabled?: boolean;
    onSave: (patch: CategoryQuickPatch) => Promise<boolean>;
    onDelete: () => void;
    onOpenLanding: () => void;
    renderIcon?: CategoryIconRenderer;
}

const NAME_MAX = 10;

export const CategoryQuickPanel: React.FC<PanelProps> = ({ category, isAll, order, productCount, disabled, onSave, onDelete, onOpenLanding, renderIcon }) => {
    const [draft, setDraft] = useState<CategoryQuickPatch | null>(null);
    const [busy, setBusy] = useState<'upload' | 'save' | null>(null);
    const [error, setError] = useState('');
    const mounted = useRef(true);
    const fileRef = useRef<HTMLInputElement>(null);
    useEffect(() => () => { mounted.current = false; }, []);
    useEffect(() => {
        setDraft(category ? { name: category.name, description: category.description || '', icon: category.icon || '', isActive: !!category.isActive } : null);
        setError('');
    }, [category]);

    if (!category || !draft) {
        return <section className="cqp-card" aria-label="카테고리 편집"><div className="cqp-head"><h2>카테고리 편집</h2></div><p className="cqp-empty">왼쪽 목록에서 카테고리를 고르면 여기서 고칠 수 있어요.</p></section>;
    }
    const dirty = draft.name !== category.name || draft.description !== (category.description || '') || draft.icon !== (category.icon || '') || draft.isActive !== !!category.isActive;
    const linked = typeof productCount === 'number' ? productCount : 0;
    const upload = async (file?: File) => {
        if (!file) return;
        setBusy('upload'); setError('');
        try { const url = await uploadImage(file, 'categories'); if (mounted.current) setDraft((d) => d && { ...d, icon: url }); }
        catch (reason) { if (mounted.current) setError(reason instanceof Error && reason.message ? reason.message : '이미지를 올리지 못했어요. 다시 골라 주세요.'); }
        finally { if (mounted.current) setBusy(null); }
    };
    const save = async () => {
        if (!draft.name.trim()) { setError('이름을 입력해 주세요.'); return; }
        setBusy('save'); setError('');
        try { await onSave({ ...draft, name: draft.name.trim(), description: draft.description.trim() }); }
        catch (reason) { if (mounted.current) setError(reason instanceof Error && reason.message ? reason.message : '저장하지 못했어요. 다시 시도해 주세요.'); }
        finally { if (mounted.current) setBusy(null); }
    };
    const locked = disabled || !!busy;
    const canDelete = !isAll && linked === 0 && productCount !== '—';

    return (
        <section className="cqp-card is-edit" aria-label="카테고리 편집">
            <div className="cqp-head"><h2>카테고리 편집</h2><span className="cqp-order">{order}번째</span></div>
            <div className="cqp-image">
                <CategoryThumb icon={draft.icon} size={72} isAll={isAll} renderIcon={renderIcon} />
                <div className="cqp-image-side">
                    <button type="button" className="adm-cq-outline" disabled={locked || isAll} onClick={() => fileRef.current?.click()}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M20.5 15.5l-5-5L6 19" /></svg>
                        {busy === 'upload' ? '올리는 중…' : '이미지 변경'}
                    </button>
                    <input ref={fileRef} type="file" accept="image/*" className="cqp-file" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
                    <span>정사각형 · 400×400px 이상 권장</span>
                </div>
            </div>
            <label className="cqp-field">
                <span>이름</span>
                <AdminTextInput value={draft.name} readOnly={isAll} disabled={locked} maxLength={NAME_MAX} onChange={(e) => setDraft({ ...draft, name: e.target.value.slice(0, NAME_MAX) })} />
                <span className="cqp-count">{draft.name.length}/{NAME_MAX}</span>
            </label>
            <label className="cqp-field">
                <span>설명</span>
                <AdminTextInput value={draft.description} readOnly={isAll} disabled={locked} placeholder="예: 테를지, 울란바토르 주변" onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </label>
            <div className="cqp-box">
                <div className="cqp-box-row">
                    <span className="cqp-box-copy"><b>사이트 노출</b><span>{isAll ? '기본 카테고리는 항상 노출돼요' : draft.isActive ? '사이트 카테고리에 보이고 있어요' : '사이트에서 숨겨져 있어요'}</span></span>
                    <CategorySwitch on={isAll || draft.isActive} disabled={locked || isAll} label="사이트 노출" onToggle={() => setDraft({ ...draft, isActive: !draft.isActive })} />
                </div>
                <div className="cqp-box-rule" />
                <div className="cqp-box-row">
                    <b>연결된 상품</b>
                    <a className="cqp-linked" href="/admin/products">{productCount === '—' ? '—' : `${productCount}개`} 보기</a>
                </div>
                {!isAll && <>
                    <div className="cqp-box-rule" />
                    <div className="cqp-box-row">
                        <b>소개 페이지</b>
                        <button type="button" className="adm-cq-text" disabled={locked} onClick={onOpenLanding}>꾸미기</button>
                    </div>
                </>}
            </div>
            {!isAll && linked > 0 && <p className="cqp-warn">연결된 상품이 있어 삭제할 수 없어요. 상품을 다른 카테고리로 옮긴 뒤 삭제해 주세요.</p>}
            {error && <AdminMessage tone="negative">{error}</AdminMessage>}
            <div className="cqp-actions">
                <button type="button" className="adm-cq-outline is-lg" disabled={locked || !canDelete} onClick={onDelete}>삭제</button>
                <button type="button" className="adm-cq-dark" disabled={locked || isAll || !dirty} onClick={() => { void save(); }}>{busy === 'save' ? '저장 중…' : '변경사항 저장'}</button>
            </div>
        </section>
    );
};
