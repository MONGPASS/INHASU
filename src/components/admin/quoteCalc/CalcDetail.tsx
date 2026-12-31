import React from 'react';
import { AdminBadge, AdminButton, AdminEmpty, AdminField, AdminMessage, AdminSegmented, AdminSelect, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTh, AdminThead, AdminTr, IconChevronLeft } from '../ui';
import { rowDiffers } from './shopPrices';
import { NumberInput, comma, tugrik } from './CalcParts';
import { MARGIN_LENGTHS, PAX, TIERS, carFor, fuelCost, isExtra, isFuel, isOnePersonOnly, lineAmount, roomsOf, man, multiplyByPax, opsFor, opsTotal, priceSteps, setLineUnit, setOpsUnit, type CalcRow, type CostSheet, type PriceStep, type QuoteCalcData, type Tier } from './quoteCalc';

const PART_ORDER = ['숙박', '식사', '입장', '활동', '이동'];

/** 총액이 무엇으로 이루어지는지 한 줄 막대로 */
const Composition: React.FC<{ step: PriceStep }> = ({ step }) => {
    const parts = [...PART_ORDER.map((cat) => ({ label: cat, value: step.parts.find((p) => p.cat === cat)?.amount ?? 0 })), { label: '인건비, 기타 비용', value: step.ops }, { label: '마진', value: step.margin }].filter((p) => p.value > 0);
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
    onBack: () => void; onSheet: (key: string, sheet: CostSheet) => void; onProduct: (patch: Record<string, unknown>) => void; onApply: () => void;
}> = ({ data, row, rows, tier, onTier, pax, onPax, onBack, onSheet, onProduct, onApply }) => {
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
                <div><h2>{row.name}</h2><p>{[row.course.destination, row.course.nights, row.shop?.length ? `상품 관리 ${row.shop.length}개 연결` : '상품 관리 연결 없음'].filter(Boolean).join(' · ')}</p></div>
                <div className="qc-dhead-tools">
                    <AdminSegmented label="등급" size="md" items={TIERS.map((t) => ({ value: t.id, label: t.label }))} value={tier} onChange={onTier} />
                    <AdminSegmented label="인원" size="md" items={PAX.map((n) => ({ value: String(n), label: `${n}인` }))} value={String(pax)} onChange={(value) => onPax(Number(value))} />
                    <AdminButton variant="primary" disabled={!rowDiffers(row)} onClick={onApply}>견적 반영하기</AdminButton>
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
                    onProduct({ sheet: key, trek: product?.trek ?? from.trek, far: product?.far ?? from.far });
                }} />} /></section></>;
    }
    if (!steps || !step) return <>{head}<section className="qc-card qc-pad"><AdminEmpty title="풀패키지 전용 상품이에요" description="위에서 풀패키지를 고르면 계산 과정이 보여요." /></section></>;

    const pct = (value: number) => Math.round(value * 1000) / 10;
    const length = MARGIN_LENGTHS.find((l) => sheet.days - 1 <= l.to)!;
    const now = row.now[tier][index], diff = step.price - (now ?? 0);
    const { band, items: ops } = opsFor(data, product, sheet, pax);
    const lodging = (line: CostSheet['lines'][number]) => { const rooms = roomsOf(line, pax); return !rooms ? '' : /게르/.test(line.name) ? ` · 1인 단가 × ${pax}명, 게르 ${rooms}동` : ` · 방 ${rooms}개`; };
    const fuel = data.fuel, key = product.sheet!, car = fuel && carFor(fuel, product, pax), byDistance = fuelCost(fuel, product, pax);
    const setTotal = (i: number, patch: Partial<CostSheet['ops']['solo'][number]>) => onSheet(key, { ...sheet, ops: { ...sheet.ops, [band]: sheet.ops[band].map((it, k) => (k === i ? { ...it, ...patch } : it)) } });
    const days = [...new Set(sheet.lines.map((line) => line.d))].sort((a, b) => a - b);
    const lines: Array<{ label: string; value: (s: PriceStep) => React.ReactNode; strong?: boolean }> = [
        { label: '여행 원가', value: (s) => tugrik(s.travel) }, { label: '인건비, 기타 비용', value: (s) => tugrik(s.ops) }, { label: '마진율', value: (s) => `${pct(s.rate)}%` }, { label: '마진', value: (s) => <>{tugrik(s.margin)}{s.capped && <small>상한</small>}{s.leveled && <small>인원 고르게</small>}</> }, ...(data.rules.reserve ? [{ label: '예비비', value: (s: PriceStep) => tugrik(s.reserve) }] : []),
        { label: '총액', value: (s) => tugrik(s.total) }, { label: '1인 계산', value: (s) => `${comma(s.each)}원` }, { label: '새 판매가', value: (s) => <>{man(s.price)}만원{s.limited && <small>{s.limited === 'held' ? '바꾸기 전 금액' : s.limited === 'lift' ? '타사에 맞춰 올림' : '인상 상한'}</small>}</>, strong: true },
    ];
    return (
        <>
            {head}
            {product.note && <AdminMessage tone="cautionary" title="원가를 확인해 주세요">{product.note} {product.hold && <AdminTextButton size="sm" onClick={() => onProduct({ hold: false, note: undefined })}>원가를 다 고쳤어요</AdminTextButton>}</AdminMessage>}
            {product.guess && <AdminMessage tone="cautionary" title="원가를 어림한 상품이에요">{sheet.source}. 실제 견적서 원가로 고치면 다시 계산돼요. <AdminTextButton size="sm" onClick={() => onProduct({ guess: undefined })}>원가를 다 고쳤어요</AdminTextButton></AdminMessage>}
            {product.keepNow && <AdminMessage tone="info">지금 금액을 그대로 두기로 한 상품이에요. <AdminTextButton size="sm" onClick={() => onProduct({ keepNow: undefined })}>새 금액 쓰기</AdminTextButton></AdminMessage>}
            <section className="qc-card qc-formula" aria-label="계산 과정">
                <div className="qc-flow">
                    <div><span>여행 원가</span><b>{tugrik(step.travel)}</b></div><i>+</i>
                    <div><span>인건비, 기타 비용 <small>{step.solo ? '가이드 겸 기사' : '가이드, 기사 따로'}</small></span><b>{tugrik(step.ops)}</b></div><i>+</i>
                    <div><span>마진 {pct(step.rate)}% {step.limited ? <small>{step.limited === 'held' ? '바꾸기 전 금액 유지' : step.limited === 'lift' ? '타사에 맞춰 올림' : '인상 상한 적용'}</small> : step.capped ? <small>상한 적용</small> : step.leveled && <small>인원 고르게</small>}</span><b>{tugrik(step.margin)}</b></div>{step.reserve > 0 && <><i>+</i><div><span>예비비</span><b>{tugrik(step.reserve)}</b></div></>}<i>÷</i>
                    <div><span>환율</span><b>{data.rules.rate}</b></div><i>÷</i>
                    <div><span>인원</span><b>{pax}명</b></div><i>=</i>
                    <div className="is-result"><span>1인 판매가</span><b>{man(step.price)}<em>만원</em></b>
                        <small>{!now ? '지금 금액 없음' : diff ? `지금 ${man(now)}만원보다 ${man(Math.abs(diff))}만원 ${diff > 0 ? '올라요' : '내려요'}` : '지금 금액과 같아요'}</small></div>
                </div>
                <Composition step={step} />
            </section>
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
                        <NumberInput label="이 상품의 마진율" value={pct(step.rate)} unit="%" decimal max={99} changed={product.marginRate !== undefined} onCommit={(value) => onProduct({ marginRate: value / 100 })} />
                        <p className="qc-help">{step.limited && (step.limited === 'held' ? '계산하면 내려가서 바꾸기 전 금액을 지켰고, 그 금액에 맞춘 마진율이에요. ' : step.limited === 'lift' ? `타사보다 저렴하지 않게 ${pct(product.lift ?? 0)}% 더 올린 금액에 맞춘 마진율이에요. ` : '인상 상한에서 멈춘 금액에 맞춘 마진율이에요. ')}{step.leveled && '인원이 늘 때 1인 금액이 오르지 않도록 이웃 인원과 나눈 마진율이에요. '}{product.marginRate !== undefined ? '이 상품만 따로 정한 마진율이에요. 모든 인원에 쓰고 상한은 쓰지 않아요.' : `표에서 ${pax}인, ${length.label}(${length.note}) 마진율${product.shift ? `에 타사 가격에 맞춘 ${product.shift > 0 ? '+' : '−'}${pct(Math.abs(product.shift))}%p를 넣은 값` : ''}이에요.${step.capped ? ` 마진이 상한 ${tugrik(data.rules.margin.cap)}에서 멈췄어요.` : ''} 여기서 고치면 이 상품은 모든 인원에 같은 마진율을 써요.`}</p>
                        {(product.marginRate !== undefined || product.shift || product.lift) && <AdminTextButton size="sm" onClick={() => onProduct({ marginRate: undefined, shift: undefined, lift: undefined })}>마진율 표대로 되돌리기</AdminTextButton>}
                    </section>
                    <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">인건비와 기타 비용 <small>{band === 'solo' ? '가이드 겸 기사' : '가이드, 기사 따로'}</small></h3>
                        <AdminSelect aria-label="가이드가 운전까지 하는 인원" value={product.soloMax === undefined ? '' : String(product.soloMax)} placeholder="기사: 계산 규칙대로" options={[{ value: '1', label: '기사: 늘 따로' }, ...PAX.slice(1).map((n) => ({ value: String(n), label: `기사: ${n}인까지 가이드가 겸함` }))]}
                            onChange={(value) => onProduct({ soloMax: value ? Number(value) : undefined })} />
                        {product.soloMax !== undefined && <AdminTextButton size="sm" onClick={() => onProduct({ soloMax: undefined })}>계산 규칙대로 되돌리기</AdminTextButton>}
                        <div className="qc-ops">
                            {[{ title: '인건비', extra: false }, { title: '기타 비용', extra: true }].map(({ title, extra }) => <React.Fragment key={title}>
                                <h4>{title}<b>{comma(ops.filter((item) => isExtra(item) === extra).reduce((sum, item) => sum + opsTotal(item), 0))}₮</b></h4>
                                {ops.map((item, i) => isExtra(item) === extra && <div key={i} className="qc-op"><span>{item.name}{item.name === '생수' && item.unit && data.rules.staff?.sWater != null ? ` ${Math.round(item.total / item.base!)}병` : ''}<em>{comma(opsTotal(item))}₮</em></span>
                                {item.unit ? <NumberInput label={`${item.name} 단가`} value={item.unit} unit="₮" changed={item.own} onCommit={(unit) => onSheet(product.sheet!, setOpsUnit(sheet, band, i, item, unit))} />
                                    : <NumberInput label={`${item.name} 금액`} value={item.total} unit="₮" changed={item.own} onCommit={(total) => setTotal(i, isFuel(item) ? { total, own: true } : { total })} />}
                                {isFuel(item) && item.own && byDistance != null && <AdminTextButton size="sm" onClick={() => setTotal(i, { own: undefined })}>거리로 계산한 {comma(byDistance)}₮ 쓰기</AdminTextButton>}</div>)}
                            </React.Fragment>)}
                        </div>
                        <p className="qc-help">여기서 고치면 이 원가를 쓰는 상품만 바뀌어요. 모든 상품은 ‘계산 규칙’과 ‘유류비’에서 고쳐요.</p>
                        <p className="qc-total"><span>합계</span><b>{comma(step.ops)}₮</b></p>
                    </section>
                    {fuel && <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">이동거리 <small>공항에서 공항까지</small></h3>
                        <NumberInput label="이동거리" value={product.km ?? 0} unit="km" decimal max={20000} placeholder="거리" onCommit={(km) => onProduct({ km, kmNote: undefined })} />
                        <AdminField label="차종">{(id: string) => <AdminSelect id={id} value={product.car ?? 'auto'} options={[{ value: 'auto', label: '인원에 맞춰 저절로' }, ...fuel.cars.map((c) => ({ value: c.id, label: c.label }))]} onChange={(value) => onProduct({ car: value === 'auto' ? undefined : value })} />}</AdminField>
                        <p className="qc-help">{product.kmNote ? `${product.kmNote}. ` : ''}{!product.km ? '거리를 적기 전에는 상품에 적힌 유류비를 써요.' : !car?.liters ? `${car?.label ?? '차종'} 연비도 필요해요.` : `${car.label} 100km에 ${fuel.oils.find((oil) => oil.id === car.oil)?.label ?? '기름'} ${car.liters}L`}</p>
                    </section>}
                    <p className="qc-help">원가 출처: {product.guess ? '' : '2027 견적서 '}{sheet.source}</p>
                </aside>
            </div>
        </>
    );
};
