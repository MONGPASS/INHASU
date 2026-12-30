import React from 'react';
import { AdminBadge, AdminButton, AdminEmpty, AdminField, AdminMessage, AdminSegmented, AdminSelect, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTh, AdminThead, AdminTr, IconChevronLeft } from '../ui';
import { NumberInput, RouteInput, comma, tugrik } from './CalcParts';
import { PAX, TIERS, carFor, fuelCost, isFuel, isOnePersonOnly, lineAmount, roomsOf, routeKm, man, marginOf, marginRule, multiplyByPax, opsFor, opsTotal, priceSteps, setLineUnit, setOpsUnit, type CalcRow, type CostSheet, type FuelPlan, type PriceStep, type QuoteCalcData, type Tier } from './quoteCalc';

const PART_ORDER = ['숙박', '식사', '입장', '활동', '이동'];

/** 총액이 무엇으로 이루어지는지 한 줄 막대로 */
const Composition: React.FC<{ step: PriceStep }> = ({ step }) => {
    const parts = [...PART_ORDER.map((cat) => ({ label: cat, value: step.parts.find((p) => p.cat === cat)?.amount ?? 0 })), { label: '운영비', value: step.ops }, { label: '마진', value: step.margin }].filter((p) => p.value > 0);
    const starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + p.value, 0));
    return (
        <div className="qc-comp">
            <svg viewBox="0 0 1000 24" preserveAspectRatio="none" role="img" aria-label={parts.map((p) => `${p.label} ${Math.round(p.value / step.total * 100)}%`).join(', ')}>
                {parts.map((p, i) => <rect key={p.label} className={`qc-fill is-${PART_ORDER.indexOf(p.label) >= 0 ? PART_ORDER.indexOf(p.label) : p.label === '마진' ? 'gain' : 'ops'}`} x={starts[i] / step.total * 1000} y="0" width={Math.max(0, p.value / step.total * 1000 - 3)} height="24" />)}
            </svg>
            <ul>{parts.map((p) => <li key={p.label}><i className={`qc-dot is-${PART_ORDER.indexOf(p.label) >= 0 ? PART_ORDER.indexOf(p.label) : p.label === '마진' ? 'gain' : 'ops'}`} aria-hidden="true" />{p.label} <b>{Math.round(p.value / step.total * 100)}%</b></li>)}</ul>
        </div>
    );
};

