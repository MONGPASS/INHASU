import React, { useMemo, useState } from 'react';
import { AdminBadge, AdminButton, AdminCheckbox, AdminChipGroup, AdminEmpty, AdminMessage, AdminSearch, AdminSegmented, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTh, AdminThead, AdminTr, IconChevronRight } from '../ui';
import { PriceCell } from './CalcParts';
import { rowDiffers } from './shopPrices';
import { PAX, TIERS, diffs, priceSteps, type CalcRow, type QuoteCalcData, type RowState, type Tier } from './quoteCalc';

const STATE: Record<RowState, { label: string; tone: 'info' | 'neutral' | 'warn' }> = {
    changed: { label: '바뀜', tone: 'info' }, same: { label: '그대로', tone: 'neutral' }, hold: { label: '원가 확인', tone: 'warn' }, kept: { label: '지금 금액 유지', tone: 'neutral' }, nocost: { label: '원가 없음', tone: 'warn' }, missing: { label: '원가 없음', tone: 'warn' },
};
type Filter = 'all' | 'changed' | 'same' | 'check';
const inFilter = (row: CalcRow, filter: Filter) => filter === 'all' || (filter === 'check' ? ['hold', 'nocost', 'missing'].includes(row.state) : row.state === filter || (filter === 'same' && row.state === 'kept'));
/** 지금 보는 등급은 그대로인데 다른 등급만 바뀌는 상품은 그렇게 적는다 */
const stateLabel = (row: CalcRow, tier: Tier) => (row.state === 'changed' && !row.changes ? '상품만 바뀜' : row.state === 'changed' && !diffs(row.now[tier], row.next[tier]).some(Boolean) ? `${tier === 'economy' ? '풀패키지' : '실속'}만 바뀜` : STATE[row.state].label);
/** 2~6인에 쓴 마진율. 인원마다 다르면 범위로 */
const rateRange = (data: QuoteCalcData, row: CalcRow, tier: Tier) => {
    const rates = (priceSteps(data, row.name, tier) ?? []).map((step) => Math.round(step.rate * 1000) / 10);
    if (!rates.length) return '·';
    const low = Math.min(...rates), high = Math.max(...rates);
    return low === high ? `${high}%` : `${low}~${high}%`;
};
const canPick = rowDiffers;

