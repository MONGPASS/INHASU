import React, { useMemo, useState } from 'react';
import { AdminBadge, AdminButton, AdminChipGroup, AdminEmpty, AdminMessage, AdminSwitch, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTh, AdminThead, AdminTr } from '../ui';
import type { CourseLibrary } from '../courseLibrary';
import { NumberInput } from './CalcParts';
import { marketGroups, type MarketData } from './market';
import { NEAR, calcRows, fitLines, fitShift, man, nameWithDays, setProduct, setRules, type CalcRow, type FitLine, type FitRules, type QuoteCalcData } from './quoteCalc';

type Filter = 'all' | FitLine['move'] | 'cost';
const pct = (rate: number) => Math.round(rate * 1000) / 10;
const two = (economy: number | null, full: number | null) => [economy, full].map((v) => (v ? man(v) : '·')).join(' / ');

/** 타사 4인 금액의 가운데 값에 맞춰 상품마다 마진율을 더하거나 뺀다. 판매가는 ‘견적 반영하기’ 전에는 바뀌지 않는다 */
export const CalcFit: React.FC<{ calc: QuoteCalcData; market: MarketData; rows: CalcRow[]; onCalc: (data: QuoteCalcData) => void; onOpen: (name: string) => void; courses: CourseLibrary; onRemove: (name: string) => void }> = ({ calc, market, rows, onCalc, onOpen, courses, onRemove }) => {
    const [filter, setFilter] = useState<Filter>('all');
    // 정한 기준이 없으면 마진율 표의 가장 낮은 값과 가장 높은 값에서 시작한다
    const rates = calc.rules.margin.rows.flatMap((row) => row.rates), fit: FitRules = calc.rules.fit ?? { floor: Math.min(...rates), ceil: Math.max(...rates), near: NEAR, smooth: true };
    const groups = useMemo(() => marketGroups(market, rows, 4, fit.near), [market, rows, fit.near]);
    const lines = useMemo(() => fitLines(calc, rows, Object.fromEntries(groups.map((group) => [group.row.name, group]))), [calc, rows, groups]);
    const gone = Object.keys(courses).filter((name) => calc.products[name]?.gone);
    const setFit = (patch: Partial<FitRules>) => onCalc(setRules(calc, { fit: { ...fit, ...patch } }));
    const refit = () => {
        const courses = Object.fromEntries(rows.map((row) => [row.name, row.course]));
        let next = setRules(calc, { fit });
        rows.forEach((row) => { if (row.product) next = setProduct(next, row.name, { shift: undefined }); });
        marketGroups(market, calcRows(next, courses), 4, fit.near).forEach(({ row, middle }) => { const shift = middle ? fitShift(next, row.name, middle) : 0; if (shift) next = setProduct(next, row.name, { shift }); });
        onCalc(next);
    };
    const inFilter = (line: FitLine, value: Filter) => value === 'all' || (value === 'cost' ? line.costFirst : line.move === value);
    const shown = lines.filter((line) => inFilter(line, filter)), count = (value: Filter) => lines.filter((line) => inFilter(line, value)).length;
    const below = lines.filter((line) => line.now !== null && line.cost !== null && line.now < line.cost).length;
    return (
        <>
            <section className="qc-card qc-pad">
                <h3 className="qc-h3 is-bare">맞추는 기준<small>타사 4인 금액의 가운데 값에 맞춰요</small></h3>
                <div className="qc-fit-rules">
                    <span>가장 낮은 마진율 <NumberInput label="가장 낮은 마진율" value={pct(fit.floor)} unit="%" decimal max={pct(fit.ceil)} onCommit={(value) => setFit({ floor: value / 100 })} /></span>
                    <span>가장 높은 마진율 <NumberInput label="가장 높은 마진율" value={pct(fit.ceil)} unit="%" decimal min={pct(fit.floor)} max={99} onCommit={(value) => setFit({ ceil: value / 100 })} /></span>
                    <span>비슷하다고 보는 폭 <NumberInput label="비슷하다고 보는 폭" value={pct(fit.near)} unit="%" decimal max={50} onCommit={(value) => setFit({ near: value / 100 })} /></span>
                    <span>인원이 늘면 1인 금액이 오르지 않게 <AdminSwitch aria-label="인원이 늘면 1인 금액이 오르지 않게" checked={fit.smooth} onChange={(smooth) => setFit({ smooth })} /></span>
                    <AdminButton variant="secondary" onClick={refit}>이 기준으로 다시 맞추기</AdminButton>
                </div>
                <p className="qc-help">조정은 모든 인원에 똑같이 넣고, 2인은 표의 마진율보다 올리지 않아요. 저장한 뒤 ‘상품별 견적’에서 골라 반영해야 판매가가 바뀌어요.</p>
            </section>
            {gone.map((name) => <AdminMessage key={name} tone="info" title={`빼기로 한 코스: ${nameWithDays(name, courses[name])}`}>견적산출에서는 숨겼고 코스 관리에는 아직 있어요. <AdminTextButton size="sm" onClick={() => onRemove(name)}>코스 관리에서 지우기</AdminTextButton> <AdminTextButton size="sm" tone="assistive" onClick={() => onCalc(setProduct(calc, name, { gone: undefined }))}>다시 보이기</AdminTextButton></AdminMessage>)}
            {below > 0 && <AdminMessage tone="cautionary" title={`지금 판매가가 계산한 원가보다 낮은 상품이 ${below}개예요`}>4인 기준이에요. 아래 ‘지금’ 금액에 원가 이하라고 적었어요. 환율 {calc.rules.rate}₮로 바꾼 원가라서 환율이 다르면 달라져요.</AdminMessage>}
            <section className="qc-card">
                <div className="qc-tools">
                    <AdminChipGroup label="조정 결과" value={filter} onChange={setFilter} items={[
                        { value: 'all', label: '전체', count: lines.length }, { value: 'down', label: '낮춤', count: count('down') }, { value: 'up', label: '올림', count: count('up') }, { value: 'same', label: '그대로', count: count('same') },
                        { value: 'none', label: '견줄 상품 없음', count: count('none') }, { value: 'cost', label: '원가부터 볼 것', count: count('cost') },
                    ]} />
                </div>
                {shown.length ? <AdminTable label="마진 맞추기" className="qc-list qc-fit" cardOff>
                    <AdminThead><AdminTr><AdminTh>상품</AdminTh><AdminTh align="right">타사 가운데 값</AdminTh><AdminTh align="right">지금</AdminTh><AdminTh align="right">표대로</AdminTh><AdminTh align="right">맞춘 금액</AdminTh><AdminTh align="right">마진율</AdminTh><AdminTh>조정</AdminTh></AdminTr></AdminThead>
                    <AdminTbody>{shown.map((line) => <AdminTr key={line.row.name} className="is-clickable" onClick={() => onOpen(line.row.name)}>
                        <AdminTd className="qc-c-name"><b>{nameWithDays(line.row.name, line.row.course)}</b><small>{line.why}</small>{line.row.product?.guess && <AdminBadge tone="warn">원가 어림</AdminBadge>}</AdminTd>
                        <AdminTd align="right" nowrap>{line.middle ? <span className="qc-price"><b>{man(line.middle)}</b><small className="qc-soft">{man(line.range![0])}~{man(line.range![1])}</small></span> : <span className="qc-soft">없음</span>}</AdminTd>
                        <AdminTd align="right" nowrap><span className="qc-price"><b>{two(line.row.now.economy[2], line.row.now.full[2])}</b>{line.now !== null && line.cost !== null && line.now < line.cost && <small className="qc-soft">원가 이하</small>}</span></AdminTd>
                        <AdminTd align="right" nowrap>{two(...line.table)}</AdminTd>
                        <AdminTd align="right" nowrap><span className="qc-price is-changed"><b>{two(line.row.next.economy[2], line.row.next.full[2])}</b>{line.gap !== null && <small>타사보다 {line.gap > 0 ? '+' : line.gap < 0 ? '−' : ''}{Math.abs(Math.round(line.gap * 100))}%</small>}</span></AdminTd>
                        <AdminTd align="right" nowrap>{line.rate[0] === null ? null : <>{pct(line.rate[0])}%{line.rate[1] !== line.rate[0] && <> → <b>{pct(line.rate[1]!)}%</b></>}</>}</AdminTd>
                        <AdminTd nowrap onClick={(event: React.MouseEvent) => event.stopPropagation()}><ShiftInput line={line} onChange={(shift) => onCalc(setProduct(setRules(calc, { fit }), line.row.name, { shift: shift || undefined }))} /></AdminTd>
                    </AdminTr>)}</AdminTbody>
                </AdminTable> : <AdminEmpty title="맞는 상품이 없어요" description="다른 조정 결과로 찾아 보세요." />}
                <p className="qc-note">4인 1인 금액, 만원 단위이고 앞이 실속, 뒤가 풀패키지예요. 타사와는 실속으로 견줬어요. 마진율은 4인 기준이에요.</p>
            </section>
        </>
    );
};

/** 조정 폭을 1%p씩 바꾼다 */
const ShiftInput: React.FC<{ line: FitLine; onChange: (shift: number) => void }> = ({ line, onChange }) => {
    const shift = line.row.product?.shift ?? 0, size = pct(Math.abs(shift));
    if (!line.row.product?.sheet) return <span className="qc-soft">원가 없음</span>;
    return <span className="qc-shift"><AdminButton size="sm" variant="weak" aria-label={`${line.row.name} 1%p 낮추기`} onClick={() => onChange(Math.round((shift - 0.01) * 1000) / 1000)}>−</AdminButton>
        <b>{shift ? `${shift > 0 ? '+' : '−'}${size}%p` : '표대로'}</b>
        <AdminButton size="sm" variant="weak" aria-label={`${line.row.name} 1%p 올리기`} onClick={() => onChange(Math.round((shift + 0.01) * 1000) / 1000)}>+</AdminButton></span>;
};