/** 상품 하나의 계산 과정과 원가 고치기 */
export const CalcDetail: React.FC<{
    data: QuoteCalcData; row: CalcRow; rows: CalcRow[]; tier: Tier; onTier: (tier: Tier) => void; pax: number; onPax: (pax: number) => void;
    onBack: () => void; onSheet: (key: string, sheet: CostSheet) => void; onProduct: (patch: Record<string, unknown>) => void; onApply: () => void; onFuel: (patch: Partial<FuelPlan>) => void;
}> = ({ data, row, rows, tier, onTier, pax, onPax, onBack, onSheet, onProduct, onApply, onFuel }) => {
    const product = row.product;
    const steps = priceSteps(data, row.name, tier);
    const index = PAX.indexOf(pax as (typeof PAX)[number]);
    const step = steps?.[index];
    const sheet = product?.sheet ? data.sheets[product.sheet] : undefined;
    const sharing = product?.sheet ? Object.keys(data.products).filter((name) => name !== row.name && data.products[name].sheet === product.sheet) : [];
    const head = (
        <header className="qc-dhead">
            <AdminTextButton tone="assistive" size="sm" leading={<IconChevronLeft />} onClick={onBack}>상품별 견적</AdminTextButton>
            <div className="qc-dhead-row">
                <div><h2>{row.name}</h2><p>{[row.course.destination, row.course.nights].filter(Boolean).join(' · ')}</p></div>
                <div className="qc-dhead-tools">
                    <AdminSegmented label="등급" size="md" items={TIERS.map((t) => ({ value: t.id, label: t.label }))} value={tier} onChange={onTier} />
                    <AdminSegmented label="인원" size="md" items={PAX.map((n) => ({ value: String(n), label: `${n}인` }))} value={String(pax)} onChange={(value) => onPax(Number(value))} />
                    <AdminButton variant="primary" disabled={!row.changes} onClick={onApply}>코스 관리에 반영</AdminButton>
                </div>
            </div>
        </header>
    );
    if (!sheet || !product) {
        const sources = rows.filter((other) => other.product?.sheet && other.name !== row.name);
        return <>{head}<section className="qc-card qc-pad"><AdminEmpty title="아직 원가가 없어요" description="비슷한 상품의 원가를 가져와 고치면 바로 계산돼요. 지금 금액은 그대로 있어요."
            action={<AdminSelect className="qc-copy" aria-label="원가를 가져올 상품" value="" placeholder="비슷한 상품에서 원가 가져오기" options={sources.map((other) => ({ value: other.name, label: other.name }))}
                onChange={(name) => {
                    const from = data.products[name], key = `own_${row.name}`;
                    onSheet(key, { ...structuredClone(data.sheets[from.sheet!]), title: row.name });
                    onProduct({ sheet: key, margin: product?.margin ?? from.margin, far: product?.far ?? from.far });
                }} />} /></section></>;
    }
    if (!steps || !step) return <>{head}<section className="qc-card qc-pad"><AdminEmpty title="풀패키지 전용 상품이에요" description="위에서 풀패키지를 고르면 계산 과정이 보여요." /></section></>;

    const rate = marginOf(data, product), rule = marginRule(data, product);
    const now = row.now[tier][index], diff = step.price - (now ?? 0);
    const { band, items: ops } = opsFor(data, product, sheet, pax);
    const lodging = (line: CostSheet['lines'][number]) => { const rooms = roomsOf(line, pax); return !rooms ? '' : /게르/.test(line.name) ? ` · 1인 단가 × ${pax}명, 게르 ${rooms}동` : ` · 방 ${rooms}개`; };
    const fuel = data.fuel, key = product.sheet!, way = routeKm(fuel, key), car = fuel && carFor(fuel, key, pax), byDistance = fuelCost(fuel, key, car);
    const setTotal = (i: number, patch: Partial<CostSheet['ops']['solo'][number]>) => onSheet(key, { ...sheet, ops: { ...sheet.ops, [band]: sheet.ops[band].map((it, k) => (k === i ? { ...it, ...patch } : it)) } });
    const days = [...new Set(sheet.lines.map((line) => line.d))].sort((a, b) => a - b);
    const lines: Array<{ label: string; value: (s: PriceStep) => React.ReactNode; strong?: boolean }> = [
        { label: '여행 원가', value: (s) => tugrik(s.travel) }, { label: '운영비', value: (s) => tugrik(s.ops) }, { label: `마진 ${Math.round(rate * 1000) / 10}%`, value: (s) => tugrik(s.margin) },
        { label: '총액', value: (s) => tugrik(s.total) }, { label: '1인 계산', value: (s) => `${comma(s.each)}원` }, { label: '새 판매가', value: (s) => `${man(s.price)}만원`, strong: true },
    ];
    return (
        <>
            {head}
            {product.note && <AdminMessage tone="cautionary" title="원가를 확인해 주세요">{product.note} {product.hold && <AdminTextButton size="sm" onClick={() => onProduct({ hold: false, note: undefined })}>원가를 다 고쳤어요</AdminTextButton>}</AdminMessage>}
            {product.keepNow && <AdminMessage tone="info">지금 금액을 그대로 두기로 한 상품이에요. <AdminTextButton size="sm" onClick={() => onProduct({ keepNow: undefined })}>새 금액 쓰기</AdminTextButton></AdminMessage>}
            <section className="qc-card qc-formula" aria-label="계산 과정">
                <div className="qc-flow">
                    <div><span>여행 원가</span><b>{tugrik(step.travel)}</b></div><i>+</i>
                    <div><span>운영비 <small>{step.solo ? '가이드 겸 기사' : '가이드, 기사 따로'}</small></span><b>{tugrik(step.ops)}</b></div><i>+</i>
                    <div><span>마진 {Math.round(rate * 1000) / 10}%</span><b>{tugrik(step.margin)}</b></div><i>÷</i>
                    <div><span>환율</span><b>{data.rules.rate}</b></div><i>÷</i>
                    <div><span>인원</span><b>{pax}명</b></div><i>=</i>
                    <div className="is-result"><span>1인 판매가 {step.fixed && <small>승인가</small>}</span><b>{man(step.price)}<em>만원</em></b>
                        <small>{!now ? '지금 금액 없음' : diff ? `지금 ${man(now)}만원보다 ${man(Math.abs(diff))}만원 ${diff > 0 ? '올라요' : '내려요'}` : '지금 금액과 같아요'}</small></div>
                </div>
                <Composition step={step} />
            </section>
            {step.fixed && step.calculated !== step.price && <AdminMessage tone="info">승인한 판매가 {man(step.price)}만원을 먼저 써요. 규칙으로 계산하면 {man(step.calculated)}만원이에요. <AdminTextButton size="sm" onClick={() => onProduct({ fixed: { ...product.fixed, [tier]: undefined } })}>승인가 대신 계산한 금액 쓰기</AdminTextButton></AdminMessage>}
            <div className="qc-two">
                <div className="qc-stack">
                    <section className="qc-card">
                        <h3 className="qc-h3">인원별로 보기</h3>
                        <AdminTable label="인원별 계산" className="qc-steps" cardOff>
                            <AdminThead><AdminTr><AdminTh>항목</AdminTh>{steps.map((s) => <AdminTh key={s.pax} align="right" className={s.pax === pax ? 'is-now' : ''}>{s.pax}인</AdminTh>)}</AdminTr></AdminThead>
                            <AdminTbody>
                                {lines.map((line) => <AdminTr key={line.label} className={line.strong ? 'is-strong' : ''}><AdminTd nowrap>{line.label}</AdminTd>{steps.map((s) => <AdminTd key={s.pax} align="right" nowrap className={s.pax === pax ? 'is-now' : ''}>{line.value(s)}</AdminTd>)}</AdminTr>)}
                                <AdminTr><AdminTd nowrap>지금 판매가</AdminTd>{PAX.map((n, i) => <AdminTd key={n} align="right" nowrap className={n === pax ? 'is-now' : ''}>{row.now[tier][i] ? `${man(row.now[tier][i]!)}만원` : '없음'}</AdminTd>)}</AdminTr>
                            </AdminTbody>
                        </AdminTable>
                    </section>
                    <section className="qc-card">
                        <h3 className="qc-h3">일자별 원가 <small>{TIERS.find((t) => t.id === tier)!.label} · {pax}인 기준. 단가를 고치면 바로 다시 계산돼요.</small></h3>
                        {sharing.length > 0 && <p className="qc-note">이 원가는 {sharing.join(', ')}도 함께 써요.</p>}
                        {days.map((day) => {
                            const items = sheet.lines.map((line, i) => ({ line, i })).filter(({ line }) => line.d === day && line[tier]);
                            return <div key={day} className="qc-day">
                                <div className="qc-day-head"><b>{day}일차</b><span>{[...new Set(items.map(({ line }) => line.place))].join(' · ')}</span><em>{comma(items.reduce((sum, { line }) => sum + lineAmount(line, tier, index), 0))}₮</em></div>
                                {items.map(({ line, i }) => {
                                    const cell = line[tier]!;
                                    return <div key={i} className="qc-line"><AdminBadge outlined>{line.cat}</AdminBadge><span>{line.name}<small>{line.place}{lodging(line)}</small>{isOnePersonOnly(line, tier) && <AdminTextButton size="sm" onClick={() => onSheet(product.sheet!, multiplyByPax(sheet, i, tier))}>인원수 곱하기</AdminTextButton>}</span>
                                        {cell.unit == null ? <span className="qc-nounit">단가 없음</span> : <NumberInput label={`${day}일차 ${line.place} ${line.name} 단가`} value={cell.unit} unit="₮" changed={cell.unit !== cell.base} onCommit={(unit) => onSheet(product.sheet!, setLineUnit(sheet, i, tier, unit))} />}
                                        <em>{comma(lineAmount(line, tier, index))}₮</em></div>;
                                })}
                            </div>;
                        })}
                    </section>
                </div>
                <aside className="qc-stack">
                    <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">마진율</h3>
                        <NumberInput label="이 상품의 마진율" value={Math.round(rate * 1000) / 10} unit="%" decimal max={99} changed={product.marginRate !== undefined} onCommit={(value) => onProduct({ marginRate: value / 100 })} />
                        <p className="qc-help">{rule?.label} 기준 {Math.round((rule?.rate ?? 0) * 100)}%{product.marginGuess ? '. 표에 없는 유형이라 가까운 것을 붙였어요.' : ''}</p>
                        {product.marginRate !== undefined && <AdminTextButton size="sm" onClick={() => onProduct({ marginRate: undefined })}>기준대로 되돌리기</AdminTextButton>}
                    </section>
                    <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">운영비 <small>{band === 'solo' ? '가이드 겸 기사' : '가이드, 기사 따로'}</small></h3>
                        <AdminSelect aria-label="가이드가 운전까지 하는 인원" value={product.soloMax === undefined ? '' : String(product.soloMax)} placeholder="기사: 계산 규칙대로" options={[{ value: '1', label: '기사: 늘 따로' }, ...PAX.slice(1).map((n) => ({ value: String(n), label: `기사: ${n}인까지 가이드가 겸함` }))]}
                            onChange={(value) => onProduct({ soloMax: value ? Number(value) : undefined })} />
                        {product.soloMax !== undefined && <AdminTextButton size="sm" onClick={() => onProduct({ soloMax: undefined })}>계산 규칙대로 되돌리기</AdminTextButton>}
                        <div className="qc-ops">
                            {ops.map((item, i) => <div key={i} className="qc-op"><span>{item.name}{item.name === '생수' && item.unit && data.rules.staff?.sWater != null ? ` ${Math.round(item.total / item.base!)}병` : ''}<em>{comma(opsTotal(item))}₮</em></span>
                                {item.unit ? <NumberInput label={`${item.name} 단가`} value={item.unit} unit="₮" changed={item.own} onCommit={(unit) => onSheet(product.sheet!, setOpsUnit(sheet, band, i, item, unit))} />
                                    : <NumberInput label={`${item.name} 금액`} value={item.total} unit="₮" changed={item.own} onCommit={(total) => setTotal(i, isFuel(item) ? { total, own: true } : { total })} />}
                                {isFuel(item) && item.own && byDistance != null && <AdminTextButton size="sm" onClick={() => setTotal(i, { own: undefined })}>거리로 계산한 {comma(byDistance)}₮ 쓰기</AdminTextButton>}</div>)}
                        </div>
                        <p className="qc-help">여기서 고치면 이 원가를 쓰는 상품만 바뀌어요. 모든 상품은 ‘계산 규칙’과 ‘유류비’에서 고쳐요.</p>
                        <p className="qc-total"><span>합계</span><b>{comma(step.ops)}₮</b></p>
                    </section>
                    {fuel && <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">이동 경로 <small>{way.missing.length || !way.legs ? '유류비 계산에 써요' : `${comma(way.km)}km`}</small></h3>
                        <AdminField label="차종">{(id: string) => <AdminSelect id={id} value={fuel.car?.[key] ?? 'auto'} options={[{ value: 'auto', label: '인원에 맞춰 저절로' }, ...fuel.cars.map((c) => ({ value: c.id, label: c.label }))]}
                            onChange={(value) => { const next = { ...fuel.car }; if (value === 'auto') delete next[key]; else next[key] = value; onFuel({ car: next }); }} />}</AdminField>
                        <div className="qc-route">{Array.from({ length: sheet.days }, (_, i) => <label key={i}><span>{i + 1}일차</span><RouteInput label={`${i + 1}일차 지나는 곳`} value={fuel.routes[key]?.[i] ?? []}
                            onCommit={(stops) => onFuel({ routes: { ...fuel.routes, [key]: Array.from({ length: sheet.days }, (__, d) => (d === i ? stops : fuel.routes[key]?.[d] ?? [])) } })} /></label>)}</div>
                        <p className="qc-help">지나는 순서대로 쉼표로 적어요.{way.missing.length > 0 ? ` 거리를 모르는 구간: ${way.missing.map((leg) => leg.replace('|', ' ↔ ')).join(', ')}` : ''}{!car?.liters && way.legs > 0 ? ` ${car?.label ?? '차종'} 연비도 필요해요.` : ''}</p>
                    </section>}
                    <p className="qc-help">원가 출처: 2027 견적서 {sheet.source}</p>
                </aside>
            </div>
        </>
    );
};
