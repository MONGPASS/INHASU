import React, { useEffect, useState } from 'react';
import { AdminBadge, AdminButton, AdminDialog, AdminEmpty, AdminField, AdminPickCard } from '../ui';
import { FeedbackField, NumberInput, comma } from './CalcParts';
import { TIERS, keepMix, leaveFeedback, mixFeedbackKey, mixRefs, settleMix, unitMixes, type QuoteCalcData, type Tier } from './quoteCalc';

/** 같은 곳·같은 항목인데 단가가 여러 개인 것을 하나씩 띄워 하나로 맞춘다. 고를 때마다 저장한다. */
export const UnitMixDialog: React.FC<{ data: QuoteCalcData; tier: Tier; saving: boolean; onSave: (data: QuoteCalcData) => Promise<boolean>; onClose: () => void }> = ({ data, tier, saving, onSave, onClose }) => {
    const mixes = unitMixes(data, tier);
    const [total] = useState(mixes.length);
    /** 나중에 보려고 넘긴 것 */
    const [skipped, setSkipped] = useState<string[]>([]);
    const [picked, setPicked] = useState<number | null>(null);
    const [text, setText] = useState('');
    const mix = mixes.find((entry) => !skipped.includes(entry.key));
    const key = mix?.key;
    useEffect(() => { setPicked(null); setText(''); }, [key]);
    const label = TIERS.find((t) => t.id === tier)!.label;
    if (!mix) {
        return <AdminDialog open onClose={onClose} title={`${label} 단가 바로잡기`} size="sm" footer={<div className="adm-ui-dialog-foot"><div className="adm-ui-dialog-foot-end">
            {skipped.length > 0 && <AdminButton variant="secondary" onClick={() => setSkipped([])}>넘긴 {skipped.length}개 다시 보기</AdminButton>}<AdminButton variant="primary" onClick={onClose}>마치기</AdminButton></div></div>}>
            <AdminEmpty title={skipped.length ? `나중에 보려고 넘긴 항목이 ${skipped.length}개 있어요` : '모두 확인했어요'} description="고른 단가는 저장돼 있어요. 판매가는 코스 관리에 반영할 때 바뀌어요." />
        </AdminDialog>;
    }
    const most = Math.max(...mix.prices.map((price) => price.products.length));
    const refs = mixRefs(data, mix, tier);
    const known = mix.prices.some((price) => price.unit === picked);
    const title = mix.row.place === mix.row.region || mix.row.place === mix.row.name ? `${mix.row.place} ${mix.row.name}` : `${mix.row.region} ${mix.row.place} ${mix.row.name}`;
    const withText = (next: QuoteCalcData, waiting = false) => leaveFeedback(next, mixFeedbackKey(tier, mix.key), `${title} (${label} 단가)`, text, waiting);
    const settle = async () => { if (picked) await onSave(withText(settleMix(data, mix, picked))); else if (await onSave(withText(data, true))) setSkipped([...skipped, mix.key]); };
    return (
        <AdminDialog open onClose={onClose} title={title}
            description={`${label} ${mix.row.cat} · ${total - mixes.length + skipped.length + 1}번째 / ${total}개`}
            footer={<div className="adm-ui-dialog-foot">
                <div className="adm-ui-dialog-foot-start"><AdminButton variant="weak" disabled={saving} onClick={() => setSkipped([...skipped, mix.key])}>나중에</AdminButton></div>
                <div className="adm-ui-dialog-foot-end"><AdminButton variant="secondary" disabled={saving} onClick={() => { void onSave(withText(keepMix(data, mix))); }}>서로 다르게 두기</AdminButton>
                    <AdminButton variant="primary" disabled={!picked && !text.trim()} loading={saving} onClick={settle}>{picked ? `${comma(picked)}₮로 맞추기` : text.trim() ? '의견만 남기고 다음' : '단가를 골라 주세요'}</AdminButton></div>
            </div>}>
            <p className="qc-dlg-lead"><b>어느 단가가 맞나요?</b>고른 단가로 아래 상품이 모두 바뀌어요.</p>
            <div className="qc-mix" role="group" aria-label="단가">
                {mix.prices.map((price) => <AdminPickCard key={price.unit} variant="row" className="qc-mix-pick" selected={picked === price.unit} onClick={() => setPicked(price.unit)}>
                    <span><strong>{comma(price.unit)}₮</strong><em>상품 {price.products.length}개</em>{price.products.length === most && <AdminBadge>가장 많이 씀</AdminBadge>}<small>{price.products.join(', ')}</small></span></AdminPickCard>)}
            </div>
            <AdminField label="다른 단가로 맞추기" hint="위에 맞는 단가가 없으면 적어 주세요"><NumberInput label="다른 단가" value={picked && !known ? picked : 0} unit="₮" min={1} onCommit={setPicked} /></AdminField>
            {refs.length > 0 && <div className="qc-mix-refs"><b>규칙 기준 단가</b><dl>{refs.map(([, , name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></div>}
            <FeedbackField value={text} onChange={setText} />
        </AdminDialog>
    );
};