/** 상품별 견적 — 규칙으로 계산한 1인 금액과 지금 금액의 차이를 한 표에 */
export const CalcProducts: React.FC<{
    data: QuoteCalcData; rows: CalcRow[]; tier: Tier; onTier: (tier: Tier) => void;
    picked: string[]; onPicked: (names: string[]) => void; onOpen: (name: string) => void; onApply: () => void; onRules: () => void; /** 상품 관리 상품 수와 그중 연결한 수 */ linked: [number, number]; onLinks: () => void;
    /** 빼기로 했지만 코스 관리에 남아 있는 코스(이름, 박·일을 붙인 이름) */ gone: Array<[string, string]>; onRemove: (name: string) => void; onShow: (name: string) => void;
}> = ({ data, rows, tier, onTier, picked, onPicked, onOpen, onApply, onRules, linked, onLinks, gone, onRemove, onShow }) => {
    const [filter, setFilter] = useState<Filter>('all');
    const [query, setQuery] = useState('');
    const shown = useMemo(() => rows.filter((row) => inFilter(row, filter) && `${row.name} ${row.course.destination ?? ''}`.replace(/\s/g, '').includes(query.replace(/\s/g, ''))), [rows, filter, query]);
    // 원가를 다시 봐야 하는 상품은 한꺼번에 고르지 않는다(한 줄씩은 고를 수 있다)
    const pickable = shown.filter((row) => row.state === 'changed').map((row) => row.name);
    const all = pickable.length > 0 && pickable.every((name) => picked.includes(name));
    const pickedRows = rows.filter((row) => picked.includes(row.name));
    const { rules } = data;
    const count = (value: Filter) => rows.filter((row) => inFilter(row, value)).length;
    return (
        <>
            <div className="qc-basis">
                <span>환율 <b>{rules.rate}₮</b></span>
                <span>예약금 <b>{(rules.deposit / 10000).toLocaleString('ko-KR')}만원</b></span>
                <span>만원 단위 <b>{rules.round === 'up' ? '올림' : '반올림'}</b></span>
                <span>가이드 겸 기사 <b>2~{rules.soloMax}인</b></span>
                <span>고비·홉스골 <b>{rules.farDriver ? '기사 따로' : '다른 곳과 같게'}</b></span>
                <AdminTextButton size="sm" onClick={onRules}>기준 바꾸기</AdminTextButton>
                <span className="qc-linked">상품 관리 <b>{linked[0]}개 중 {linked[1]}개 연결</b></span>
                <AdminTextButton size="sm" onClick={onLinks}>연결 바꾸기</AdminTextButton>
            </div>
            {gone.map(([name, label]) => <AdminMessage key={name} tone="info" title={`빼기로 한 코스: ${label}`}>견적산출에서는 숨겼고 코스 관리에는 아직 있어요. <AdminTextButton size="sm" onClick={() => onRemove(name)}>코스 관리에서 지우기</AdminTextButton> <AdminTextButton size="sm" tone="assistive" onClick={() => onShow(name)}>다시 보이기</AdminTextButton></AdminMessage>)}
            <section className="qc-card">
                <div className="qc-tools">
                    <AdminSegmented label="등급" size="md" items={TIERS.map((t) => ({ value: t.id, label: t.label }))} value={tier} onChange={onTier} />
                    <AdminChipGroup label="상태" value={filter} onChange={setFilter} items={[
                        { value: 'all', label: '전체', count: rows.length }, { value: 'changed', label: '바뀌는 상품', count: count('changed') },
                        { value: 'same', label: '그대로', count: count('same') }, { value: 'check', label: '원가 확인', count: count('check') },
                    ]} />
                    <AdminSearch className="qc-search" value={query} onChange={setQuery} placeholder="상품 이름, 지역" aria-label="상품 찾기" />
                </div>
                {shown.length ? (
                    <AdminTable label="상품별 견적" className="qc-list">
                        <AdminThead><AdminTr>
                            <AdminTh className="qc-c-check"><AdminCheckbox aria-label="바뀌는 상품 모두 고르기" checked={all} indeterminate={!all && picked.length > 0} onChange={(on) => onPicked(on ? [...new Set([...picked, ...pickable])] : picked.filter((name) => !pickable.includes(name)))} /></AdminTh>
                            <AdminTh>상품</AdminTh><AdminTh align="right">마진</AdminTh>
                            {PAX.map((pax) => <AdminTh key={pax} align="right">{pax}인</AdminTh>)}
                            <AdminTh>상태</AdminTh><AdminTh className="qc-c-go"><span className="adm-ui-sr">열기</span></AdminTh>
                        </AdminTr></AdminThead>
                        <AdminTbody>
                            {shown.map((row) => (
                                <AdminTr key={row.name} selected={picked.includes(row.name)} className="is-clickable" onClick={(event) => { if (!(event.target as Element).closest('button, a, input, label')) onOpen(row.name); }}>
                                    <AdminTd className="qc-c-check"><AdminCheckbox aria-label={`${row.name} 고르기`} checked={picked.includes(row.name)} disabled={!canPick(row)} onChange={(on) => onPicked(on ? [...picked, row.name] : picked.filter((name) => name !== row.name))} /></AdminTd>
                                    <AdminTd className="qc-c-name"><b>{row.name}</b><small>{[row.course.destination, row.course.nights].filter(Boolean).join(' · ')}{row.shop?.length ? ` · 상품 관리 ${row.shop.length}개` : ''}</small></AdminTd>
                                    <AdminTd align="right" nowrap className="qc-c-margin">{rateRange(data, row, tier)}</AdminTd>
                                    {tier === 'economy' && row.product?.fullOnly
                                        ? <AdminTd colSpan={PAX.length} align="center" className="qc-c-only">풀패키지 전용 상품이라 실속은 계산하지 않아요</AdminTd>
                                        : PAX.map((pax, i) => <AdminTd key={pax} align="right"><PriceCell now={row.now[tier][i]} next={row.next[tier][i]} /></AdminTd>)}
                                    <AdminTd nowrap><AdminBadge tone={STATE[row.state].tone}>{stateLabel(row, tier)}</AdminBadge></AdminTd>
                                    <AdminTd className="qc-c-go"><IconChevronRight /></AdminTd>
                                </AdminTr>
                            ))}
                        </AdminTbody>
                    </AdminTable>
                ) : <AdminEmpty title="맞는 상품이 없어요" description="다른 낱말이나 상태로 찾아 보세요." />}
                <p className="qc-note">1인 금액, 만원 단위예요. 큰 숫자가 새 금액이고 ▲▼는 지금 코스 관리 금액과의 차이예요.</p>
            </section>
            {pickedRows.length > 0 && (
                <div className="qc-bar" role="region" aria-label="고른 상품">
                    <span><b>{pickedRows.length}개 상품</b> 상품 관리 {pickedRows.reduce((sum, row) => sum + (row.shop?.filter((entry) => entry.changes > 0).length ?? 0), 0)}개도 함께 바뀌어요</span>
                    <AdminButton variant="weak" onClick={() => onPicked([])}>고르기 취소</AdminButton>
                    <AdminButton variant="primary" onClick={onApply}>바뀌는 금액 보기</AdminButton>
                </div>
            )}
        </>
    );
};
