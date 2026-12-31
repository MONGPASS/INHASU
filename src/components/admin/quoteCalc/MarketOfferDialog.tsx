import React, { useState } from 'react';
import { AdminDialog, AdminField, AdminSegmented, AdminSelect, AdminSwitch, AdminTextInput } from '../ui';
import { adminConfirm, adminNotify } from '../ui/adminFeedback';
import { NumberInput } from './CalcParts';
import { PRICE_KEYS, marketUrl, type MarketOffer, type PriceKey } from './market';
import { TIERS, nameWithDays, todayInKorea, type CalcRow } from './quoteCalc';

const text = (key: PriceKey) => (key === 'any' ? '인원 표시 없음' : `${key}인`);

/** 타사 상품 하나를 넣거나 고친다 */
export const MarketOfferDialog: React.FC<{ offer: MarketOffer; known: boolean; rows: CalcRow[]; saving: boolean; onSave: (offer: MarketOffer) => void; onDelete: () => void; onClose: () => void }> = ({ offer, known, rows, saving, onSave, onDelete, onClose }) => {
    const [draft, setDraft] = useState(offer);
    const [reads, setReads] = useState(!!offer.marks && Object.values(offer.marks).some(Boolean));
    const set = (patch: Partial<MarketOffer>) => setDraft((now) => ({ ...now, ...patch }));
    const setPrice = (key: PriceKey, value: number) => setDraft((now) => { const prices = { ...now.prices }; if (value) prices[key] = value; else delete prices[key]; return { ...now, prices }; });
    const submit = () => {
        const url = draft.url.trim();
        const problem = !draft.seller.trim() || !draft.title.trim() ? '여행사와 상품 이름을 적어 주세요.' : !rows.some((row) => row.name === draft.course) ? '견줄 우리 상품을 골라 주세요.'
            : url && !marketUrl(url) ? 'https로 시작하는 상품 주소를 적어 주세요.' : !Object.keys(draft.prices).length ? '금액을 하나 이상 적어 주세요.'
                : reads && (!url || !PRICE_KEYS.some((key) => draft.prices[key] && draft.marks?.[key]?.trim())) ? '자동으로 읽으려면 상품 주소와 금액 앞 글자가 필요해요.' : '';
        if (problem) { adminNotify(problem, 'error'); return; }
        const changed = draft.money !== offer.money || PRICE_KEYS.some((key) => draft.prices[key] !== offer.prices[key]);
        const marks = reads ? Object.fromEntries(PRICE_KEYS.filter((key) => draft.prices[key] && draft.marks?.[key]?.trim()).map((key) => [key, draft.marks![key]!.trim()])) : undefined;
        const { marks: _marks, result: _result, ...rest } = draft;
        onSave({
            ...rest, seller: draft.seller.trim(), title: draft.title.trim(), url, note: draft.note?.trim() || undefined, ...(marks ? { marks } : {}),
            ...(known && changed && draft.money === offer.money ? { history: [...(offer.history ?? []), { date: offer.checkedAt, prices: offer.prices }].slice(-24) } : changed ? { history: undefined } : {}),
        });
    };
    return (
        <AdminDialog open onClose={onClose} size="md" title={known ? '타사 상품 고치기' : '타사 상품 추가'} dirty={draft !== offer} submitLabel="저장" submitting={saving} onSubmit={submit}
            onDelete={known ? async () => { if (await adminConfirm({ title: '이 타사 상품을 지울까요?', message: '지난 금액 기록도 함께 사라져요.', confirmLabel: '지우기' })) onDelete(); } : undefined}>
            <div className="qc-form">
                <AdminField label="여행사" required>{(id: string) => <AdminTextInput id={id} value={draft.seller} maxLength={60} onChange={(event) => set({ seller: event.target.value })} />}</AdminField>
                <AdminField label="상품 이름" required>{(id: string) => <AdminTextInput id={id} value={draft.title} maxLength={120} onChange={(event) => set({ title: event.target.value })} />}</AdminField>
                <AdminField label="상품 주소" className="is-wide">{(id: string) => <AdminTextInput id={id} type="url" value={draft.url} placeholder="https://" onChange={(event) => set({ url: event.target.value })} />}</AdminField>
                <AdminField label="견줄 우리 상품" required className="is-wide">{(id: string) => <AdminSelect id={id} value={draft.course} placeholder="고르기" options={rows.map((row) => ({ value: row.name, label: nameWithDays(row.name, row.course) }))} onChange={(course) => set({ course })} />}</AdminField>
                <AdminField label="우리 등급">{() => <AdminSegmented label="우리 등급" size="md" value={draft.tier} onChange={(tier) => set({ tier })} items={TIERS.map((tier) => ({ value: tier.id, label: tier.label }))} />}</AdminField>
                <AdminField label="투어 형태">{(id: string) => <AdminSelect id={id} value={draft.kind} onChange={(kind) => set({ kind: kind as MarketOffer['kind'] })} options={[{ value: 'private', label: '단독투어' }, { value: 'join', label: '조인투어' }, { value: 'unknown', label: '확인 안 됨' }]} />}</AdminField>
                <AdminField label="통화">{() => <AdminSegmented label="통화" size="md" value={draft.money} onChange={(money) => set({ money })} items={[{ value: 'KRW', label: '원' }, { value: 'USD', label: '달러' }]} />}</AdminField>
                <AdminField label="금액을 확인한 날">{(id: string) => <AdminTextInput id={id} type="date" value={draft.checkedAt} max={todayInKorea()} onChange={(event) => { if (event.target.value) set({ checkedAt: event.target.value }); }} />}</AdminField>
                <AdminField label="조건 차이" className="is-wide" hint="숙소, 식사, 여행지처럼 우리와 다른 점">{(id: string, hint?: string) => <AdminTextInput id={id} aria-describedby={hint} value={draft.note ?? ''} maxLength={200} onChange={(event) => set({ note: event.target.value })} />}</AdminField>
                <div className="is-wide qc-form-row">
                    <AdminSwitch checked={!!draft.about} onChange={(about) => set({ about })} label="시작 금액만 적혀 있어요" description="‘90만 원대부터’처럼 적힌 상품" />
                    <AdminSwitch checked={reads} onChange={setReads} label="자동으로 다시 읽기" description="그 홈페이지에서 금액 바로 앞에 적힌 글자를 아래에 넣어요" />
                </div>
                <dl className={`is-wide qc-form-prices${reads ? ' is-reading' : ''}`}>{PRICE_KEYS.map((key) => <div key={key}><dt>{text(key)}</dt>
                    <dd><NumberInput label={`${text(key)} 1인 금액`} value={draft.prices[key] ?? 0} unit={draft.money === 'USD' ? '달러' : '원'} max={100000000} placeholder="없음" onCommit={(value) => setPrice(key, value)} />
                        {reads && <AdminTextInput aria-label={`${text(key)} 금액 앞 글자`} value={draft.marks?.[key] ?? ''} maxLength={100} placeholder="금액 앞 글자" onChange={(event) => set({ marks: { ...draft.marks, [key]: event.target.value } })} />}</dd></div>)}</dl>
            </div>
        </AdminDialog>
    );
};
