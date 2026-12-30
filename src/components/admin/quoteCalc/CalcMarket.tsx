import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdminBadge, AdminButton, AdminChipGroup, AdminEmpty, AdminError, AdminIconButton, AdminLoading, AdminMessage, AdminSegmented, AdminSelect, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTh, AdminThead, AdminTr, IconPencil, IconPlus, IconRefresh } from '../ui';
import { adminNotify } from '../ui/adminFeedback';
import type { CourseLibrary } from '../courseLibrary';
import { EnteredOn, NumberInput } from './CalcParts';
import { CalcFit } from './CalcFit';
import { MarketOfferDialog } from './MarketOfferDialog';
import { EVERY, MARKET_PAX, PRICE_KEYS, dueOffers, isAuto, marketGroups, offerIssue, removeOffer, saveOffer, wonOf, type MarketData, type MarketGroup, type MarketOffer } from './market';
import { readMarket, refreshMarket, saveMarket } from './marketStore';
import { NEAR, TIERS, man, nameWithDays, todayInKorea, type CalcRow, type QuoteCalcData } from './quoteCalc';

type Filter = 'all' | 'high' | 'near' | 'low' | 'look';
const KIND = { private: '단독투어', join: '조인투어', unknown: '단독 여부 확인 안 됨' } as const;
const STANCE = { high: { label: '우리가 높음', tone: 'warn' }, near: { label: '비슷함', tone: 'neutral' }, low: { label: '우리가 낮음', tone: 'info' } } as const;
const shortDay = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일`;
/** 고른 인원의 금액이 없을 때 대신 보여 줄, 그 상품에 적힌 금액 */
const otherPrices = (offer: MarketOffer, data: MarketData) => PRICE_KEYS.filter((key) => offer.prices[key]).map((key) => { const value = wonOf(offer, data, offer.prices[key]); return `${key === 'any' ? '인원 표시 없음' : `${key}인`} ${value === null ? `$${offer.prices[key]}` : man(value)}${offer.about ? '부터' : ''}`; }).join(', ');
const newOffer = (course: string): MarketOffer => ({ id: `m${Date.now().toString(36)}`, seller: '', title: '', url: '', course, tier: 'economy', kind: 'private', money: 'KRW', prices: {}, checkedAt: todayInKorea() });

/** 타사 비교 — 다른 여행사의 비슷한 상품 금액을 우리 금액과 견주고, 정한 날마다 다시 읽는다 */
export const CalcMarket: React.FC<{ calc: QuoteCalcData; rows: CalcRow[]; onCalc: (data: QuoteCalcData) => void; onOpen: (name: string) => void; courses: CourseLibrary; onRemove: (name: string) => void }> = ({ calc, rows, onCalc, onOpen, courses, onRemove }) => {
    const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
    const [record, setRecord] = useState<{ data: MarketData; version: string } | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState<'' | 'save' | 'refresh'>('');
    const [mode, setMode] = useState<'fit' | 'offers'>('fit');
    const [unfolded, setUnfolded] = useState<string[]>([]);
    const [pax, setPax] = useState('4');
    const [filter, setFilter] = useState<Filter>('all');
    const [editing, setEditing] = useState<MarketOffer | null>(null);
    const asked = useRef(false);
    const today = todayInKorea();

    const refresh = async (ids?: string[], quiet = false) => {
        setBusy('refresh');
        try {
            const next = await refreshMarket(ids);
            setRecord(next);
            const tried = next.data.offers.filter((offer) => isAuto(offer) && offer.triedAt === today && (!ids || ids.includes(offer.id))), read = tried.filter((offer) => offer.result === 'read').length;
            adminNotify(read === tried.length ? `타사 금액 ${read}개를 다시 확인했어요.` : `${tried.length}개 중 ${read}개를 다시 확인했어요. 나머지는 ‘확인할 것’에 있어요.`);
        } catch (reason) { adminNotify(`${quiet ? '날짜가 지난 타사 금액을 다시 읽지 못했어요. ' : ''}${reason instanceof Error ? reason.message : ''}`, 'error'); }
        finally { setBusy(''); }
    };
    const load = async () => {
        setState('loading');
        try {
            const next = await readMarket();
            setRecord(next); setState('ready');
            // 정한 날이 지난 금액은 이 화면을 열 때 저절로 다시 읽는다
            const due = dueOffers(next.data, today);
            if (due.length && !asked.current) { asked.current = true; void refresh(due.map((offer) => offer.id), true); }
        } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); setState('error'); }
    };
    useEffect(() => { void load(); }, []);
    const save = async (data: MarketData) => {
        if (!record || busy) return false;
        setBusy('save');
        try { setRecord(await saveMarket(data, record.version)); return true; }
        catch (reason) { adminNotify(reason instanceof Error ? reason.message : '저장하지 못했습니다.', 'error'); return false; }
        finally { setBusy(''); }
    };

    const data = record?.data;
    const groups = useMemo(() => (data ? marketGroups(data, rows, Number(pax), calc.rules.fit?.near) : []), [data, rows, pax, calc.rules.fit?.near]);
    if (state === 'error') return <AdminError reason={error} onRetry={() => { void load(); }} />;
    if (state === 'loading' || !data) return <AdminLoading label="타사 금액을 불러오는 중…" />;

    const look = (group: MarketGroup) => group.lines.some(({ offer }) => offerIssue(offer, data, today));
    const inFilter = (group: MarketGroup, value: Filter) => value === 'all' || (value === 'look' ? look(group) : group.stance === value);
    const shown = groups.filter((group) => inFilter(group, filter));
    const count = (value: Filter) => groups.filter((group) => inFilter(group, value)).length;
    const missing = rows.filter((row) => !groups.some((group) => group.row === row));
    const sellers = new Set(data.offers.map((offer) => offer.seller)).size, auto = data.offers.filter(isAuto).length;
    const orphans = data.offers.filter((offer) => !rows.some((row) => row.name === offer.course));
    const dollars = data.offers.some((offer) => offer.money === 'USD');
    const near = Math.round((calc.rules.fit?.near ?? NEAR) * 100);
    const tabs = <AdminSegmented label="타사 비교 보기" size="md" value={mode} onChange={setMode} items={[{ value: 'fit', label: '마진 맞추기' }, { value: 'offers', label: '타사 금액' }]} />;
    if (mode === 'fit') return <><div className="qc-mode">{tabs}</div><CalcFit calc={calc} market={data} rows={rows} onCalc={onCalc} onOpen={onOpen} courses={courses} onRemove={onRemove} /></>;
    return (
        <>
            <div className="qc-mode">{tabs}</div>
            <div className="qc-basis">
                <span>여행사 <b>{sellers}곳</b></span><span>상품 <b>{data.offers.length}개</b></span>
                <span>자동으로 다시 읽기 <b>{auto}개</b></span>
                <span className="qc-every">다시 확인 <AdminSelect aria-label="다시 확인하는 때" value={String(data.every)} options={EVERY} disabled={!!busy} onChange={(value) => { void save({ ...data, every: Number(value) }); }} /></span>
                {dollars && <span className="qc-every">1달러 <NumberInput label="1달러 값" value={data.usd} unit="원" decimal min={1} max={10000} placeholder="환율" onCommit={(usd) => { void save({ ...data, usd, usdDate: today }); }} /><EnteredOn label="달러 환율" date={data.usdDate} onChange={(usdDate) => { void save({ ...data, usdDate: usdDate || undefined }); }} /></span>}
                <div className="qc-market-do">
                    <AdminButton variant="weak" leading={<IconRefresh />} loading={busy === 'refresh'} disabled={!auto || busy === 'save'} onClick={() => { void refresh(); }}>지금 다시 확인</AdminButton>
                    <AdminButton variant="secondary" leading={<IconPlus />} disabled={!!busy} onClick={() => setEditing(newOffer(''))}>타사 상품 추가</AdminButton>
                </div>
            </div>
            {orphans.length > 0 && <AdminMessage tone="cautionary" title="우리 코스를 다시 골라야 하는 타사 상품이 있어요">{orphans.map((offer) => <AdminButton key={offer.id} size="sm" variant="weak" onClick={() => setEditing(offer)}>{offer.seller} {offer.title}</AdminButton>)}</AdminMessage>}
            <section className="qc-card">
                <div className="qc-tools">
                    <AdminSegmented label="인원" size="md" value={pax} onChange={setPax} items={MARKET_PAX.map((n) => ({ value: String(n), label: `${n}인` }))} />
                    <AdminChipGroup label="비교 결과" value={filter} onChange={setFilter} items={[
                        { value: 'all', label: '전체', count: groups.length }, { value: 'high', label: '우리가 높음', count: count('high') }, { value: 'near', label: '비슷함', count: count('near') },
                        { value: 'low', label: '우리가 낮음', count: count('low') }, { value: 'look', label: '확인할 것', count: count('look') },
                    ]} />
                </div>
                {shown.length ? <AdminTable label="타사 비교" className="qc-list qc-market" cardOff>
                    <AdminThead><AdminTr><AdminTh>상품</AdminTh><AdminTh align="right">{pax}인 1인 금액</AdminTh><AdminTh align="right">우리와 차이</AdminTh><AdminTh>확인한 날</AdminTh><AdminTh><span className="adm-ui-sr">고치기</span></AdminTh></AdminTr></AdminThead>
                    {shown.map(({ row, ours, lines, middle, range, gap, stance }) => { const open = unfolded.includes(row.name); return <AdminTbody key={row.name}>
                        <AdminTr className="qc-mine is-clickable" onClick={() => onOpen(row.name)}>
                            <AdminTd className="qc-c-name"><b>{nameWithDays(row.name, row.course)}</b><small>우리 상품{row.course.destination ? ` · ${row.course.destination}` : ''}{middle && range ? ` · 타사 가운데 값 ${man(middle)}, ${man(range[0])}~${man(range[1])}` : ''}</small></AdminTd>
                            <AdminTd align="right" nowrap>{TIERS.map(({ id, label }) => (ours[id] ? <span key={id} className="qc-ours"><small>{label}</small><b>{man(ours[id]!)}</b></span> : null))}</AdminTd>
                            <AdminTd align="right" nowrap>{gap === null ? null : <span className="qc-price"><b>{gap > 0 ? '+' : gap < 0 ? '−' : ''}{Math.abs(Math.round(gap * 100))}%</b></span>}</AdminTd>
                            <AdminTd nowrap>{stance ? <AdminBadge tone={STANCE[stance].tone}>{STANCE[stance].label}</AdminBadge> : <AdminBadge>{pax}인 금액 없음</AdminBadge>}</AdminTd>
                            <AdminTd align="right" nowrap><AdminTextButton size="sm" aria-expanded={open} onClick={(event) => { event.stopPropagation(); setUnfolded(open ? unfolded.filter((name) => name !== row.name) : [...unfolded, row.name]); }}>{open ? '접기' : `타사 ${lines.length}개 보기`}</AdminTextButton></AdminTd>
                        </AdminTr>
                        {open && lines.map(({ offer, price, diff, moved }) => {
                            const issue = offerIssue(offer, data, today);
                            return <AdminTr key={offer.id}>
                                <AdminTd className="qc-theirs"><span>{offer.seller}</span>{offer.url ? <a href={offer.url} target="_blank" rel="noopener noreferrer">{offer.title}</a> : offer.title}<small>{[KIND[offer.kind], offer.tier === 'full' ? '풀패키지와 비교' : '실속과 비교', offer.note].filter(Boolean).join(' · ')}</small></AdminTd>
                                <AdminTd align="right">{price === null ? <small className="qc-others">{otherPrices(offer, data)}</small> : <span className="qc-price"><b>{man(price)}{offer.about ? '부터' : ''}</b>{moved !== null && <small>{moved > 0 ? '▲' : '▼'} {man(Math.abs(moved))}</small>}</span>}</AdminTd>
                                <AdminTd align="right" nowrap>{diff === null ? null : diff === 0 ? '같음' : `${diff > 0 ? '+' : '−'}${man(Math.abs(diff))}`}</AdminTd>
                                <AdminTd nowrap className="qc-day-seen">{shortDay(offer.checkedAt)}{issue ? <AdminBadge tone="warn">{issue}</AdminBadge> : <small>{isAuto(offer) ? '자동' : '직접 입력'}</small>}</AdminTd>
                                <AdminTd align="right"><AdminIconButton size="sm" label={`${offer.seller} ${offer.title} 고치기`} icon={<IconPencil />} disabled={!!busy} onClick={() => setEditing(offer)} /></AdminTd>
                            </AdminTr>;
                        })}
                    </AdminTbody>; })}
                </AdminTable> : <AdminEmpty title={data.offers.length ? '맞는 상품이 없어요' : '아직 넣은 타사 상품이 없어요'} description={data.offers.length ? '다른 인원이나 결과로 찾아 보세요.' : '비슷한 상품의 주소와 금액을 넣으면 우리 금액과 바로 견줄 수 있어요.'} />}
                <p className="qc-note">1인 금액, 만원 단위이고 항공권은 뺀 금액이에요. 우리 금액은 새로 계산한 견적이에요. +는 우리가 더 비싼 금액이고, 가운데 값에서 {near}% 안이면 비슷함으로 봐요.</p>
            </section>
            {missing.length > 0 && <section className="qc-card qc-pad">
                <h3 className="qc-h3 is-bare">아직 견줄 상품이 없는 우리 상품<small>{missing.length}개. 누르면 타사 상품을 넣을 수 있어요</small></h3>
                <div className="qc-missing">{missing.map((row) => <AdminButton key={row.name} size="sm" variant="weak" disabled={!!busy} onClick={() => setEditing(newOffer(row.name))}>{nameWithDays(row.name, row.course)}</AdminButton>)}</div>
            </section>}
            {editing && <MarketOfferDialog offer={editing} known={data.offers.some((offer) => offer.id === editing.id)} rows={rows} saving={busy === 'save'} onClose={() => setEditing(null)}
                onSave={async (offer) => { if (await save(saveOffer(data, offer))) { setEditing(null); adminNotify('타사 상품을 저장했어요.'); } }}
                onDelete={async () => { if (await save(removeOffer(data, editing.id))) { setEditing(null); adminNotify('타사 상품을 지웠어요.'); } }} />}
        </>
    );
};
