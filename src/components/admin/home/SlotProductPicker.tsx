import React, { useMemo, useState } from 'react';
import { AdminBadge, AdminButton, AdminIconButton, AdminSearch, AdminTextButton, IconArrowDown, IconArrowUp, IconClose, IconPlus } from '../ui';
import { SLOT_PRODUCT_MAX } from '../../home/homeSettings';
import type { SlotProduct } from './HomeThemeSlotsEditor';

interface Props {
    /** 판매 중 상품(고를 수 있는 투어) */
    products: SlotProduct[];
    /** 고른 투어 id(보여 줄 순서) */
    value: string[];
    onChange: (ids: string[]) => void;
    /** 화면 읽기용 자리 이름(예: 테마 줄 1) */
    label: string;
}

/**
 * 홈 테마 줄·PICK 탭에 보여 줄 투어를 직접 고른다(2026-12-14 오너 요청).
 * 위: 고른 투어(순서대로, 위아래로 옮기기 · 빼기) / 아래: 이름·분류로 찾아 추가.
 * 고른 투어가 판매 중이 아니게 되면 홈에서는 빠지고, 여기서는 ‘판매 중 아님’으로 남아 뺄 수 있다.
 */
/** 상품 구분 꼬리표 글자(고객 화면 TourTypeBadge와 같은 이름) */
const TYPE_LABEL = { full: '풀패키지', value: '실속 패키지' } as const;
const typeLabel = (p: SlotProduct) => (p.packageType ? TYPE_LABEL[p.packageType] : '');

/** 분류 · 투어 일수 · 상품 구분 한 줄. 같은 이름 투어를 일수로 구분한다(2026-12-14 오너 요청). 상품 구분이 없으면 ‘구분 없음’으로 알려 준다. */
const Meta: React.FC<{ product: SlotProduct }> = ({ product }) => (
    <span className="hmx-picker-meta">
        <small>{product.category || '분류 없음'}</small>
        {product.duration && <small>· {product.duration}</small>}
        {product.packageType
            ? <AdminBadge tone={product.packageType === 'full' ? 'info' : 'neutral'}>{typeLabel(product)}</AdminBadge>
            : <small>· 상품 구분 없음</small>}
    </span>
);

export const SlotProductPicker: React.FC<Props> = ({ products, value, onChange, label }) => {
    const [query, setQuery] = useState('');
    const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
    const full = value.length >= SLOT_PRODUCT_MAX;
    const q = query.trim().toLowerCase();
    const candidates = products.filter((p) => !value.includes(p.id) && (!q || `${p.name} ${p.category} ${p.duration || ''} ${typeLabel(p)} ${p.tags.join(' ')}`.toLowerCase().includes(q)));

    const move = (index: number, step: number) => {
        const next = [...value];
        [next[index], next[index + step]] = [next[index + step], next[index]];
        onChange(next);
    };

    return (
        <div className="hmx-picker">
            <div className="hmx-picker-head">
                <span>직접 고른 투어 <b>{value.length}</b>개</span>
                {value.length > 0 && <AdminTextButton size="sm" tone="assistive" onClick={() => onChange([])}>모두 빼기</AdminTextButton>}
            </div>
            {value.length > 0 ? (
                <ol className="hmx-picker-list" aria-label={`${label} 고른 투어`}>
                    {value.map((id, i) => {
                        const p = byId.get(id);
                        return (
                            <li key={id} className={p ? undefined : 'is-off'}>
                                <span className="hmx-picker-no">{i + 1}</span>
                                <span className="hmx-picker-name"><b>{p ? p.name || '이름 없는 투어' : '판매 중이 아닌 투어'}</b>{p ? <Meta product={p} /> : <small>홈에 보이지 않아요</small>}</span>
                                <span className="hmx-picker-acts">
                                    <AdminIconButton size="sm" label={`${i + 1}번 투어 위로`} disabled={i === 0} onClick={() => move(i, -1)}><IconArrowUp /></AdminIconButton>
                                    <AdminIconButton size="sm" label={`${i + 1}번 투어 아래로`} disabled={i === value.length - 1} onClick={() => move(i, 1)}><IconArrowDown /></AdminIconButton>
                                    <AdminIconButton size="sm" label={`${i + 1}번 투어 빼기`} onClick={() => onChange(value.filter((x) => x !== id))}><IconClose /></AdminIconButton>
                                </span>
                            </li>
                        );
                    })}
                </ol>
            ) : (
                <p className="hmx-help">고른 투어가 없으면 아래 ‘보여 줄 카테고리’ 기준으로 보여 줘요.</p>
            )}
            <AdminSearch wide value={query} onChange={setQuery} placeholder="투어 이름·분류·실속/풀패키지로 찾기" aria-label={`${label} 투어 찾기`} />
            <ul className="hmx-picker-pool" aria-label={`${label} 추가할 수 있는 투어`}>
                {candidates.length === 0 && <li className="hmx-picker-empty">{q ? '찾는 투어가 없어요.' : '추가할 판매 중 투어가 없어요.'}</li>}
                {candidates.map((p) => (
                    <li key={p.id}>
                        <span className="hmx-picker-name"><b>{p.name || '이름 없는 투어'}</b><Meta product={p} /></span>
                        <AdminButton size="sm" variant="secondary" leading={<IconPlus />} disabled={full} onClick={() => onChange([...value, p.id])}>추가</AdminButton>
                    </li>
                ))}
            </ul>
            {full && <p className="hmx-help is-strong">한 자리에 투어는 {SLOT_PRODUCT_MAX}개까지 고를 수 있어요.</p>}
        </div>
    );
};
